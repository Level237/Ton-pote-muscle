from datetime import datetime
from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field

from app.models.user import ActivityLevel, Gender


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    display_name: Optional[str] = Field(default=None, max_length=60)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class GoogleAuthRequest(BaseModel):
    id_token: Optional[str] = None
    email: Optional[EmailStr] = None
    display_name: Optional[str] = Field(default=None, max_length=60)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class UserRead(BaseModel):
    id: UUID
    email: EmailStr
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None
    user_name: Optional[str] = None
    gender: Optional[Gender] = None
    weight: Optional[float] = None
    height_cm: Optional[float] = None
    activity_level: Optional[ActivityLevel] = None
    motivations: list[str] = []
    main_goal: Optional[str] = None
    fitness_level: Optional[str] = None
    weight_unit: str = "kg"
    reminders_enabled: bool = True
    auth_provider: str = "email"
    is_premium: bool = False
    created_at: datetime

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    display_name: Optional[str] = Field(default=None, max_length=60)
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    gender: Optional[Gender] = None
    weight: Optional[float] = Field(default=None, gt=0, lt=500)
    height_cm: Optional[float] = Field(default=None, gt=50, lt=300)
    activity_level: Optional[ActivityLevel] = None
    motivations: Optional[list[str]] = None
    main_goal: Optional[str] = Field(default=None, max_length=80)
    fitness_level: Optional[str] = Field(default=None, max_length=80)
    weight_unit: Optional[Literal["kg", "lb"]] = None
    reminders_enabled: Optional[bool] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in_minutes: int
    user: UserRead


class PushTokenRequest(BaseModel):
    expo_push_token: str = Field(min_length=10, max_length=255)


class MessageResponse(BaseModel):
    message: str
