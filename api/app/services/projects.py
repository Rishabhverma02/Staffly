"""The project catalog: what the business sells. Owners add projects by hand; the AI finds them in documents.

Found projects are marked `needs_review` and are used by the AI straight away: the owner corrects them
on the Projects page. Once the owner saves a project (or adds it by hand) extraction never changes it.
"""

import logging
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import select

from app.agents.llm import get_models
from app.catalog.extraction import (
    ExtractedProject,
    ExtractedProjects,
    configurations_inr,
    extraction_messages,
    merge_configurations,
    merge_points,
    name_key,
    normalize_status,
)
from app.catalog.matching import Configuration, ProjectInfo
from app.core.templates import get_template
from app.core.tenancy import TenantScope
from app.db.models import Chunk, Document, Project, Tenant
from app.schemas.projects import ProjectCreate, ProjectExtraction, ProjectUpdate
from app.services.errors import NotFound

log = logging.getLogger(__name__)
_DEFAULT = object()


def _now() -> datetime:
    return datetime.now(UTC)  # set here: the database's now() is the same for a whole transaction


def _set_prices(project: Project) -> None:
    lows = [c["priceMinInr"] for c in project.configurations if c.get("priceMinInr")]
    highs = [c.get("priceMaxInr") or c.get("priceMinInr") for c in project.configurations]
    highs = [h for h in highs if h]
    project.price_min_inr = min(lows) if lows else None
    project.price_max_inr = max(highs) if highs else None


def _configs(body_configs) -> list[dict]:
    return [c.model_dump(by_alias=True) for c in body_configs]


async def list_projects(scope: TenantScope) -> list[Project]:
    rows = await scope.session.scalars(
        scope.select(Project).order_by(Project.is_active.desc(), Project.name, Project.id)
    )
    return list(rows)


async def get_project(scope: TenantScope, project_id: UUID) -> Project:
    project = await scope.get(Project, project_id)
    if project is None:
        raise NotFound("Project not found")
    return project


async def create_project(scope: TenantScope, body: ProjectCreate) -> Project:
    values = body.model_dump(by_alias=False, exclude={"configurations"})  # column names, not the API's
    now = _now()
    project = scope.add(
        Project(
            **values,
            configurations=_configs(body.configurations),
            source="manual",
            created_at=now,
            updated_at=now,
        )
    )
    _set_prices(project)
    await scope.session.flush()
    await scope.session.refresh(project)  # load every column now, not lazily outside async code
    return project


async def update_project(scope: TenantScope, project_id: UUID, body: ProjectUpdate) -> Project:
    project = await get_project(scope, project_id)
    changes = body.model_dump(by_alias=False, exclude_unset=True, exclude={"configurations", "needs_review"})
    for key, value in changes.items():
        if key in ("name", "city", "status") and value is None:
            continue  # required fields can't be emptied
        setattr(project, key, value)
    if body.configurations is not None:
        project.configurations = _configs(body.configurations)
        _set_prices(project)
    details = set(changes) - {"is_active"} or body.configurations is not None
    if body.needs_review is not None:
        project.needs_review = body.needs_review
    elif details:
        project.needs_review = False  # the owner edited it: it's theirs now
    project.updated_at = _now()
    await scope.session.flush()
    await scope.session.refresh(project)  # load every column now, not lazily outside async code
    return project


async def delete_project(scope: TenantScope, project_id: UUID) -> None:
    project = await get_project(scope, project_id)
    await scope.session.delete(project)
    await scope.session.flush()


async def active_projects(scope: TenantScope) -> list[ProjectInfo]:
    """The projects the AI may recommend: active, and checked by the business if found in a document
    (prices read from a brochure can be wrong, and the AI would quote them to buyers)."""
    rows = await scope.session.scalars(
        scope.select(Project).where(Project.is_active.is_(True), Project.needs_review.is_(False))
    )
    return [to_info(p) for p in rows]


def to_info(project: Project) -> ProjectInfo:
    return ProjectInfo(
        id=str(project.id),
        name=project.name,
        city=project.city,
        locality=project.locality,
        status=project.status,
        possession=project.possession,
        configurations=tuple(
            Configuration(
                label=c["label"],
                carpet_sqft=c.get("carpetSqft"),
                price_min_inr=c.get("priceMinInr"),
                price_max_inr=c.get("priceMaxInr"),
            )
            for c in project.configurations
        ),
        highlights=tuple(project.highlights),
        investment_points=tuple(project.investment_points),
    )


# ---- Finding projects in documents ----------------------------------------------------------------


