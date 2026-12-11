from app.routers.auth import auth_router, me_router
from app.routers.catalog import catalog_router
from app.routers.challenges import challenges_router
from app.routers.exercises import router as exercises_router
from app.routers.training import training_router

__all__ = [
    "auth_router",
    "me_router",
    "catalog_router",
    "challenges_router",
    "training_router",
    "exercises_router",
]
