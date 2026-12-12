import math
import secrets
from datetime import date, timedelta
from typing import Optional
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import asc, delete, desc, func, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sqlmodel import select

from app.models.challenge import Challenge, ChallengeMembership
from app.models.program import Program
from app.models.user import User
from app.models.workoutlog import WorkoutLog
from app.schemas.challenges import (
    BoardDivisionRead,
    BoardMemberRead,
    ChallengeBoardRead,
    ChallengeJourneyRead,
    ChallengeRead,
    JourneyDayRead,
    PrivateChallengeCreateRequest,
)
from app.services import push_service

CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
LEAGUE_MAX = 30
MIN_PUBLIC_RANKING_MEMBERS = 6
TIER_NAMES = ("Obsidienne", "Or", "Argent", "Bronze")
TIER_ORDER_ASC = ("bronze", "argent", "or", "obsidienne")
TIER_ORDER_DESC = ("obsidienne", "or", "argent", "bronze")
TIER_META = {
    "obsidienne": (1, "Obsidienne D1"),
    "or": (2, "Or D2"),
    "argent": (3, "Argent D3"),
    "bronze": (4, "Bronze D4"),
    "unique": (1, "Ligue Unique"),
}


def _division_label(division: int, total_divisions: int, is_private: bool) -> str:
    if is_private or total_divisions <= 1:
        return "Ligue Unique" if is_private else f"{TIER_NAMES[0]} D1"
    tier = TIER_NAMES[min(division - 1, len(TIER_NAMES) - 1)]
    return f"{tier} D{division}"


def _split_division_sizes(member_count: int, is_private: bool) -> list[int]:
    if member_count <= 0:
        return []
    if is_private or member_count <= LEAGUE_MAX:
        return [member_count]
    count = math.ceil(member_count / LEAGUE_MAX)
    base = member_count // count
    remainder = member_count % count
    return [base + (1 if idx < remainder else 0) for idx in range(count)]


def _normalize_code(raw: str) -> str:
    clean = raw.strip().upper()
    return clean if clean.startswith("TPM-") else f"TPM-{clean}"


def _generate_invite_code() -> str:
    suffix = "".join(secrets.choice(CODE_ALPHABET) for _ in range(4))
    return f"TPM-{suffix}"


async def _find_challenge(session: AsyncSession, identifier: str) -> Optional[Challenge]:
    stmt = select(Challenge)
    try:
        uid = UUID(identifier)
        stmt = stmt.where(Challenge.id == uid)
    except ValueError:
        stmt = stmt.where(Challenge.slug == identifier)
    res = await session.execute(stmt)
    return res.scalar_one_or_none()


async def _to_challenge_read(
    session: AsyncSession,
    challenge: Challenge,
    user: User,
    *,
    done_count: int = 0,
    total_sessions: int = 0,
) -> ChallengeRead:
    count_res = await session.execute(
        select(func.count(ChallengeMembership.id)).where(
            ChallengeMembership.challenge_id == challenge.id
        )
    )
    joined_count = int(count_res.scalar() or 0)
    progress_percent = (
        min(100, round((max(0, done_count) / total_sessions) * 100))
        if total_sessions > 0
        else 0
    )

    return ChallengeRead(
        id=challenge.id,
        slug=challenge.slug,
        title=challenge.title,
        description=challenge.description,
        palier=challenge.palier,
        program_id=challenge.program_id,
        thumbnail_url=challenge.thumbnail_url,
        starts_on=challenge.starts_on,
        ends_on=challenge.ends_on,
        is_private=challenge.is_private,
        invite_code=challenge.invite_code,
        period_weeks=challenge.period_weeks,
        created_by_me=challenge.creator_id == user.id,
        joined_count=joined_count,
        done_count=done_count,
        total_sessions=total_sessions,
        progress_percent=progress_percent,
    )


async def _release_expired_private_codes(session: AsyncSession) -> None:
    await session.execute(
        update(Challenge)
        .where(
            Challenge.is_private == True,  # noqa: E712
            Challenge.ends_on < date.today(),
            Challenge.invite_code.is_not(None),
        )
        .values(invite_code=None)
    )


