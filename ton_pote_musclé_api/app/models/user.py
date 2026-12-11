from sqlmodel import SQLModel, Field, Relationship
from typing import Optional, List
from datetime import datetime
from uuid import UUID, uuid4
from enum import Enum

from sqlalchemy import Column, JSON


class Gender(str, Enum):
    MALE = "male"
    FEMALE = "female"
    OTHER = "other"


class ActivityLevel(str, Enum):
    SEDENTARY = "sedentary"
    LIGHTLY_ACTIVE = "legerement_actif"
    MODERATELY_ACTIVE = "moderement_actif"
    VERY_ACTIVE = "tres_actif"


class UserBase(SQLModel):
    email: str = Field(index=True, unique=True)
    phone: Optional[str] = Field(default=None, index=True, unique=True)
    user_name: Optional[str] = Field(default=None, index=True, unique=True)
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None

    gender: Optional[Gender] = None
    weight: Optional[float] = None
    height_cm: Optional[float] = None
    activity_level: Optional[ActivityLevel] = None

    motivations: List[str] = Field(default=[], sa_column=Column(JSON))
    is_active: bool = Field(default=True)
    is_premium: bool = Field(default=False)

    main_goal: Optional[str] = None
    fitness_level: Optional[str] = None
    weight_unit: str = Field(default="kg")
    reminders_enabled: bool = Field(default=True)
    auth_provider: str = Field(default="email")
    expo_push_token: Optional[str] = Field(default=None, index=True)


class User(UserBase, table=True):
    __tablename__ = "users"

    id: UUID = Field(default_factory=uuid4, primary_key=True, index=True)
    hashed_password: str = Field()
    created_at: datetime = Field(default_factory=datetime.now)
    updated_at: datetime = Field(default_factory=datetime.now)

    workout_logs: List["WorkoutLog"] = Relationship(back_populates="user")
