import asyncio
import json
import secrets
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.core.config import settings
from app.core.security import (
    create_access_token,
    hash_password,
    verify_password,
)
from app.models.user import User
from app.schemas.auth import (
    GoogleAuthRequest,
    LoginRequest,
    RegisterRequest,
    UserUpdate,
)


DEFAULT_AVATARS = (
    "avatar:🦁:#2B2E12",
    "avatar:🐺:#1C2838",
    "avatar:🦊:#2A223B",
    "avatar:🦅:#1D2F2A",
    "avatar:🐻:#33241B",
    "avatar:🐯:#352614",
    "avatar:🦍:#25252B",
    "avatar:🦈:#162A36",
)


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def _verify_google_id_token_sync(id_token: str) -> tuple[str, str | None]:
    url = "https://oauth2.googleapis.com/tokeninfo?" + urllib.parse.urlencode(
        {"id_token": id_token}
    )
    req = urllib.request.Request(url, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=6) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Jeton Google invalide ou expiré.",
        )

    email = data.get("email")
    email_verified = str(data.get("email_verified", "")).lower() == "true"
    if not isinstance(email, str) or not email_verified:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Adresse Google non vérifiée.",
        )

    name = data.get("name") if isinstance(data.get("name"), str) else None
    return _normalize_email(email), name


async def register_user(session: AsyncSession, data: RegisterRequest) -> tuple[User, str]:
    email = _normalize_email(data.email)
    existing = await session.execute(select(User).where(User.email == email))
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Un compte existe déjà avec cette adresse e-mail.",
        )

    display_name = data.display_name.strip() if data.display_name else None
    default_avatar = secrets.choice(DEFAULT_AVATARS)
    user = User(
        email=email,
        display_name=display_name or None,
        avatar_url=default_avatar,
        hashed_password=hash_password(data.password),
        auth_provider="email",
    )
    session.add(user)
    await session.flush()
    await session.refresh(user)

    token = create_access_token(user.id)
    return user, token


async def authenticate_user(session: AsyncSession, data: LoginRequest) -> tuple[User, str]:
    email = _normalize_email(data.email)
    result = await session.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if user is None or not verify_password(data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail ou mot de passe incorrect.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Ce compte est désactivé.",
        )

    token = create_access_token(user.id)
    return user, token


async def authenticate_google(
    session: AsyncSession,
    data: GoogleAuthRequest,
) -> tuple[User, str]:
    if data.id_token:
        email, token_name = await asyncio.to_thread(
            _verify_google_id_token_sync, data.id_token
        )
        display_name = data.display_name or token_name
    elif settings.ENVIRONMENT == "development" and data.email:
        email = _normalize_email(data.email)
        display_name = data.display_name
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Jeton Google requis.",
        )

    result = await session.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if user is None:
        user = User(
            email=email,
            display_name=display_name.strip() if display_name else None,
            hashed_password=hash_password(secrets.token_urlsafe(32)),
            auth_provider="google",
        )
        session.add(user)
        await session.flush()
        await session.refresh(user)
    elif not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Ce compte est désactivé.",
        )

    token = create_access_token(user.id)
    return user, token


async def update_user_profile(
    session: AsyncSession,
    user: User,
    data: UserUpdate,
) -> User:
    updates = data.model_dump(exclude_unset=True)
    if "display_name" in updates and isinstance(updates["display_name"], str):
        updates["display_name"] = updates["display_name"].strip() or None

    for key, value in updates.items():
        setattr(user, key, value)

    user.updated_at = datetime.now()
    session.add(user)
    await session.flush()
    await session.refresh(user)
    return user