async def list_challenges(session: AsyncSession, user: User) -> list[ChallengeRead]:
    today = date.today()
    stmt = (
        select(Challenge)
        .where(
            (Challenge.is_private == False)  # noqa: E712
            | ((Challenge.creator_id == user.id) & (Challenge.ends_on >= today))
        )
        .order_by(desc(Challenge.created_at))
    )
    res = await session.execute(stmt)
    items = res.scalars().all()
    return [await _to_challenge_read(session, item, user) for item in items]


async def list_my_challenges(session: AsyncSession, user: User) -> list[ChallengeRead]:
    today = date.today()
    stmt = (
        select(Challenge)
        .join(ChallengeMembership, ChallengeMembership.challenge_id == Challenge.id)
        .where(
            ChallengeMembership.user_id == user.id,
            (Challenge.is_private == False) | (Challenge.ends_on >= today),  # noqa: E712
        )
        .order_by(desc(ChallengeMembership.joined_at))
    )
    res = await session.execute(stmt)
    challenges = res.scalars().all()
    if not challenges:
        return []

    program_ids = list({c.program_id for c in challenges})
    slugs: list[str] = []
    uuids: list[UUID] = []
    for pid in program_ids:
        try:
            uuids.append(UUID(pid))
        except ValueError:
            slugs.append(pid)

    programs_by_key: dict[str, Program] = {}
    conditions = []
    if slugs:
        conditions.append(Program.slug.in_(slugs))
    if uuids:
        conditions.append(Program.id.in_(uuids))
    if conditions:
        clause = conditions[0] if len(conditions) == 1 else (conditions[0] | conditions[1])
        prog_res = await session.execute(
            select(Program).options(selectinload(Program.slots)).where(clause)
        )
        for prog in prog_res.scalars().all():
            programs_by_key[prog.slug] = prog
            programs_by_key[str(prog.id)] = prog

    logs_res = await session.execute(
        select(WorkoutLog).where(
            WorkoutLog.user_id == user.id,
            WorkoutLog.program_slug.in_(program_ids),
        )
    )
    logs_by_program: dict[str, list[WorkoutLog]] = {}
    for log in logs_res.scalars().all():
        if log.program_slug:
            logs_by_program.setdefault(log.program_slug, []).append(log)

    results: list[ChallengeRead] = []
    for challenge in challenges:
        prog = programs_by_key.get(challenge.program_id)
        slots = sorted(prog.slots, key=lambda s: s.day_number) if prog else []
        prog_logs = logs_by_program.get(challenge.program_id, [])
        done_days = {log.day_number for log in prog_logs if log.day_number is not None}
        done_dates = {log.completed_at.date() for log in prog_logs}

        done_count = 0
        total_sessions = 0
        for slot in slots:
            if slot.kind == "rest":
                continue
            total_sessions += 1
            slot_date = challenge.starts_on + timedelta(days=slot.day_number - 1)
            if slot.day_number in done_days or slot_date in done_dates:
                done_count += 1

        results.append(
            await _to_challenge_read(
                session,
                challenge,
                user,
                done_count=done_count,
                total_sessions=total_sessions,
            )
        )

    return results


async def join_challenge(
    session: AsyncSession,
    user: User,
    identifier: str,
) -> ChallengeRead:
    challenge = await _find_challenge(session, identifier)
    if challenge is None:
        raise HTTPException(status_code=404, detail="Défi introuvable.")

    existing = await session.execute(
        select(ChallengeMembership).where(
            ChallengeMembership.challenge_id == challenge.id,
            ChallengeMembership.user_id == user.id,
        )
    )
    if existing.scalar_one_or_none() is None:
        initial_tier = "unique" if challenge.is_private else "bronze"
        session.add(
            ChallengeMembership(
                challenge_id=challenge.id,
                user_id=user.id,
                league_tier=initial_tier,
            )
        )
        await session.flush()
        await push_service.notify_salon_joined(session, challenge, user)

    return await _to_challenge_read(session, challenge, user)


