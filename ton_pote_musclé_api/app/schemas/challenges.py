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
    done_count: int = 0
    total_sessions: int = 0
    progress_percent: int = 0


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
    avatar_url: Optional[str] = None
    points: int
    sessions_done: int
    rank: int
    inactive: bool = False
    is_current_user: bool


class BoardDivisionRead(BaseModel):
    division: int
    tier_key: str = "bronze"
    label: str
    members: list[BoardMemberRead] = []


class ChallengeBoardRead(BaseModel):
    challenge_id: UUID
    is_private: bool
    division_label: str
    my_league_tier: Optional[str] = None
    my_rank: Optional[int] = None
    my_points: int = 0
    my_division_size: int = 0
    divisions: list[BoardDivisionRead] = []
    members: list[BoardMemberRead] = []


class JourneyDayRead(BaseModel):
    day_number: int
    date: date
    kind: str
    workout_id: Optional[str] = None
    status: str


class ChallengeJourneyRead(BaseModel):
    challenge_id: UUID
    done_count: int
    total_sessions: int
    progress_percent: int = 0
    current_day: int
    days: list[JourneyDayRead] = []
