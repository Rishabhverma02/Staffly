from functools import lru_cache
from pathlib import Path

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# api/.env for local development, found wherever the command runs from.
# In Docker and in production there is no file: variables come from the environment,
# which always takes priority over the file.
API_ENV_FILE = Path(__file__).resolve().parents[2] / ".env"

_PLACEHOLDER = "change-me"


class Settings(BaseSettings):
    """All configuration comes from environment variables (see .env.example at the repo root)."""

    model_config = SettingsConfigDict(env_file=API_ENV_FILE, env_file_encoding="utf-8", extra="ignore")

    env: str = "development"
    database_url: str = "postgresql+asyncpg://staffly:staffly@localhost:5432/staffly"
    redis_url: str = "redis://localhost:6379/0"
    cors_origins: list[str] = ["http://localhost:3000"]

    # Auth
    jwt_secret: str = _PLACEHOLDER
    jwt_expires_minutes: int = 60 * 24

    # LLM. Any provider can be chosen here; the agents don't know which one they talk to.
    #   google_genai: Gemini (free tier with a Google AI Studio key)
    #   openai: OpenAI, or any OpenAI-compatible API with LLM_BASE_URL (Groq, OpenRouter, Ollama…)
    #   anthropic: Claude
    #   none: no LLM; simple rule-based replies (also used when no key or model is set)
    llm_provider: str = "none"
    llm_model: str = ""  # writes the replies
    llm_fast_model: str = ""  # routes messages; empty = same as llm_model
    llm_fallback_model: str = ""  # tried when a model fails (busy, rate-limited); same provider
    llm_api_key: str = ""
    llm_base_url: str = ""  # only for OpenAI-compatible APIs
    llm_timeout_seconds: float = 30.0
    llm_max_retries: int = 2  # retries with backoff, e.g. on a rate limit
    # Price per million tokens in rupees, for the cost shown in traces. 0 on a free tier.
    llm_input_inr_per_million: float = 0.0
    llm_output_inr_per_million: float = 0.0

    # Embeddings, for searching the knowledge base. Provider and key default to the LLM's.
    #   google_genai: e.g. gemini-embedding-001 (free tier)   openai: e.g. text-embedding-3-small
    # Every model is asked for EMBEDDING_DIM numbers per text (app/db/models.py, fixed by the database).
    # Changing the model means re-uploading the documents: vectors of different models don't compare.
    embedding_provider: str = ""  # empty = same as llm_provider
    embedding_model: str = ""  # empty = no embeddings: the knowledge base searches by keywords only
    embedding_api_key: str = ""  # empty = llm_api_key
    embedding_base_url: str = ""  # empty = llm_base_url (OpenAI-compatible only)

    # WhatsApp Cloud API
    whatsapp_verify_token: str = _PLACEHOLDER
    whatsapp_access_token: str = ""
    whatsapp_app_secret: str = ""
    whatsapp_api_url: str = "https://graph.facebook.com"
    whatsapp_api_version: str = "v23.0"

    # Google Calendar (optional): visits are copied to the business's calendar, and its busy times
    # block visit slots. An OAuth client from Google Cloud; see docs/GETTING_STARTED.md.
    google_client_id: str = ""
    google_client_secret: str = ""
    google_redirect_uri: str = "http://localhost:8000/v1/integrations/google/callback"
    web_url: str = "http://localhost:3000"  # where Google sends the person back to after connecting
    # Encrypts stored Google tokens. Empty = derived from JWT_SECRET (changing that then means reconnecting).
    token_encryption_key: str = ""

    # Observability
    langfuse_public_key: str = ""
    langfuse_secret_key: str = ""
    langfuse_host: str = "https://cloud.langfuse.com"

    @property
    def is_production(self) -> bool:
        return self.env == "production"

    @model_validator(mode="after")
    def _no_placeholders_in_production(self) -> "Settings":
        if self.is_production:
            missing = [
                name
                for name in ("jwt_secret", "whatsapp_verify_token", "whatsapp_app_secret")
                if getattr(self, name) in ("", _PLACEHOLDER)
            ]
            if missing:
                raise ValueError(f"Set these before running in production: {', '.join(missing)}")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
