"""Errors raised by services. Routes turn them into HTTP responses (see app/main.py)."""


class ServiceError(Exception):
    status_code = 400

    def __init__(self, detail: str):
        super().__init__(detail)
        self.detail = detail


class NotFound(ServiceError):
    status_code = 404


class Conflict(ServiceError):
    status_code = 409


class Invalid(ServiceError):
    status_code = 422


class Unavailable(ServiceError):
    """Something the request needs isn't set up or can't be reached right now."""

    status_code = 503
