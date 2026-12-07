import pytest
from pydantic import ValidationError

from app.core.config import API_ENV_FILE, Settings


def test_env_file_is_api_dot_env():
    # api/app/core/config.py -> api/.env, next to api/.env.example
    assert API_ENV_FILE.name == ".env"
    assert (API_ENV_FILE.parent / ".env.example").exists()
    assert (API_ENV_FILE.parent / "pyproject.toml").exists()


def test_environment_variables_override_the_file(monkeypatch):
    monkeypatch.setenv("REDIS_URL", "redis://from-env:6379/0")
    assert Settings().redis_url == "redis://from-env:6379/0"


def test_production_rejects_placeholder_secrets():
    with pytest.raises(ValidationError, match="jwt_secret"):
        Settings(_env_file=None, env="production")


def test_production_accepts_real_secrets():
    s = Settings(
        _env_file=None,
        env="production",
        jwt_secret="x" * 32,
        whatsapp_verify_token="verify",
        whatsapp_app_secret="secret",
    )
    assert s.is_production
