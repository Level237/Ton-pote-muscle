from typing import List, Optional
from uuid import UUID, uuid4

from sqlalchemy import JSON, Column
from sqlmodel import Field, Relationship, SQLModel


class Exercise(SQLModel, table=True):
    __tablename__ = "exercises"

    id: UUID = Field(default_factory=uuid4, primary_key=True, index=True)
    title: str = Field(index=True)
    description: Optional[str] = None

    gif_url: Optional[str] = None
    video_url: Optional[str] = None

    body_parts: List[str] = Field(default=[], sa_column=Column(JSON))
    target_muscles: List[str] = Field(default=[], sa_column=Column(JSON))
    secondary_muscles: List[str] = Field(default=[], sa_column=Column(JSON))
    equipments: List[str] = Field(default=[], sa_column=Column(JSON))

    instructions: List[str] = Field(default=[], sa_column=Column(JSON))

    is_premium: bool = Field(default=False)

    workouts: List["WorkoutExercise"] = Relationship(back_populates="exercise")