async def extract_from_document(
    scope: TenantScope, document: Document, text: str, models=_DEFAULT
) -> ProjectExtraction:
    """Ask the LLM which projects the document describes and add them to the catalog."""
    models = get_models() if models is _DEFAULT else models
    if models is None:
        return ProjectExtraction(created=[], updated=[], unchanged=[], detail="No AI model is set up")
    tenant = await scope.session.get(Tenant, scope.tenant_id)
    template = get_template(tenant.template_id if tenant else "real-estate")
    found, _usage = await models.main.structured(
        ExtractedProjects,
        extraction_messages(tenant.name if tenant else "the business", template, document.name, text),
    )
    return await _merge(scope, document, found)


async def extract_from_documents(scope: TenantScope, models=_DEFAULT) -> ProjectExtraction:
    """Read every indexed document again for projects (for documents added before the catalog existed)."""
    models = get_models() if models is _DEFAULT else models
    docs = list(await scope.session.scalars(scope.select(Document).where(Document.status == "indexed")))
    total = ProjectExtraction(created=[], updated=[], unchanged=[], detail="")
    failed = 0
    for doc in docs:
        rows = await scope.session.scalars(
            select(Chunk.text).where(Chunk.document_id == doc.id).order_by(Chunk.position)
        )
        try:
            result = await extract_from_document(scope, doc, "\n\n".join(rows), models)
        except Exception:
            log.warning("Project extraction failed for document %s", doc.id, exc_info=True)
            failed += 1
            continue
        for name in result.created:
            if name not in total.created:
                total.created.append(name)
        for name in result.updated:
            if name not in total.updated and name not in total.created:
                total.updated.append(name)
        for name in result.unchanged:
            if name not in total.unchanged:
                total.unchanged.append(name)
    total.detail = _describe(total, len(docs), failed, models is None)
    return total


def _describe(result: ProjectExtraction, documents: int, failed: int, no_model: bool) -> str:
    if no_model:
        return "No AI model is set up, so documents can't be read for projects"
    if not documents:
        return "No documents in the knowledge base yet"
    parts = []
    if result.created:
        parts.append(f"{len(result.created)} new to review")
    if result.updated:
        parts.append(f"{len(result.updated)} updated")
    if result.unchanged:
        parts.append(f"{len(result.unchanged)} already saved, left as they are")
    found = "; ".join(parts) if parts else "no projects found"
    end = f" ({failed} document{'s' * (failed != 1)} couldn't be read; try again)" if failed else ""
    return f"Read {documents} document{'s' * (documents != 1)}: {found}{end}"


async def _merge(scope: TenantScope, document: Document, found: ExtractedProjects) -> ProjectExtraction:
    result = ProjectExtraction(created=[], updated=[], unchanged=[], detail="")
    existing = {name_key(p.name): p for p in await list_projects(scope)}
    for item in found.projects:
        if not item.name.strip() or not item.city.strip():
            continue
        project = existing.get(name_key(item.name))
        if project is None:
            project = _new_project(item, document)
            scope.add(project)
            existing[name_key(item.name)] = project
            result.created.append(project.name)
        elif not project.needs_review:
            result.unchanged.append(project.name)  # the owner's version wins
            continue
        else:
            _fill_in(project, item)
            if project.name not in result.created:
                result.updated.append(project.name)
        _set_prices(project)
    await scope.session.flush()
    result.detail = _describe(result, 1, 0, False)
    return result


def _new_project(item: ExtractedProject, document: Document) -> Project:
    now = _now()
    return Project(
        name=item.name.strip()[:200],
        city=item.city.strip()[:100],
        locality=(item.locality or "").strip()[:200] or None,
        status=normalize_status(item.status) or "under_construction",
        possession=(item.possession or "").strip()[:200] or None,
        configurations=configurations_inr(item.configurations),
        highlights=merge_points([], item.highlights),
        investment_points=merge_points([], item.investment_points),
        source="document",
        needs_review=True,
        source_document_id=document.id,
        created_at=now,
        updated_at=now,
    )


def _fill_in(project: Project, item: ExtractedProject) -> None:
    project.locality = project.locality or (item.locality or "").strip()[:200] or None
    project.possession = project.possession or (item.possession or "").strip()[:200] or None
    if status := normalize_status(item.status):
        project.status = status
    project.configurations = merge_configurations(
        project.configurations, configurations_inr(item.configurations)
    )
    project.highlights = merge_points(project.highlights, item.highlights)
    project.investment_points = merge_points(project.investment_points, item.investment_points)
    project.updated_at = _now()
