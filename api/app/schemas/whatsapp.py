from pydantic import Field

from app.schemas.base import APIModel


class WhatsAppSettings(APIModel):
    """The business's WhatsApp connection, and what's still missing for it to work."""

    phone_number_id: str | None  # from Meta: WhatsApp → API Setup → Phone number ID
    access_token_set: bool  # WHATSAPP_ACCESS_TOKEN in api/.env
    app_secret_set: bool  # WHATSAPP_APP_SECRET: checks that webhook calls come from Meta
    connected: bool  # messages can come in and go out
    webhook_path: str = "/webhooks/whatsapp"


class WhatsAppUpdate(APIModel):
    phone_number_id: str | None = Field(default=None, pattern=r"^\d{5,30}$")
