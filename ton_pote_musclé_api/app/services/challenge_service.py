import secrets
from datetime import timedelta
from typing import Optional
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import asc, delete, desc, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.models.challenge import Challenge, ChallengeMembership
from app.models.program import Program
from app.models.user import User
from app.schemas.challenges import (
    BoardMemberRead,
    ChallengeBoardRead,
    ChallengeRead,
    PrivateChallengeCreateRequest,
)
from app.services import push_service

CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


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
) -> ChallengeRead:
    count_res = await session.execute(
        select(func.count(ChallengeMembership.id)).where(
            ChallengeMembership.challenge_id == challenge.id
        )
    )
    joined_count = int(count_res.scalar() or 0)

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
    )


async def list_challenges(session: AsyncSession, user: User) -> list[ChallengeRead]:
    stmt = (
        select(Challenge)
        .where(
            (Challenge.is_private == False)  # noqa: E712
            | (Challenge.creator_id == user.id)
        )
        .order_by(desc(Challenge.created_at))
    )
    res = await session.execute(stmt)
    items = res.scalars().all()
    return [await _to_challenge_read(session, item, user) for item in items]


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
        session.add(ChallengeMembership(challenge_id=challenge.id, user_id=user.id))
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

    session.add(ChallengeMembership(challenge_id=challenge.id, user_id=user.id))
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

    existing = await session.execute(
        select(ChallengeMembership).where(
            ChallengeMembership.challenge_id == challenge.id,
            ChallengeMembership.user_id == user.id,
        )
    )
    if existing.scalar_one_or_none() is None:
        session.add(ChallengeMembership(challenge_id=challenge.id, user_id=user.id))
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


async def get_challenge_board(
    session: AsyncSession,
    user: User,
    identifier: str,
) -> ChallengeBoardRead:
    challenge = await _find_challenge(session, identifier)
    if challenge is None:
        raise HTTPException(status_code=404, detail="Défi introuvable.")

    stmt = (
        select(ChallengeMembership, User)
        .join(User, User.id == ChallengeMembership.user_id)
        .where(ChallengeMembership.challenge_id == challenge.id)
        .order_by(
            desc(ChallengeMembership.points),
            desc(ChallengeMembership.sessions_done),
            asc(ChallengeMembership.joined_at),
        )
    )
    res = await session.execute(stmt)
    rows = res.all()

    members = [
        BoardMemberRead(
            user_id=member_user.id,
            display_name=member_user.display_name or member_user.email.split("@")[0],
            points=membership.points,
            sessions_done=membership.sessions_done,
            rank=index + 1,
            is_current_user=member_user.id == user.id,
        )
        for index, (membership, member_user) in enumerate(rows)
    ]

    return ChallengeBoardRead(
        challenge_id=challenge.id,
        is_private=challenge.is_private,
        division_label="Ligue Unique" if challenge.is_private else "Obsidienne",
        members=members,
    )
