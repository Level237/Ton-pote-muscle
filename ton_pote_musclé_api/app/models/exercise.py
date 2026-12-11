from sqlmodel import SQLModel, Field, Relationship
from typing import Optional, List
from uuid import UUID, uuid4


class Exercise(SQLModel, table=True):
    __tablename__ = "exercises"

    id: UUID = Field(default_factory=uuid4, primary_key=True, index=True)
    title: str = Field(index=True)
    description: Optional[str] = None

    gif_url: Optional[str] = None
    video_url: Optional[str] = None

    body_parts: List[str] = Field(default=[], sa_column_kwargs={"server_default": "[]"})
    target_muscles: List[str] = Field(default=[], sa_column_kwargs={"server_default": "[]"})
    secondary_muscles: List[str] = Field(default=[], sa_column_kwargs={"server_default": "[]"})
    equipments: List[str] = Field(default=[], sa_column_kwargs={"server_default": "[]"})

    instructions: List[str] = Field(default=[], sa_column_kwargs={"server_default": "[]"})

    is_premium: bool = Field(default=False)

    workouts: List["WorkoutExercise"] = Relationship(back_populates="exercise")