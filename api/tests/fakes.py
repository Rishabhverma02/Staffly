"""A fake LLM: returns scripted answers and records what it was asked. No network, no key."""

from typing import Any

from pydantic import BaseModel

from app.agents.llm import Models, Usage


class FakeLLM:
    def __init__(self, *answers: BaseModel | Exception, model: str = "fake-model", cost_inr: float = 0.01):
        self.answers = list(answers)
        self.model = model
        self.cost_inr = cost_inr
        self.calls: list[tuple[type, list[dict[str, Any]]]] = []

    async def structured(self, schema, messages):
        self.calls.append((schema, messages))
        if not self.answers:
            raise AssertionError(f"FakeLLM got an unexpected call for {schema.__name__}")
        answer = self.answers.pop(0)
        if isinstance(answer, Exception):
            raise answer
        assert isinstance(answer, schema), f"scripted {type(answer).__name__}, asked for {schema.__name__}"
        return answer, Usage(self.model, 100, 20, self.cost_inr, 5)

    @property
    def system_prompt(self) -> str:
        """The system message of the last call."""
        return self.calls[-1][1][0]["content"]


def fake_models(*, fast: FakeLLM | None = None, main: FakeLLM | None = None) -> Models:
    return Models(fast=fast or FakeLLM(), main=main or FakeLLM())


TEST_REPLY = "Reply written by the test model"


class RulesLLM:
    """A stand-in model for tests that aren't about the LLM: routes by keywords, replies with TEST_REPLY.

    Every test uses it unless it brings its own model (see conftest.py), because in the app replies
    only ever come from a model.
    """

    model = "test-model"

    async def structured(self, schema, messages):
        from app.agents.nodes import _rule_intent
        from app.agents.prompts import RouteDecision

        usage = Usage(self.model, 10, 5, 0.0, 1)
        if schema is RouteDecision:
            last = next((m["content"] for m in reversed(messages) if m["role"] == "user"), "")
            return RouteDecision(intent=_rule_intent(last)), usage
        return schema(reply=TEST_REPLY), usage


def rules_models() -> Models:
    llm = RulesLLM()
    return Models(fast=llm, main=llm)


class FakeEmbedder:
    """Bag-of-words vectors: texts sharing words are similar. Deterministic, no network.

    `fail` makes every call raise, like a model that is down.
    """

    def __init__(self, model: str = "fake-embedding", *, fail: Exception | None = None):
        self.model = model
        self.fail = fail
        self.documents: list[str] = []
        self.queries: list[str] = []

    @staticmethod
    def vector(text: str) -> list[float]:
        import hashlib
        import math
        import re

        from app.db.models import EMBEDDING_DIM

        values = [0.0] * EMBEDDING_DIM
        for word in re.findall(r"[a-z0-9]+", text.lower()):
            values[int(hashlib.md5(word.encode()).hexdigest(), 16) % EMBEDDING_DIM] += 1.0
        norm = math.sqrt(sum(v * v for v in values)) or 1.0
        return [v / norm for v in values]

    async def embed_documents(self, texts: list[str]) -> list[list[float]]:
        if self.fail:
            raise self.fail
        self.documents.extend(texts)
        return [self.vector(t) for t in texts]

    async def embed_query(self, text: str) -> list[float]:
        if self.fail:
            raise self.fail
        self.queries.append(text)
        return self.vector(text)
