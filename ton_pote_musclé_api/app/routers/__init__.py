from app.routers.auth import auth_router, me_router
from app.routers.exercises import router as exercises_router

__all__ = ["auth_router", "me_router", "exercises_router"]
