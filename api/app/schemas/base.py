from typing import Literal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class APIModel(BaseModel):
    """Base for every API schema. Python uses snake_case; the JSON the frontend sees is camelCase.

    Request bodies accept either spelling; responses are always camelCase.
    """

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        serialize_by_alias=True,
        from_attributes=True,
        str_strip_whitespace=True,
    )


class Page[T](APIModel):
    """One page of a list. `total` counts every match, not just this page."""

    items: list[T]
    total: int
    limit: int
    offset: int


Channel = Literal["whatsapp", "email", "web"]
Language = Literal["en", "hi", "hinglish"]
AgentName = Literal["router", "sales", "support", "scheduler"]
