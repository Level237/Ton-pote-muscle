from sqlmodel import SQLModel, Field, Relationship
from typing import Optional, List
from uuid import UUID, uuid4


class Workout(SQLModel, table=True):
    __tablename__ = "workouts"

    id: UUID = Field(default_factory=uuid4, primary_key=True, index=True)
    slug: Optional[str] = Field(default=None, index=True, unique=True)
    title: str = Field(index=True)
    difficulty: str
    body_part: Optional[str] = Field(default=None, index=True)
    total_duration: int
    is_premium: bool = Field(default=False)
    thumbnail_url: Optional[str] = None

    exercises: List["WorkoutExercise"] = Relationship(back_populates="workout")
    logs: List["WorkoutLog"] = Relationship(back_populates="workout")