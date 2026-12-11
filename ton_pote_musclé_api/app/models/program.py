from datetime import datetime
from typing import List, Optional
from uuid import UUID, uuid4

from sqlmodel import Field, Relationship, SQLModel


class Program(SQLModel, table=True):
    __tablename__ = "programs"

    id: UUID = Field(default_factory=uuid4, primary_key=True, index=True)
    slug: str = Field(index=True, unique=True)
    title: str = Field(index=True)
    description: str = Field(default="")
    days: int = Field(default=28)
    level: str = Field(default="beginner")
    equipment: str = Field(default="bodyweight")
    thumbnail_url: Optional[str] = None
    is_premium: bool = Field(default=False)
    completed_count: int = Field(default=0)
    created_at: datetime = Field(default_factory=datetime.now)

    slots: List["ProgramSlot"] = Relationship(back_populates="program")


class ProgramSlot(SQLModel, table=True):
    __tablename__ = "program_slots"

    id: UUID = Field(default_factory=uuid4, primary_key=True, index=True)
    program_id: UUID = Field(foreign_key="programs.id", index=True)
    day_number: int = Field(index=True)
    kind: str = Field(default="workout")
    workout_id: Optional[UUID] = Field(default=None, foreign_key="workouts.id")

    program: "Program" = Relationship(back_populates="slots")
