from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user
from app.db.session import get_session
from app.models.user import User
from app.schemas.training import (
    ProgramRunRead,
    ReportSummaryRead,
    WorkoutCompleteRequest,
    WorkoutLogRead,
)
from app.services import training_service

training_router = APIRouter(tags=["Entraînement & Historique"])


@training_router.post(
    "/programs/{program_id}/join",
    response_model=ProgramRunRead,
    status_code=status.HTTP_200_OK,
)
async def join_program(
    program_id: str,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    return await training_service.join_program(session, current_user, program_id)


@training_router.get("/me/programs", response_model=list[ProgramRunRead])
async def read_my_programs(
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    return await training_service.list_user_programs(session, current_user)


@training_router.post(
    "/workouts/complete",
    response_model=WorkoutLogRead,
    status_code=status.HTTP_201_CREATED,
)
async def complete_workout(
    data: WorkoutCompleteRequest,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    return await training_service.complete_workout(session, current_user, data)


@training_router.get("/me/history", response_model=list[WorkoutLogRead])
async def read_my_history(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    return await training_service.list_user_history(
        session=session,
        user=current_user,
        limit=limit,
        offset=offset,
    )


@training_router.get("/me/report", response_model=ReportSummaryRead)
async def read_my_report(
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    return await training_service.get_user_report(session, current_user)
