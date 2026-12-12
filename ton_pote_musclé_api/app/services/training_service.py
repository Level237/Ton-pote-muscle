from datetime import date, datetime, timedelta
from uuid import UUID

from sqlalchemy import desc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sqlmodel import select

from app.models.challenge import Challenge, ChallengeMembership
from app.models.enrollment import ProgramEnrollment
from app.models.program import Program
from app.models.user import User
from app.models.workoutlog import WorkoutLog
from app.schemas.training import (
    ProgramRunRead,
    ReportSummaryRead,
    WorkoutCompleteRequest,
    WorkoutLogRead,
)
from app.services import push_service


def _to_uuid_or_none(value: str) -> UUID | None:
    try:
        return UUID(value)
    except ValueError:
        return None


def _compute_percent(done: int, total: int) -> int:
    if total <= 0:
        return 0
    return min(100, round((max(0, done) / total) * 100))


async def _program_workout_counts(
    session: AsyncSession,
    program_ids: list[str],
) -> dict[str, int]:
    if not program_ids:
        return {}

    slugs: list[str] = []
    uuids: list[UUID] = []
    for pid in program_ids:
        parsed = _to_uuid_or_none(pid)
        if parsed is not None:
            uuids.append(parsed)
        else:
            slugs.append(pid)

    conditions = []
    if slugs:
        conditions.append(Program.slug.in_(slugs))
    if uuids:
        conditions.append(Program.id.in_(uuids))
    if not conditions:
        return {}

    clause = conditions[0] if len(conditions) == 1 else (conditions[0] | conditions[1])
    stmt = select(Program).options(selectinload(Program.slots)).where(clause)
    res = await session.execute(stmt)

    counts: dict[str, int] = {}
    for prog in res.scalars().all():
        total = sum(1 for slot in prog.slots if slot.kind != "rest")
        counts[prog.slug] = total
        counts[str(prog.id)] = total
    return counts


def _to_program_run_read(
    enrollment: ProgramEnrollment,
    counts: dict[str, int],
) -> ProgramRunRead:
    total = counts.get(enrollment.program_id, 0)
    return ProgramRunRead(
        program_id=enrollment.program_id,
        completed_sessions=enrollment.completed_sessions,
        total_sessions=total,
        progress_percent=_compute_percent(enrollment.completed_sessions, total),
        enrolled_at=enrollment.enrolled_at,
    )


async def join_program(
    session: AsyncSession,
    user: User,
    program_id: str,
) -> ProgramRunRead:
    stmt = select(ProgramEnrollment).where(
        ProgramEnrollment.user_id == user.id,
        ProgramEnrollment.program_id == program_id,
    )
    result = await session.execute(stmt)
    enrollment = result.scalar_one_or_none()

    if enrollment is None:
        enrollment = ProgramEnrollment(
            user_id=user.id,
            program_id=program_id,
        )
        session.add(enrollment)
        await session.flush()
        await session.refresh(enrollment)

    counts = await _program_workout_counts(session, [enrollment.program_id])
    return _to_program_run_read(enrollment, counts)


async def list_user_programs(
    session: AsyncSession,
    user: User,
) -> list[ProgramRunRead]:
    stmt = (
        select(ProgramEnrollment)
        .where(ProgramEnrollment.user_id == user.id)
        .order_by(desc(ProgramEnrollment.updated_at))
    )
    result = await session.execute(stmt)
    enrollments = result.scalars().all()
    counts = await _program_workout_counts(
        session,
        [item.program_id for item in enrollments],
    )
    return [_to_program_run_read(item, counts) for item in enrollments]


async def complete_workout(
    session: AsyncSession,
    user: User,
    data: WorkoutCompleteRequest,
) -> WorkoutLogRead:
    workout_uuid = _to_uuid_or_none(data.workout_id)
    log = WorkoutLog(
        user_id=user.id,
        workout_id=workout_uuid,
        workout_slug=None if workout_uuid else data.workout_id,
        workout_title=(data.workout_title or data.workout_id).strip(),
        program_slug=data.program_id,
        day_number=data.day_number,
        actual_duration=data.actual_duration,
        calories_burned=data.calories_burned,
        exercises_count=data.exercises_count,
        difficulty_feedback=data.difficulty_feedback,
        user_notes=data.user_notes,
    )
    session.add(log)

    if data.program_id:
        stmt = select(ProgramEnrollment).where(
            ProgramEnrollment.user_id == user.id,
            ProgramEnrollment.program_id == data.program_id,
        )
        res = await session.execute(stmt)
        enrollment = res.scalar_one_or_none()
        if enrollment is None:
            enrollment = ProgramEnrollment(
                user_id=user.id,
                program_id=data.program_id,
                completed_sessions=1,
            )
        else:
            enrollment.completed_sessions += 1
            enrollment.updated_at = datetime.utcnow()
        session.add(enrollment)

        membership_res = await session.execute(
            select(ChallengeMembership)
            .join(Challenge, Challenge.id == ChallengeMembership.challenge_id)
            .where(
                ChallengeMembership.user_id == user.id,
                Challenge.program_id == data.program_id,
                Challenge.ends_on >= date.today(),
            )
        )
        for membership in membership_res.scalars().all():
            membership.sessions_done += 1
            membership.points += 100
            session.add(membership)

    await session.flush()
    await session.refresh(log)
    await push_service.notify_challenge_workout_completed(session, user, log.workout_title)

    return _to_log_read(log)


def _to_log_read(log: WorkoutLog) -> WorkoutLogRead:
    return WorkoutLogRead(
        id=log.id,
        workout_id=str(log.workout_id) if log.workout_id else (log.workout_slug or ""),
        workout_title=log.workout_title,
        program_id=log.program_slug,
        day_number=log.day_number,
        completed_at=log.completed_at,
        actual_duration=log.actual_duration,
        calories_burned=log.calories_burned,
        exercises_count=log.exercises_count,
        difficulty_feedback=log.difficulty_feedback,
    )


async def list_user_history(
    session: AsyncSession,
    user: User,
    limit: int = 50,
    offset: int = 0,
) -> list[WorkoutLogRead]:
    stmt = (
        select(WorkoutLog)
        .where(WorkoutLog.user_id == user.id)
        .order_by(desc(WorkoutLog.completed_at))
        .offset(offset)
        .limit(limit)
    )
    result = await session.execute(stmt)
    return [_to_log_read(item) for item in result.scalars().all()]


async def get_user_report(
    session: AsyncSession,
    user: User,
) -> ReportSummaryRead:
    stmt = select(WorkoutLog).where(WorkoutLog.user_id == user.id)
    result = await session.execute(stmt)
    logs = result.scalars().all()

    total_sessions = len(logs)
    total_seconds = sum(max(0, item.actual_duration) for item in logs)
    total_kcal = sum(max(0, item.calories_burned or 0) for item in logs)

    active_days = {item.completed_at.date() for item in logs}
    today = datetime.utcnow().date()
    cursor = today if today in active_days else today - timedelta(days=1)
    streak = 0
    while cursor in active_days:
        streak += 1
        cursor -= timedelta(days=1)

    return ReportSummaryRead(
        total_sessions=total_sessions,
        total_minutes=round(total_seconds / 60),
        total_kcal=total_kcal,
        streak_days=streak,
    )