async def leave_challenge(
    session: AsyncSession,
    user: User,
    identifier: str,
) -> None:
    challenge = await _find_challenge(session, identifier)
    if challenge is None:
        raise HTTPException(status_code=404, detail="Défi introuvable.")

    await session.execute(
        delete(ChallengeMembership).where(
            ChallengeMembership.challenge_id == challenge.id,
            ChallengeMembership.user_id == user.id,
        )
    )


async def create_private_challenge(
    session: AsyncSession,
    user: User,
    data: PrivateChallengeCreateRequest,
) -> ChallengeRead:
    await _release_expired_private_codes(session)

    code = _generate_invite_code()
    for _ in range(5):
        exists = await session.execute(
            select(Challenge.id).where(Challenge.invite_code == code)
        )
        if exists.scalar_one_or_none() is None:
            break
        code = _generate_invite_code()

    weeks = max(1, round(data.days / 7))
    ends_on = data.starts_on + timedelta(days=data.days - 1)
    title = data.title.strip() if data.title and data.title.strip() else "Défi privé · Amis"

    prog_res = await session.execute(
        select(Program.thumbnail_url).where(Program.slug == data.program_id)
    )
    program_thumb = prog_res.scalar_one_or_none()

    challenge = Challenge(
        title=title,
        description=f"Défi privé entre amis sur {data.days} jours ({weeks} semaines). Code : {code}.",
        palier="base",
        program_id=data.program_id,
        thumbnail_url=program_thumb,
        starts_on=data.starts_on,
        ends_on=ends_on,
        is_private=True,
        invite_code=code,
        creator_id=user.id,
        period_weeks=weeks,
    )
    session.add(challenge)
    await session.flush()

    session.add(
        ChallengeMembership(
            challenge_id=challenge.id,
            user_id=user.id,
            league_tier="unique",
        )
    )
    await session.flush()
    await session.refresh(challenge)

    return await _to_challenge_read(session, challenge, user)


async def join_private_by_code(
    session: AsyncSession,
    user: User,
    raw_code: str,
) -> ChallengeRead:
    code = _normalize_code(raw_code)
    res = await session.execute(
        select(Challenge).where(
            Challenge.is_private == True,  # noqa: E712
            Challenge.invite_code == code,
        )
    )
    challenge = res.scalar_one_or_none()
    if challenge is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Aucun salon trouvé avec ce code.",
        )

    if challenge.ends_on < date.today():
        challenge.invite_code = None
        await session.flush()
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail="Ce défi privé est terminé, le code d'invitation a expiré.",
        )

    existing = await session.execute(
        select(ChallengeMembership).where(
            ChallengeMembership.challenge_id == challenge.id,
            ChallengeMembership.user_id == user.id,
        )
    )
    if existing.scalar_one_or_none() is None:
        initial_tier = "unique" if challenge.is_private else "bronze"
        session.add(
            ChallengeMembership(
                challenge_id=challenge.id,
                user_id=user.id,
                league_tier=initial_tier,
            )
        )
        await session.flush()
        await push_service.notify_salon_joined(session, challenge, user)

    return await _to_challenge_read(session, challenge, user)


async def delete_private_challenge(
    session: AsyncSession,
    user: User,
    challenge_id: UUID,
) -> None:
    res = await session.execute(select(Challenge).where(Challenge.id == challenge_id))
    challenge = res.scalar_one_or_none()
    if challenge is None or not challenge.is_private:
        raise HTTPException(status_code=404, detail="Salon privé introuvable.")

    if challenge.creator_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Seul le créateur peut supprimer ce salon.",
        )

    await session.execute(
        delete(ChallengeMembership).where(ChallengeMembership.challenge_id == challenge.id)
    )
    await session.delete(challenge)


