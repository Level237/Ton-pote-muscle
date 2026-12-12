from uuid import UUID

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user
from app.db.session import get_session
from app.models.user import User
from app.schemas.challenges import (
    ChallengeBoardRead,
    ChallengeJourneyRead,
    ChallengeRead,
    JoinByCodeRequest,
    PrivateChallengeCreateRequest,
)
from app.services import challenge_service

challenges_router = APIRouter(tags=["Défis & Salons privés"])


@challenges_router.get("/challenges", response_model=list[ChallengeRead])
async def list_challenges(
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    return await challenge_service.list_challenges(session, current_user)


@challenges_router.get("/me/challenges", response_model=list[ChallengeRead])
async def list_my_challenges(
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    return await challenge_service.list_my_challenges(session, current_user)


@challenges_router.post("/challenges/{identifier}/join", response_model=ChallengeRead)
async def join_challenge(
    identifier: str,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    return await challenge_service.join_challenge(session, current_user, identifier)


@challenges_router.delete(
    "/challenges/{identifier}/leave",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def leave_challenge(
    identifier: str,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    await challenge_service.leave_challenge(session, current_user, identifier)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@challenges_router.post(
    "/private-challenges",
    response_model=ChallengeRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_private_challenge(
    data: PrivateChallengeCreateRequest,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    return await challenge_service.create_private_challenge(session, current_user, data)


@challenges_router.post("/private-challenges/join", response_model=ChallengeRead)
async def join_private_by_code(
    data: JoinByCodeRequest,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    return await challenge_service.join_private_by_code(session, current_user, data.code)


@challenges_router.delete(
    "/private-challenges/{challenge_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_private_challenge(
    challenge_id: UUID,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    await challenge_service.delete_private_challenge(session, current_user, challenge_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@challenges_router.get("/challenges/{identifier}/board", response_model=ChallengeBoardRead)
async def read_challenge_board(
    identifier: str,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    return await challenge_service.get_challenge_board(session, current_user, identifier)


@challenges_router.get("/challenges/{identifier}/journey", response_model=ChallengeJourneyRead)
async def read_challenge_journey(
    identifier: str,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    return await challenge_service.get_challenge_journey(session, current_user, identifier)
