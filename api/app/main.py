from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse

from app.api.routes import approvals, health, leads, tenant, webhooks
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(title="Staffly API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", include_in_schema=False)
async def root() -> RedirectResponse:
    return RedirectResponse(url="/docs")


app.include_router(health.router)
app.include_router(webhooks.router, prefix="/webhooks", tags=["webhooks"])
app.include_router(tenant.router, prefix="/v1/tenant", tags=["tenant"])
app.include_router(leads.router, prefix="/v1/leads", tags=["leads"])
app.include_router(approvals.router, prefix="/v1/approvals", tags=["approvals"])
