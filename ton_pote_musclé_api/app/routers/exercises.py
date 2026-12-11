"""
Router pour les exercices : CRUD, filtrage, catégories, import.
"""

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.schemas.exercise import (
    ExerciseRead,
    ExerciseCreate,
    ExerciseUpdate,
    ExerciseListResponse,
    CategoryListResponse,
    CategoryItem,
)
from app.services import exercise_service

router = APIRouter(prefix="/api/v1/exercises", tags=["Exercices"])


# ──────────────────────────────────────────────
# Endpoints de liste (catégories)
# ──────────────────────────────────────────────

@router.get("/body-parts", response_model=CategoryListResponse)
async def list_body_parts(session: AsyncSession = Depends(get_session)):
    """Récupère toutes les body parts disponibles avec le nombre d'exercices."""
    categories = await exercise_service.get_body_parts(session)
    return CategoryListResponse(categories=[CategoryItem(**c) for c in categories])


@router.get("/target-muscles", response_model=CategoryListResponse)
async def list_target_muscles(session: AsyncSession = Depends(get_session)):
    """Récupère tous les muscles cibles disponibles avec le nombre d'exercices."""
    categories = await exercise_service.get_target_muscles(session)
    return CategoryListResponse(categories=[CategoryItem(**c) for c in categories])


@router.get("/equipments", response_model=CategoryListResponse)
async def list_equipments(session: AsyncSession = Depends(get_session)):
    """Récupère tous les équipements disponibles avec le nombre d'exercices."""
    categories = await exercise_service.get_equipments(session)
    return CategoryListResponse(categories=[CategoryItem(**c) for c in categories])


# ──────────────────────────────────────────────
# CRUD Exercices
# ──────────────────────────────────────────────

@router.get("", response_model=ExerciseListResponse)
async def list_exercises(
    page: int = Query(1, ge=1, description="Numéro de page"),
    page_size: int = Query(20, ge=1, le=100, description="Exercices par page"),
    body_part: Optional[str] = Query(None, description="Filtrer par body part"),
    target_muscle: Optional[str] = Query(None, description="Filtrer par muscle cible"),
    equipment: Optional[str] = Query(None, description="Filtrer par équipement"),
    search: Optional[str] = Query(None, description="Recherche dans le titre"),
    is_premium: Optional[bool] = Query(None, description="Filtrer par statut premium"),
    session: AsyncSession = Depends(get_session),
):
    """
    Liste les exercices avec filtres et pagination.

    - **page** : numéro de page (défaut: 1)
    - **page_size** : nombre d'exercices par page (défaut: 20, max: 100)
    - **body_part** : filtre par partie du corps (ex: "back", "chest")
    - **target_muscle** : filtre par muscle cible (ex: "abs", "biceps")
    - **equipment** : filtre par équipement (ex: "dumbbell", "barbell")
    - **search** : recherche textuelle dans le titre
    """
    result = await exercise_service.get_exercises(
        session=session,
        page=page,
        page_size=page_size,
        body_part=body_part,
        target_muscle=target_muscle,
        equipment=equipment,
        search=search,
        is_premium=is_premium,
    )
    return ExerciseListResponse(**result)


@router.get("/{exercise_id}", response_model=ExerciseRead)
async def get_exercise(
    exercise_id: UUID,
    session: AsyncSession = Depends(get_session),
):
    """Récupère un exercice par son ID."""
    exercise = await exercise_service.get_exercise_by_id(session, exercise_id)
    if not exercise:
        raise HTTPException(status_code=404, detail="Exercice non trouvé")
    return exercise


@router.post("", response_model=ExerciseRead, status_code=201)
async def create_exercise(
    data: ExerciseCreate,
    session: AsyncSession = Depends(get_session),
):
    """Crée un nouvel exercice manuellement."""
    exercise = await exercise_service.create_exercise(session, data)
    return exercise


@router.patch("/{exercise_id}", response_model=ExerciseRead)
async def update_exercise(
    exercise_id: UUID,
    data: ExerciseUpdate,
    session: AsyncSession = Depends(get_session),
):
    """Met à jour un exercice existant."""
    exercise = await exercise_service.update_exercise(session, exercise_id, data)
    if not exercise:
        raise HTTPException(status_code=404, detail="Exercice non trouvé")
    return exercise


@router.delete("/{exercise_id}", status_code=204)
async def delete_exercise(
    exercise_id: UUID,
    session: AsyncSession = Depends(get_session),
):
    """Supprime un exercice."""
    deleted = await exercise_service.delete_exercise(session, exercise_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Exercice non trouvé")


# ──────────────────────────────────────────────
# Import du dataset Kaggle
# ──────────────────────────────────────────────

@router.post("/import", tags=["Admin"])
async def import_dataset(session: AsyncSession = Depends(get_session)):
    """
    Importe le dataset Kaggle complet dans la base de données.
    Les doublons (même titre) sont ignorés.
    """
    try:
        count = await exercise_service.import_dataset_to_db(session)
        return {"message": f"{count} exercices importés avec succès"}
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
