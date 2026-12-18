from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.responses import JSONResponse

from . import db
from .errors import ApiValidationError
from .routers import bills, bsb, rates


@asynccontextmanager
async def lifespan(_: FastAPI):
    db.init_db()
    db.seed_demo()
    yield


app = FastAPI(
    title="Living Room of Satoshi API",
    description="Pay any Australian bill or bank account with bitcoin.",
    version="1.0.0",
    lifespan=lifespan,
)


@app.exception_handler(ApiValidationError)
async def api_validation_error_handler(_request, exc: ApiValidationError):
    return JSONResponse(status_code=400, content=exc.errors)


app.include_router(rates.router, prefix="/api/v1")
app.include_router(bills.router, prefix="/api/v1")
app.include_router(bsb.router, prefix="/api/v1")
