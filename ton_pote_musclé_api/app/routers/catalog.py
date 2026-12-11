from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.schemas.catalog import (
    ProgramDetailRead,
    ProgramRead,
    SearchResponse,
    WorkoutDetailRead,
    WorkoutRead,
)
from app.services import catalog_service

catalog_router = APIRouter(tags=["Catalogue"])


@catalog_router.get("/workouts", response_model=list[WorkoutRead])
async def list_workouts(
    body_part: Optional[str] = Query(None),
    difficulty: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=100),
    session: AsyncSession = Depends(get_session),
):
    return await catalog_service.list_workouts(
        session=session,
        body_part=body_part,
        difficulty=difficulty,
        search=search,
        limit=limit,
    )


@catalog_router.get("/workouts/{workout_id}", response_model=WorkoutDetailRead)
async def get_workout(
    workout_id: UUID,
    session: AsyncSession = Depends(get_session),
):
    workout = await catalog_service.get_workout_detail(session, workout_id)
    if workout is None:
        raise HTTPException(status_code=404, detail="Séance introuvable.")
    return workout


@catalog_router.get("/programs", response_model=list[ProgramRead])
async def list_programs(
    level: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=100),
    session: AsyncSession = Depends(get_session),
):
    return await catalog_service.list_programs(
        session=session,
        level=level,
        search=search,
        limit=limit,
    )


@catalog_router.get("/programs/{identifier}", response_model=ProgramDetailRead)
async def get_program(
    identifier: str,
    session: AsyncSession = Depends(get_session),
):
    program = await catalog_service.get_program_detail(session, identifier)
    if program is None:
        raise HTTPException(status_code=404, detail="Programme introuvable.")
    return program


@catalog_router.get("/search", response_model=SearchResponse)
async def search_catalog(
    q: str = Query(..., min_length=1),
    limit: int = Query(12, ge=1, le=30),
    session: AsyncSession = Depends(get_session),
):
    return await catalog_service.unified_search(session=session, query=q, limit=limit)
