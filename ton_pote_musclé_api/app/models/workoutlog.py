from datetime import datetime
from typing import Optional
from uuid import UUID, uuid4

from sqlmodel import Field, Relationship, SQLModel


class WorkoutLog(SQLModel, table=True):
    __tablename__ = "workout_logs"

    id: UUID = Field(default_factory=uuid4, primary_key=True, index=True)

    user_id: UUID = Field(foreign_key="users.id", index=True)
    workout_id: Optional[UUID] = Field(default=None, foreign_key="workouts.id", index=True)
    workout_slug: Optional[str] = Field(default=None, index=True)
    workout_title: str = Field(default="")
    program_slug: Optional[str] = Field(default=None, index=True)
    day_number: Optional[int] = None

    completed_at: datetime = Field(default_factory=datetime.utcnow, index=True)
    actual_duration: int
    calories_burned: Optional[int] = None
    exercises_count: int = Field(default=0)

    # Score de 1 à 5 (1: Trop facile, 5: Épuisant)
    difficulty_feedback: int = Field(default=3)
    user_notes: Optional[str] = None

    user: "User" = Relationship(back_populates="workout_logs")
    workout: Optional["Workout"] = Relationship(back_populates="logs")
