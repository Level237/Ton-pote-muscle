from datetime import date
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field


class ChallengeRead(BaseModel):
    id: UUID
    slug: Optional[str] = None
    title: str
    description: str
    palier: str
    program_id: str
    thumbnail_url: Optional[str] = None
    starts_on: date
    ends_on: date
    is_private: bool
    invite_code: Optional[str] = None
    period_weeks: int
    created_by_me: bool = False
    joined_count: int = 0


class PrivateChallengeCreateRequest(BaseModel):
    program_id: str = Field(min_length=1, max_length=120)
    starts_on: date
    days: int = Field(default=28, ge=7, le=90)
    title: Optional[str] = Field(default=None, max_length=80)


class JoinByCodeRequest(BaseModel):
    code: str = Field(min_length=4, max_length=16)


class BoardMemberRead(BaseModel):
    user_id: UUID
    display_name: str
    points: int
    sessions_done: int
    rank: int
    is_current_user: bool


class ChallengeBoardRead(BaseModel):
    challenge_id: UUID
    is_private: bool
    division_label: str
    members: list[BoardMemberRead] = []