async def _evaluate_completed_weeks(
    session: AsyncSession,
    challenge: Challenge,
) -> None:
    if challenge.is_private:
        return

    today = date.today()
    if today <= challenge.starts_on:
        return

    current_week = max(1, ((today - challenge.starts_on).days // 7) + 1)
    target_week = min(challenge.period_weeks, current_week - 1)
    if target_week <= challenge.last_evaluated_week:
        return

    res = await session.execute(
        select(ChallengeMembership)
        .where(ChallengeMembership.challenge_id == challenge.id)
        .order_by(
            desc(ChallengeMembership.sessions_done > 0),
            desc(ChallengeMembership.points),
            desc(ChallengeMembership.sessions_done),
            asc(ChallengeMembership.joined_at),
        )
    )
    memberships = res.scalars().all()
    if len(memberships) < MIN_PUBLIC_RANKING_MEMBERS:
        return

    for _ in range(challenge.last_evaluated_week + 1, target_week + 1):
        by_tier: dict[str, list[ChallengeMembership]] = {t: [] for t in TIER_ORDER_ASC}
        for m in memberships:
            key = m.league_tier if m.league_tier in by_tier else "bronze"
            by_tier[key].append(m)

        pending_changes: list[tuple[ChallengeMembership, str]] = []

        for idx, current_key in enumerate(TIER_ORDER_ASC):
            group = by_tier[current_key]
            if not group:
                continue

            promoted_ids: set[UUID] = set()

            # Promotion vers la ligue supérieure (Top 5 actif)
            if idx < len(TIER_ORDER_ASC) - 1:
                next_key = TIER_ORDER_ASC[idx + 1]
                active_members = [m for m in group if m.sessions_done > 0]
                if active_members:
                    promote_k = min(5, max(1, len(group) // 3))
                    for member in active_members[:promote_k]:
                        pending_changes.append((member, next_key))
                        promoted_ids.add(member.id)

            # Descente vers la ligue inférieure (inactifs ou bas du classement)
            if idx > 0:
                prev_key = TIER_ORDER_ASC[idx - 1]
                eligible_for_drop = [m for m in group if m.id not in promoted_ids]
                dropped_ids: set[UUID] = set()

                for member in eligible_for_drop:
                    if member.sessions_done == 0:
                        pending_changes.append((member, prev_key))
                        dropped_ids.add(member.id)

                if len(group) >= 4:
                    relegate_k = min(5, max(1, len(group) // 5))
                    tail = eligible_for_drop[-relegate_k:]
                    for member in tail:
                        if member.id not in dropped_ids:
                            pending_changes.append((member, prev_key))
                            dropped_ids.add(member.id)

        for member, target_tier in pending_changes:
            member.league_tier = target_tier

    challenge.last_evaluated_week = target_week
    await session.flush()


async def get_challenge_board(
    session: AsyncSession,
    user: User,
    identifier: str,
) -> ChallengeBoardRead:
    challenge = await _find_challenge(session, identifier)
    if challenge is None:
        raise HTTPException(status_code=404, detail="Défi introuvable.")

    await _evaluate_completed_weeks(session, challenge)

    stmt = (
        select(ChallengeMembership, User)
        .join(User, User.id == ChallengeMembership.user_id)
        .where(ChallengeMembership.challenge_id == challenge.id)
        .order_by(
            desc(ChallengeMembership.sessions_done > 0),
            desc(ChallengeMembership.points),
            desc(ChallengeMembership.sessions_done),
            asc(ChallengeMembership.joined_at),
        )
    )
    res = await session.execute(stmt)
    rows = res.all()

    divisions: list[BoardDivisionRead] = []
    flat_members: list[BoardMemberRead] = []
    my_league_tier: Optional[str] = None
    my_rank: Optional[int] = None
    my_points = 0
    my_division_size = 0

    if challenge.is_private:
        div_members = [
            BoardMemberRead(
                user_id=member_user.id,
                display_name=member_user.display_name or member_user.email.split("@")[0],
                avatar_url=member_user.avatar_url,
                points=membership.points,
                sessions_done=membership.sessions_done,
                rank=local_rank,
                inactive=membership.sessions_done == 0,
                is_current_user=member_user.id == user.id,
            )
            for local_rank, (membership, member_user) in enumerate(rows, start=1)
        ]
        flat_members.extend(div_members)
        if div_members:
            divisions.append(
                BoardDivisionRead(
                    division=1,
                    tier_key="unique",
                    label="Ligue Unique",
                    members=div_members,
                )
            )
            for m in div_members:
                if m.is_current_user:
                    my_league_tier = "unique"
                    my_rank = m.rank
                    my_points = m.points
                    my_division_size = len(div_members)
                    break
    else:
        grouped: dict[str, list[tuple[ChallengeMembership, User]]] = {
            t: [] for t in TIER_ORDER_DESC
        }
        for membership, member_user in rows:
            tier_key = (
                membership.league_tier
                if membership.league_tier in grouped
                else "bronze"
            )
            grouped[tier_key].append((membership, member_user))

        for tier_key in TIER_ORDER_DESC:
            chunk = grouped[tier_key]
            if not chunk:
                continue
            div_num, div_label = TIER_META[tier_key]
            div_members = [
                BoardMemberRead(
                    user_id=member_user.id,
                    display_name=member_user.display_name or member_user.email.split("@")[0],
                    avatar_url=member_user.avatar_url,
                    points=membership.points,
                    sessions_done=membership.sessions_done,
                    rank=local_rank,
                    inactive=membership.sessions_done == 0,
                    is_current_user=member_user.id == user.id,
                )
                for local_rank, (membership, member_user) in enumerate(chunk, start=1)
            ]
            flat_members.extend(div_members)
            divisions.append(
                BoardDivisionRead(
                    division=div_num,
                    tier_key=tier_key,
                    label=div_label,
                    members=div_members,
                )
            )
            for m in div_members:
                if m.is_current_user:
                    my_league_tier = tier_key
                    my_rank = m.rank
                    my_points = m.points
                    my_division_size = len(div_members)
                    break

    return ChallengeBoardRead(
        challenge_id=challenge.id,
        is_private=challenge.is_private,
        division_label=divisions[0].label if divisions else ("Ligue Unique" if challenge.is_private else "Bronze D4"),
        my_league_tier=my_league_tier,
        my_rank=my_rank,
        my_points=my_points,
        my_division_size=my_division_size,
        divisions=divisions,
        members=flat_members,
    )


async def get_challenge_journey(
    session: AsyncSession,
    user: User,
    identifier: str,
) -> ChallengeJourneyRead:
    challenge = await _find_challenge(session, identifier)
    if challenge is None:
        raise HTTPException(status_code=404, detail="Défi introuvable.")

    prog_stmt = select(Program).options(selectinload(Program.slots))
    try:
        prog_uid = UUID(challenge.program_id)
        prog_stmt = prog_stmt.where(Program.id == prog_uid)
    except ValueError:
        prog_stmt = prog_stmt.where(Program.slug == challenge.program_id)

    prog_res = await session.execute(prog_stmt)
    program = prog_res.scalar_one_or_none()
    slots = sorted(program.slots, key=lambda s: s.day_number) if program else []

    logs_res = await session.execute(
        select(WorkoutLog).where(
            WorkoutLog.user_id == user.id,
            WorkoutLog.program_slug == challenge.program_id,
        )
    )
    logs = logs_res.scalars().all()
    done_days = {log.day_number for log in logs if log.day_number is not None}
    done_dates = {log.completed_at.date() for log in logs}

    today = date.today()
    days: list[JourneyDayRead] = []
    done_count = 0
    total_sessions = 0
    current_day = 1

    for slot in slots:
        slot_date = challenge.starts_on + timedelta(days=slot.day_number - 1)
        if slot_date <= today:
            current_day = slot.day_number

        if slot.kind == "rest":
            day_status = "rest"
        else:
            total_sessions += 1
            is_done = slot.day_number in done_days or slot_date in done_dates
            if is_done:
                day_status = "done"
                done_count += 1
            elif slot_date == today:
                day_status = "today"
            elif slot_date < today:
                day_status = "missed"
            else:
                day_status = "upcoming"

        days.append(
            JourneyDayRead(
                day_number=slot.day_number,
                date=slot_date,
                kind=slot.kind,
                workout_id=str(slot.workout_id) if slot.workout_id else None,
                status=day_status,
            )
        )

    progress_percent = (
        min(100, round((done_count / total_sessions) * 100))
        if total_sessions > 0
        else 0
    )

    return ChallengeJourneyRead(
        challenge_id=challenge.id,
        done_count=done_count,
        total_sessions=total_sessions,
        progress_percent=progress_percent,
        current_day=current_day,
        days=days,
    )
