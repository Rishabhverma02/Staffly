"""The one place that knows which LLM provider is used.

Agents ask for a typed answer (a Pydantic model) and get it back with its token usage and cost. Which
provider and model answer comes from settings, so switching from a free Gemini model to a paid one is
a configuration change, not a code change. Tests use a fake that implements the same `LLM` protocol.
"""

import logging
import time
from dataclasses import dataclass
from functools import lru_cache
from typing import Any, Protocol, TypeVar

from pydantic import BaseModel

from app.core.config import Settings, get_settings

T = TypeVar("T", bound=BaseModel)
log = logging.getLogger(__name__)

PROVIDERS = ("google_genai", "openai", "anthropic")
# The package each provider needs. Only Gemini's is installed by default (see pyproject.toml).
_PACKAGES = {
    "google_genai": "langchain-google-genai",
    "openai": "langchain-openai",
    "anthropic": "langchain-anthropic",
}


@dataclass(frozen=True)
class Usage:
    model: str
    input_tokens: int
    output_tokens: int
    cost_inr: float
    duration_ms: int

    def describe(self) -> str:
        return f"{self.model} · {self.input_tokens} in / {self.output_tokens} out tokens"


class LLMError(Exception):
    """The model answered, but not in the shape asked for."""


class LLM(Protocol):
    async def structured(self, schema: type[T], messages: list[dict[str, str]]) -> tuple[T, Usage]: ...


class ChatModelLLM:
    """An `LLM` backed by a LangChain chat model of any provider."""

    def __init__(
        self,
        chat_model: Any,
        model: str,
        input_price: float = 0.0,
        output_price: float = 0.0,
        fallback: "ChatModelLLM | None" = None,
    ):
        self.chat_model = chat_model
        self.model = model
        self.input_price = input_price  # rupees per million tokens
        self.output_price = output_price
        self.fallback = fallback  # used when this model fails, e.g. busy or rate-limited

    async def structured(self, schema: type[T], messages: list[dict[str, str]]) -> tuple[T, Usage]:
        try:
            return await self._structured(schema, messages)
        except Exception:
            if self.fallback is None:
                raise
            log.warning("%s failed; trying %s", self.model, self.fallback.model, exc_info=True)
            return await self.fallback.structured(schema, messages)

    async def _structured(self, schema: type[T], messages: list[dict[str, str]]) -> tuple[T, Usage]:
        started = time.perf_counter()
        runnable = self.chat_model.with_structured_output(schema, include_raw=True)
        result = await runnable.ainvoke(messages)
        parsed = result.get("parsed")
        if result.get("parsing_error") or not isinstance(parsed, schema):
            raise LLMError(f"{self.model} returned an answer in the wrong format")
        return parsed, self._usage(result.get("raw"), started)

    def _usage(self, raw: Any, started: float) -> Usage:
        meta = getattr(raw, "usage_metadata", None) or {}
        tokens_in, tokens_out = int(meta.get("input_tokens", 0)), int(meta.get("output_tokens", 0))
        return Usage(
            model=self.model,
            input_tokens=tokens_in,
            output_tokens=tokens_out,
            cost_inr=round((tokens_in * self.input_price + tokens_out * self.output_price) / 1_000_000, 4),
            duration_ms=round((time.perf_counter() - started) * 1000),
        )


def is_configured(settings: Settings) -> bool:
    """An LLM is used only when a provider, a model and a key (or a local base URL) are all set."""
    return (
        settings.llm_provider in PROVIDERS
        and bool(settings.llm_model)
        and bool(settings.llm_api_key or settings.llm_base_url)
    )


def chat_model(settings: Settings, model: str) -> Any:
    """Build the provider's LangChain chat model. Imports lazily: only the chosen provider is needed."""
    provider = settings.llm_provider
    # Sampling is left to each model's defaults: some newer models ignore or reject temperature.
    common: dict[str, Any] = {"model": model, "max_retries": settings.llm_max_retries}
    try:
        if provider == "google_genai":
            from langchain_google_genai import ChatGoogleGenerativeAI

            return ChatGoogleGenerativeAI(
                **common, api_key=settings.llm_api_key, request_timeout=settings.llm_timeout_seconds
            )
        if provider == "openai":
            from langchain_openai import ChatOpenAI  # type: ignore[import-not-found]

            return ChatOpenAI(
                **common,
                api_key=settings.llm_api_key or "not-needed",  # local servers like Ollama need no key
                base_url=settings.llm_base_url or None,
                timeout=settings.llm_timeout_seconds,
            )
        if provider == "anthropic":
            from langchain_anthropic import ChatAnthropic  # type: ignore[import-not-found]

            return ChatAnthropic(**common, api_key=settings.llm_api_key, timeout=settings.llm_timeout_seconds)
    except ImportError as error:
        raise RuntimeError(
            f"LLM_PROVIDER={provider} needs its package: run `uv add {_PACKAGES[provider]}` in api/"
        ) from error
    raise ValueError(f"Unknown LLM_PROVIDER {provider!r}. Use one of: {', '.join(PROVIDERS)}, none")


@dataclass(frozen=True)
class Models:
    """The models the agents use: a fast one to route, a main one to write replies."""

    fast: LLM
    main: LLM


@lru_cache
def get_models() -> Models | None:
    """The configured models, or None when no LLM is set up (the agents then use simple rules)."""
    settings = get_settings()
    if not is_configured(settings):
        return None

    def build(model: str, fallback: ChatModelLLM | None = None) -> ChatModelLLM:
        return ChatModelLLM(
            chat_model(settings, model),
            model,
            settings.llm_input_inr_per_million,
            settings.llm_output_inr_per_million,
            fallback=fallback if fallback and fallback.model != model else None,
        )

    backup = build(settings.llm_fallback_model) if settings.llm_fallback_model else None
    main = build(settings.llm_model, backup)
    fast_name = settings.llm_fast_model or settings.llm_model
    return Models(fast=main if fast_name == settings.llm_model else build(fast_name, backup), main=main)
