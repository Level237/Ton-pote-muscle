"""
Point d'entrée principal de l'API Ton Pote Musclé.

Inclut les routers, la connexion DB, et le middleware.
"""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.db.session import create_db_and_tables, get_session
from app.routers import (
    auth_router,
    catalog_router,
    challenges_router,
    exercises_router,
    me_router,
    training_router,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Démarrage : crée les tables DB si elles n'existent pas."""
    await create_db_and_tables()
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="API pour la gestion des utilisateurs et des entraînements",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(me_router)
app.include_router(catalog_router)
app.include_router(challenges_router)
app.include_router(training_router)
app.include_router(exercises_router)

static_dir = Path(__file__).resolve().parent / "static"
static_dir.mkdir(exist_ok=True)
app.mount("/static", StaticFiles(directory=str(static_dir)), name="static")


@app.get("/", tags=["Health"])
def home():
    return {
        "status": "API is running",
        "name": settings.PROJECT_NAME,
        "version": "1.0.0",
        "docs": "/docs",
    }


@app.get("/health", tags=["Health"])
async def health(session: AsyncSession = Depends(get_session)):
    try:
        await session.execute(text("SELECT 1"))
        db_status = "ok"
    except Exception:
        db_status = "unavailable"

    return {
        "status": "ok" if db_status == "ok" else "degraded",
        "database": db_status,
        "environment": settings.ENVIRONMENT,
    }
