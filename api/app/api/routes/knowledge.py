from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, File, Response, UploadFile, status

from app.core.tenancy import TenantScopeDep
from app.knowledge.extract import MAX_FILE_BYTES
from app.schemas import DocumentOut, KnowledgeQuery, KnowledgeSearchOut, PassageOut, TextDocumentCreate
from app.services import knowledge as service
from app.services.errors import Invalid

router = APIRouter()


@router.get("/documents", response_model=list[DocumentOut], summary="List the knowledge base's documents")
async def list_documents(scope: TenantScopeDep) -> list[DocumentOut]:
    return [DocumentOut.model_validate(d) for d in await service.list_documents(scope)]


@router.post(
    "/documents",
    response_model=DocumentOut,
    status_code=status.HTTP_201_CREATED,
    summary="Upload a PDF, Word (.docx) or text file",
    description="The file is read, split into passages and embedded before this returns. A document whose "
    "embedding failed is saved with status `failed` and the reason in `error`.",
)
async def upload_document(scope: TenantScopeDep, file: Annotated[UploadFile, File()]) -> DocumentOut:
    data = await file.read(MAX_FILE_BYTES + 1)
    if len(data) > MAX_FILE_BYTES:
        raise Invalid(f"The file is larger than {MAX_FILE_BYTES // (1024 * 1024)} MB.")
    doc = await service.add_file(scope, file.filename or "document", data)
    await scope.session.commit()
    await scope.session.refresh(doc)
    return DocumentOut.model_validate(doc)


@router.post(
    "/documents/text",
    response_model=DocumentOut,
    status_code=status.HTTP_201_CREATED,
    summary="Add typed or pasted text, such as FAQs",
)
async def add_text_document(scope: TenantScopeDep, body: TextDocumentCreate) -> DocumentOut:
    doc = await service.add_text(scope, body.name, body.text)
    await scope.session.commit()
    await scope.session.refresh(doc)
    return DocumentOut.model_validate(doc)


@router.delete(
    "/documents/{document_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Remove a document"
)
async def delete_document(scope: TenantScopeDep, document_id: UUID) -> Response:
    await service.delete_document(scope, document_id)
    await scope.session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/search",
    response_model=KnowledgeSearchOut,
    summary="Search the knowledge base as the agents do",
    description="For checking what the AI would read for a question.",
)
async def search(scope: TenantScopeDep, body: KnowledgeQuery) -> KnowledgeSearchOut:
    result = await service.search(scope, body.query)
    return KnowledgeSearchOut(
        passages=[
            PassageOut(document_id=p.document_id, document_name=p.document_name, text=p.text, score=p.score)
            for p in result.passages
        ],
        detail=result.detail,
    )
