from typing import Optional
from uuid import UUID

from pydantic import BaseModel

from app.schemas.exercise import ExerciseRead


class WorkoutExerciseRead(BaseModel):
    id: UUID
    order: int
    reps: Optional[int] = None
    duration: Optional[int] = None
    rest_time: int
    exercise_id: UUID
    exercise_title: Optional[str] = None
    video_url: Optional[str] = None


class WorkoutRead(BaseModel):
    id: UUID
    slug: Optional[str] = None
    title: str
    difficulty: str
    body_part: Optional[str] = None
    total_duration: int
    is_premium: bool = False
    thumbnail_url: Optional[str] = None

    model_config = {"from_attributes": True}


class WorkoutDetailRead(WorkoutRead):
    items: list[WorkoutExerciseRead] = []


class ProgramSlotRead(BaseModel):
    day_number: int
    kind: str
    workout_id: Optional[UUID] = None

    model_config = {"from_attributes": True}


class ProgramRead(BaseModel):
    id: UUID
    slug: str
    title: str
    description: str
    days: int
    level: str
    equipment: str
    thumbnail_url: Optional[str] = None
    is_premium: bool = False
    completed_count: int = 0

    model_config = {"from_attributes": True}


class ProgramDetailRead(ProgramRead):
    schedule: list[ProgramSlotRead] = []


class SearchResponse(BaseModel):
    programs: list[ProgramRead] = []
    workouts: list[WorkoutRead] = []
    exercises: list[ExerciseRead] = []
