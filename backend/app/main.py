import logging
import time
import uuid

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address
from sqlalchemy import text

from app.api.appointments import router as appointments_router
from app.api.ai_assistant import router as ai_assistant_router
from app.api.admin import router as admin_router
from app.api.auth import router as auth_router
from app.api.doctors import router as doctors_router
from app.api.documents import router as documents_router
from app.api.medical_records import router as medical_records_router
from app.api.notifications import router as notifications_router
from app.api.patients import router as patients_router
from app.api.prescriptions import router as prescriptions_router
from app.api.users import router as users_router
from app.api.abdm import router as abdm_router
from app.api.stress_assessment import router as stress_assessment_router
from app.api.clinical_trials import router as clinical_trials_router
from app.api.emergency_cards import router as emergency_cards_router
from app.core.config import settings
from app.core.observability import configure_logging
from app.core.security import apply_security_headers
from app.db.database import engine

configure_logging(settings.log_level)
logger = logging.getLogger(__name__)
limiter = Limiter(key_func=get_remote_address, default_limits=[settings.rate_limit])

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_request_context(request: Request, call_next):
    request_id = request.headers.get("X-Request-ID", "")[:128] or str(uuid.uuid4())
    started = time.perf_counter()
    try:
        response = await call_next(request)
    except Exception:
        logger.exception("unhandled_request_error", extra={"request_id": request_id, "method": request.method, "path": request.url.path})
        response = JSONResponse(status_code=500, content={"detail": "Internal server error", "request_id": request_id})
    duration_ms = round((time.perf_counter() - started) * 1000, 2)
    response.headers["X-Request-ID"] = request_id
    apply_security_headers(response)
    logger.info("request_completed", extra={"request_id": request_id, "method": request.method, "path": request.url.path, "status_code": response.status_code, "duration_ms": duration_ms})
    return response

app.include_router(auth_router)
app.include_router(admin_router)
app.include_router(ai_assistant_router)
app.include_router(users_router)
app.include_router(patients_router)
app.include_router(doctors_router)
app.include_router(appointments_router)
app.include_router(medical_records_router)
app.include_router(prescriptions_router)
app.include_router(documents_router)
app.include_router(notifications_router)
app.include_router(abdm_router)
app.include_router(stress_assessment_router)
app.include_router(clinical_trials_router)
app.include_router(emergency_cards_router)


@app.get("/")
def root():
    return {
        "message": "Welcome to Velora Health API"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy"
    }


@app.get("/live")
def live() -> dict[str, str]:
    return {"status": "live"}


@app.get("/ready")
def ready() -> Response:
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except Exception:
        return JSONResponse(status_code=503, content={"status": "not_ready"})
    return JSONResponse(content={"status": "ready"})
