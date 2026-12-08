from uuid import UUID

from fastapi import APIRouter, Response, status

from app.core.tenancy import TenantScopeDep
from app.schemas import ProjectCreate, ProjectExtraction, ProjectOut, ProjectUpdate
from app.services import projects as service

router = APIRouter()


@router.get("", response_model=list[ProjectOut], summary="List the business's projects")
async def list_projects(scope: TenantScopeDep) -> list[ProjectOut]:
    return [ProjectOut.model_validate(p) for p in await service.list_projects(scope)]


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED, summary="Add a project")
async def create_project(scope: TenantScopeDep, body: ProjectCreate) -> ProjectOut:
    project = await service.create_project(scope, body)
    out = ProjectOut.model_validate(project)  # read before the commit expires the loaded fields
    await scope.session.commit()
    return out


@router.post(
    "/extract",
    response_model=ProjectExtraction,
    summary="Find projects in the knowledge base's documents",
    description="The AI reads every document and adds the projects it finds, marked for review. Projects "
    "already saved by the business are never changed. New uploads are read automatically.",
)
async def extract_projects(scope: TenantScopeDep) -> ProjectExtraction:
    result = await service.extract_from_documents(scope)
    await scope.session.commit()
    return result


@router.get("/{project_id}", response_model=ProjectOut, summary="One project")
async def get_project(scope: TenantScopeDep, project_id: UUID) -> ProjectOut:
    return ProjectOut.model_validate(await service.get_project(scope, project_id))


@router.patch(
    "/{project_id}",
    response_model=ProjectOut,
    summary="Change a project",
    description="Only the fields sent change. Changing any detail marks a found project as reviewed.",
)
async def update_project(scope: TenantScopeDep, project_id: UUID, body: ProjectUpdate) -> ProjectOut:
    project = await service.update_project(scope, project_id, body)
    out = ProjectOut.model_validate(project)  # read before the commit expires the loaded fields
    await scope.session.commit()
    return out


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Remove a project")
async def delete_project(scope: TenantScopeDep, project_id: UUID) -> Response:
    await service.delete_project(scope, project_id)
    await scope.session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
