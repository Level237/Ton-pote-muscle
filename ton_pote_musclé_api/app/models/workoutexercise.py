from sqlmodel import SQLModel, Field, Relationship
from typing import Optional
from uuid import UUID, uuid4


class WorkoutExercise(SQLModel, table=True):
    __tablename__ = "workout_exercises"

    id: UUID = Field(default_factory=uuid4, primary_key=True, index=True)
    workout_id: UUID = Field(foreign_key="workouts.id", index=True)
    exercise_id: UUID = Field(foreign_key="exercises.id", index=True)

    order: int = Field(default=1)
    reps: Optional[int] = None
    duration: Optional[int] = None
    rest_time: int = Field(default=30)

    workout: "Workout" = Relationship(back_populates="exercises")
    exercise: "Exercise" = Relationship(back_populates="workouts")