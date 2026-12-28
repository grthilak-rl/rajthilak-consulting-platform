import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.api import public, auth, admin, client as client_api, testimonials, users
from app.core.config import CORS_ORIGINS, UPLOAD_DIR
from app.core.limiter import limiter
from app.scripts.init_db import init_db


@asynccontextmanager
async def lifespan(app):
    init_db()
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    yield


app = FastAPI(title="Consulting Platform API", lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = []
    for err in exc.errors():
        field = " -> ".join(str(loc) for loc in err["loc"] if loc != "body")
        errors.append(f"{field}: {err['msg']}")
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content={"detail": "; ".join(errors)},
    )


app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(public.router, prefix="/api/public", tags=["public"])
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(admin.router, prefix="/api/admin", tags=["admin"])
app.include_router(client_api.router, prefix="/api/client", tags=["client"])
app.include_router(users.router, prefix="/api/admin/users", tags=["users"])
app.include_router(
    testimonials.router, prefix="/api/testimonials", tags=["testimonials"]
)
app.include_router(
    testimonials.admin_router,
    prefix="/api/admin/testimonials",
    tags=["testimonials"],
)


try:
    os.makedirs(UPLOAD_DIR, exist_ok=True)
except OSError:
    pass
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR, check_dir=False), name="uploads")


@app.get("/health")
def health_check():
    return {"status": "ok"}
