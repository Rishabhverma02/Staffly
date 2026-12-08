from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse

from app.api.routes import (
    approvals,
    bookings,
    conversations,
    health,
    integrations,
    knowledge,
    leads,
    projects,
    stats,
    tenant,
    test_chat,
    traces,
    webhooks,
)
from app.core.config import get_settings
from app.services.errors import ServiceError

settings = get_settings()

app = FastAPI(title="Staffly API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(ServiceError)
async def service_error(_: Request, exc: ServiceError) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})


@app.get("/", include_in_schema=False)
async def root() -> RedirectResponse:
    return RedirectResponse(url="/docs")


app.include_router(health.router)
app.include_router(webhooks.router, prefix="/webhooks", tags=["webhooks"])
app.include_router(tenant.router, prefix="/v1/tenant", tags=["tenant"])
app.include_router(leads.router, prefix="/v1/leads", tags=["leads"])
app.include_router(conversations.router, prefix="/v1/conversations", tags=["conversations"])
app.include_router(stats.router, prefix="/v1/stats", tags=["stats"])
app.include_router(traces.router, prefix="/v1/traces", tags=["traces"])
app.include_router(test_chat.router, prefix="/v1/test-chat", tags=["test chat"])
app.include_router(approvals.router, prefix="/v1/approvals", tags=["approvals"])
app.include_router(knowledge.router, prefix="/v1/knowledge", tags=["knowledge base"])
app.include_router(projects.router, prefix="/v1/projects", tags=["projects"])
app.include_router(bookings.router, prefix="/v1/bookings", tags=["visits"])
app.include_router(integrations.router, prefix="/v1/integrations", tags=["integrations"])
