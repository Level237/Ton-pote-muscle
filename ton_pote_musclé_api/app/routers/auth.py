from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import get_current_user
from app.db.session import get_session
from app.models.user import User
from app.schemas.auth import (
    ForgotPasswordRequest,
    GoogleAuthRequest,
    LoginRequest,
    MessageResponse,
    PushTokenRequest,
    RegisterRequest,
    TokenResponse,
    UserRead,
    UserUpdate,
)
from app.services import auth_service

auth_router = APIRouter(prefix="/auth", tags=["Authentification"])
me_router = APIRouter(tags=["Profil"])


@auth_router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
)
async def register(
    data: RegisterRequest,
    session: AsyncSession = Depends(get_session),
):
    user, token = await auth_service.register_user(session, data)
    return TokenResponse(
        access_token=token,
        expires_in_minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES,
        user=UserRead.model_validate(user),
    )


@auth_router.post("/login", response_model=TokenResponse)
async def login(
    data: LoginRequest,
    session: AsyncSession = Depends(get_session),
):
    user, token = await auth_service.authenticate_user(session, data)
    return TokenResponse(
        access_token=token,
        expires_in_minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES,
        user=UserRead.model_validate(user),
    )


@auth_router.post("/google", response_model=TokenResponse)
async def google_login(
    data: GoogleAuthRequest,
    session: AsyncSession = Depends(get_session),
):
    user, token = await auth_service.authenticate_google(session, data)
    return TokenResponse(
        access_token=token,
        expires_in_minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES,
        user=UserRead.model_validate(user),
    )


@auth_router.post("/forgot-password", response_model=MessageResponse)
async def forgot_password(data: ForgotPasswordRequest):
    return MessageResponse(
        message="Si un compte existe pour cette adresse, un lien de réinitialisation a été envoyé."
    )


@me_router.get("/me", response_model=UserRead)
async def read_me(current_user: User = Depends(get_current_user)):
    return UserRead.model_validate(current_user)


@me_router.patch("/me", response_model=UserRead)
async def update_me(
    data: UserUpdate,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    updated = await auth_service.update_user_profile(session, current_user, data)
    return UserRead.model_validate(updated)


@me_router.post("/me/push-token", response_model=MessageResponse)
async def save_push_token(
    data: PushTokenRequest,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    current_user.expo_push_token = data.expo_push_token.strip()
    session.add(current_user)
    await session.flush()
    return MessageResponse(message="Jeton push enregistré.")
