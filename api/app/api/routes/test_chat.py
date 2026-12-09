from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query, Response, status

from app.core.tenancy import TenantScopeDep
from app.schemas import ConversationDetail, ConversationOut, MessageCreate, MessageOut, Page, TestChatReply
from app.services import approvals, conversations, test_chat, traces

router = APIRouter()


@router.get("", response_model=Page[ConversationOut], summary="List test chats")
async def list_test_chats(
    scope: TenantScopeDep, limit: Annotated[int, Query(ge=1, le=100)] = 20
) -> Page[ConversationOut]:
    items, total = await conversations.list_conversations(scope, test=True, limit=limit)
    return Page(items=items, total=total, limit=limit, offset=0)


@router.post(
    "", response_model=ConversationDetail, status_code=status.HTTP_201_CREATED, summary="Start a test chat"
)
async def start_test_chat(scope: TenantScopeDep) -> ConversationDetail:
    convo = await test_chat.start_test_chat(scope)
    await scope.session.commit()
    return await conversations.conversation_detail(scope, convo.id)


@router.post(
    "/{conversation_id}/messages",
    response_model=TestChatReply,
    status_code=status.HTTP_201_CREATED,
    summary="Send a message as the customer; the agents answer it",
)
async def send_test_message(
    scope: TenantScopeDep, conversation_id: UUID, body: MessageCreate
) -> TestChatReply:
    result = await test_chat.send_test_message(scope, conversation_id, body.text)
    await scope.session.commit()
    return TestChatReply(
        customer_message=MessageOut.model_validate(result.customer_message),
        reply=MessageOut.model_validate(result.reply) if result.reply else None,
        trace=await traces.get_trace(scope, result.run.id),
        conversation=await conversations.conversation_detail(scope, conversation_id),
        approval=await approvals.to_out(scope, result.approval) if result.approval else None,
    )


@router.delete("/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete a test chat")
async def delete_test_chat(scope: TenantScopeDep, conversation_id: UUID) -> Response:
    await test_chat.delete_test_chat(scope, conversation_id)
    await scope.session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
