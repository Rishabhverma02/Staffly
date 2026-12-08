"""The one place that knows which embedding model turns text into vectors for the knowledge base.

Like the chat model (app/agents/llm.py), the provider is a setting. Documents and questions are embedded
differently (task types), which most providers support. Tests use a fake with the same `Embedder` shape.
"""

import logging
from functools import lru_cache
from typing import Any, Protocol

from app.core.config import Settings, get_settings
from app.db.models import EMBEDDING_DIM

log = logging.getLogger(__name__)

EMBEDDING_PROVIDERS = ("google_genai", "openai")


class Embedder(Protocol):
    model: str

    async def embed_documents(self, texts: list[str]) -> list[list[float]]: ...

    async def embed_query(self, text: str) -> list[float]: ...


class LangChainEmbedder:
    """An `Embedder` backed by a LangChain embeddings model."""

    def __init__(self, embeddings: Any, model: str, *, task_types: bool = False):
        self._embeddings = embeddings
        self.model = model
        self._task_types = task_types  # Gemini: say whether a text is a document or a question

    async def embed_documents(self, texts: list[str]) -> list[list[float]]:
        if not texts:
            return []
        extra = {"task_type": "RETRIEVAL_DOCUMENT"} if self._task_types else {}
        return _checked(await self._embeddings.aembed_documents(texts, **extra))

    async def embed_query(self, text: str) -> list[float]:
        extra = {"task_type": "RETRIEVAL_QUERY"} if self._task_types else {}
        return _checked([await self._embeddings.aembed_query(text, **extra)])[0]


def _checked(vectors: list[list[float]]) -> list[list[float]]:
    for vector in vectors:
        if len(vector) != EMBEDDING_DIM:
            raise ValueError(
                f"The embedding model returned {len(vector)} numbers, the database stores {EMBEDDING_DIM}"
            )
    return vectors


def embedding_settings(settings: Settings) -> tuple[str, str, str, str]:
    """Provider, model, key and base URL for embeddings; empty ones fall back to the LLM's."""
    return (
        settings.embedding_provider or settings.llm_provider,
        settings.embedding_model,
        settings.embedding_api_key or settings.llm_api_key,
        settings.embedding_base_url or settings.llm_base_url,
    )


def build_embedder(settings: Settings) -> LangChainEmbedder | None:
    provider, model, key, base_url = embedding_settings(settings)
    if provider not in EMBEDDING_PROVIDERS or not model or not (key or base_url):
        return None
    try:
        if provider == "google_genai":
            from langchain_google_genai import GoogleGenerativeAIEmbeddings

            embeddings = GoogleGenerativeAIEmbeddings(
                model=model, google_api_key=key, output_dimensionality=EMBEDDING_DIM
            )
            return LangChainEmbedder(embeddings, model, task_types=True)
        from langchain_openai import OpenAIEmbeddings  # type: ignore[import-not-found]

        embeddings = OpenAIEmbeddings(
            model=model, api_key=key or "not-needed", base_url=base_url or None, dimensions=EMBEDDING_DIM
        )
        return LangChainEmbedder(embeddings, model)
    except ImportError as error:
        package = "langchain-google-genai" if provider == "google_genai" else "langchain-openai"
        raise RuntimeError(f"Embeddings with {provider} need its package: run `uv add {package}`") from error


@lru_cache
def get_embedder() -> Embedder | None:
    """The configured embedder, or None: the knowledge base then searches by keywords only."""
    return build_embedder(get_settings())
