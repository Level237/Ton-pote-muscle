from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field


class ProgramRunRead(BaseModel):
    program_id: str
    completed_sessions: int
    total_sessions: int = 0
    progress_percent: int = 0
    enrolled_at: datetime

    model_config = {"from_attributes": True}


class WorkoutCompleteRequest(BaseModel):
    workout_id: str = Field(min_length=1, max_length=120)
    workout_title: Optional[str] = Field(default=None, max_length=160)
    program_id: Optional[str] = Field(default=None, max_length=120)
    day_number: Optional[int] = Field(default=None, ge=1)
    actual_duration: int = Field(ge=0)
    calories_burned: Optional[int] = Field(default=None, ge=0)
    exercises_count: int = Field(default=0, ge=0)
    difficulty_feedback: int = Field(default=3, ge=1, le=5)
    user_notes: Optional[str] = Field(default=None, max_length=500)


class WorkoutLogRead(BaseModel):
    id: UUID
    workout_id: str
    workout_title: str
    program_id: Optional[str] = None
    day_number: Optional[int] = None
    completed_at: datetime
    actual_duration: int
    calories_burned: Optional[int] = None
    exercises_count: int
    difficulty_feedback: int


class ReportSummaryRead(BaseModel):
    total_sessions: int
    total_minutes: int
    total_kcal: int
    streak_days: int
