from typing import Optional
from uuid import UUID

from sqlalchemy import asc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sqlmodel import select

from app.models.exercise import Exercise
from app.models.program import Program, ProgramSlot
from app.models.workout import Workout
from app.models.workoutexercise import WorkoutExercise
from app.schemas.catalog import (
    ProgramDetailRead,
    ProgramRead,
    ProgramSlotRead,
    SearchResponse,
    WorkoutDetailRead,
    WorkoutExerciseRead,
    WorkoutRead,
)
from app.schemas.exercise import ExerciseRead


async def list_workouts(
    session: AsyncSession,
    body_part: Optional[str] = None,
    difficulty: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = 50,
) -> list[WorkoutRead]:
    stmt = select(Workout)
    if body_part:
        stmt = stmt.where(Workout.body_part == body_part)
    if difficulty:
        stmt = stmt.where(Workout.difficulty == difficulty)
    if search and search.strip():
        stmt = stmt.where(Workout.title.ilike(f"%{search.strip()}%"))
    stmt = stmt.order_by(asc(Workout.title)).limit(limit)

    result = await session.execute(stmt)
    return [WorkoutRead.model_validate(w) for w in result.scalars().all()]


async def get_workout_detail(
    session: AsyncSession,
    workout_id: UUID,
) -> Optional[WorkoutDetailRead]:
    stmt = (
        select(Workout)
        .where(Workout.id == workout_id)
        .options(selectinload(Workout.exercises).selectinload(WorkoutExercise.exercise))
    )
    result = await session.execute(stmt)
    workout = result.scalar_one_or_none()
    if workout is None:
        return None

    sorted_items = sorted(workout.exercises, key=lambda item: item.order)
    items = [
        WorkoutExerciseRead(
            id=item.id,
            order=item.order,
            reps=item.reps,
            duration=item.duration,
            rest_time=item.rest_time,
            exercise_id=item.exercise_id,
            exercise_title=item.exercise.title if item.exercise else None,
            video_url=item.exercise.video_url if item.exercise else None,
        )
        for item in sorted_items
    ]
    return WorkoutDetailRead(**WorkoutRead.model_validate(workout).model_dump(), items=items)


async def list_programs(
    session: AsyncSession,
    level: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = 50,
) -> list[ProgramRead]:
    stmt = select(Program)
    if level:
        stmt = stmt.where(Program.level == level)
    if search and search.strip():
        stmt = stmt.where(Program.title.ilike(f"%{search.strip()}%"))
    stmt = stmt.order_by(asc(Program.days), asc(Program.title)).limit(limit)

    result = await session.execute(stmt)
    return [ProgramRead.model_validate(p) for p in result.scalars().all()]


async def get_program_detail(
    session: AsyncSession,
    identifier: str,
) -> Optional[ProgramDetailRead]:
    stmt = select(Program).options(selectinload(Program.slots))
    try:
        parsed_id = UUID(identifier)
        stmt = stmt.where(Program.id == parsed_id)
    except ValueError:
        stmt = stmt.where(Program.slug == identifier)

    result = await session.execute(stmt)
    program = result.scalar_one_or_none()
    if program is None:
        return None

    sorted_slots = sorted(program.slots, key=lambda s: s.day_number)
    schedule = [ProgramSlotRead.model_validate(slot) for slot in sorted_slots]
    return ProgramDetailRead(**ProgramRead.model_validate(program).model_dump(), schedule=schedule)


async def unified_search(
    session: AsyncSession,
    query: str,
    limit: int = 12,
) -> SearchResponse:
    q = query.strip()
    if not q:
        return SearchResponse()

    pattern = f"%{q}%"

    programs_res = await session.execute(
        select(Program).where(Program.title.ilike(pattern)).limit(limit)
    )
    workouts_res = await session.execute(
        select(Workout).where(Workout.title.ilike(pattern)).limit(limit)
    )
    exercises_res = await session.execute(
        select(Exercise).where(Exercise.title.ilike(pattern)).limit(limit)
    )

    return SearchResponse(
        programs=[ProgramRead.model_validate(p) for p in programs_res.scalars().all()],
        workouts=[WorkoutRead.model_validate(w) for w in workouts_res.scalars().all()],
        exercises=[ExerciseRead.model_validate(e) for e in exercises_res.scalars().all()],
    )
