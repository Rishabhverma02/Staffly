from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query, status

from app.core.tenancy import TenantScopeDep
from app.schemas import (
    Channel,
    ConversationCreate,
    ConversationDetail,
    ConversationOut,
    ConversationStatus,
    ConversationUpdate,
    MessageCreate,
    MessageOut,
    Page,
)
from app.services import conversations as service

router = APIRouter()


@router.get("", response_model=Page[ConversationOut], summary="List conversations (inbox)")
async def list_conversations(
    scope: TenantScopeDep,
    status_: Annotated[ConversationStatus | None, Query(alias="status")] = None,
    channel: Channel | None = None,
    lead_id: Annotated[UUID | None, Query(alias="leadId")] = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> Page[ConversationOut]:
    items, total = await service.list_conversations(
        scope, status=status_, channel=channel, lead_id=lead_id, limit=limit, offset=offset
    )
    return Page(items=items, total=total, limit=limit, offset=offset)


@router.post(
    "",
    response_model=ConversationDetail,
    status_code=status.HTTP_201_CREATED,
    summary="Start a conversation with a lead",
)
async def create_conversation(scope: TenantScopeDep, body: ConversationCreate) -> ConversationDetail:
    convo = await service.create_conversation(scope, body)
    await scope.session.commit()
    return await service.conversation_detail(scope, convo.id)


@router.get(
    "/{conversation_id}", response_model=ConversationDetail, summary="A conversation with its messages"
)
async def get_conversation(scope: TenantScopeDep, conversation_id: UUID) -> ConversationDetail:
    return await service.conversation_detail(scope, conversation_id)


@router.patch("/{conversation_id}", response_model=ConversationDetail, summary="Change status or language")
async def update_conversation(
    scope: TenantScopeDep, conversation_id: UUID, body: ConversationUpdate
) -> ConversationDetail:
    await service.update_conversation(scope, conversation_id, body)
    await scope.session.commit()
    return await service.conversation_detail(scope, conversation_id)


@router.post(
    "/{conversation_id}/messages",
    response_model=MessageOut,
    status_code=status.HTTP_201_CREATED,
    summary="Reply as a person (pauses the AI on this conversation)",
)
async def reply(scope: TenantScopeDep, conversation_id: UUID, body: MessageCreate) -> MessageOut:
    message = await service.reply_as_human(scope, conversation_id, body.text)
    await scope.session.commit()
    return MessageOut.model_validate(message)
