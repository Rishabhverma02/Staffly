"""The dashboard's test chat: the owner plays a customer and watches the AI answer.

Each test chat is a web conversation with a lead marked is_test, so it runs through the real pipeline
but stays out of the leads list, the inbox and the overview numbers.
"""

from uuid import UUID

from app.core.tenancy import TenantScope
from app.db.models import Conversation, Lead
from app.services.conversations import get_conversation
from app.services.errors import NotFound
from app.services.pipeline import PipelineResult, handle_customer_message

TEST_SOURCE = "Test chat"


async def start_test_chat(scope: TenantScope) -> Conversation:
    lead = scope.add(Lead(name="Test customer", source=TEST_SOURCE, is_test=True, qualification={}))
    await scope.session.flush()
    convo = scope.add(Conversation(lead_id=lead.id, channel="web"))
    await scope.session.flush()
    return convo


async def get_test_chat(scope: TenantScope, conversation_id: UUID) -> Conversation:
    """A test chat of this business. Real conversations are refused: no faking customer messages there."""
    convo = await get_conversation(scope, conversation_id)
    lead = await scope.get(Lead, convo.lead_id)
    if lead is None or not lead.is_test:
        raise NotFound("Test chat not found")
    return convo


async def send_test_message(scope: TenantScope, conversation_id: UUID, text: str) -> PipelineResult:
    convo = await get_test_chat(scope, conversation_id)
    result = await handle_customer_message(scope, convo, text)
    assert result is not None  # only None for a repeated channel delivery, which test messages never are
    return result


async def delete_test_chat(scope: TenantScope, conversation_id: UUID) -> None:
    convo = await get_test_chat(scope, conversation_id)
    lead = await scope.get(Lead, convo.lead_id)
    await scope.session.delete(lead)  # cascades to the conversation, its messages and traces
    await scope.session.flush()
