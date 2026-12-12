from datetime import date, datetime
from typing import Optional
from uuid import UUID, uuid4

from sqlmodel import Field, SQLModel


class Challenge(SQLModel, table=True):
    __tablename__ = "challenges"

    id: UUID = Field(default_factory=uuid4, primary_key=True, index=True)
    slug: Optional[str] = Field(default=None, index=True, unique=True)
    title: str = Field(index=True)
    description: str = Field(default="")
    palier: str = Field(default="base")
    program_id: str = Field(index=True)
    thumbnail_url: Optional[str] = None
    starts_on: date
    ends_on: date
    is_private: bool = Field(default=False, index=True)
    invite_code: Optional[str] = Field(default=None, index=True, unique=True)
    creator_id: Optional[UUID] = Field(default=None, foreign_key="users.id", index=True)
    period_weeks: int = Field(default=4)
    last_evaluated_week: int = Field(default=0)
    created_at: datetime = Field(default_factory=datetime.utcnow)


class ChallengeMembership(SQLModel, table=True):
    __tablename__ = "challenge_memberships"

    id: UUID = Field(default_factory=uuid4, primary_key=True, index=True)
    challenge_id: UUID = Field(foreign_key="challenges.id", index=True)
    user_id: UUID = Field(foreign_key="users.id", index=True)
    league_tier: str = Field(default="bronze", index=True)
    points: int = Field(default=0)
    sessions_done: int = Field(default=0)
    joined_at: datetime = Field(default_factory=datetime.utcnow)
