"""
Service pour gérer les exercices : chargement du dataset Kaggle,
CRUD, filtrage par catégorie.
"""

import json
from pathlib import Path
from typing import Optional, List, Dict
from uuid import UUID, uuid4

from sqlmodel import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import or_

from app.models.exercise import Exercise
from app.schemas.exercise import ExerciseCreate, ExerciseUpdate


# ──────────────────────────────────────────────
# Chemin vers le dataset local
# ──────────────────────────────────────────────
DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data"
DATASET_FILE = DATA_DIR / "exercises.json"


def _load_dataset() -> List[dict]:
    """Charge le dataset JSON depuis le fichier local."""
    if not DATASET_FILE.exists():
        raise FileNotFoundError(
            f"Dataset introuvable : {DATASET_FILE}\n"
            "Exécutez : python scripts/download_dataset.py"
        )
    with open(DATASET_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def _map_kaggle_to_exercise(item: dict) -> dict:
    """
    Mappe un exercice du dataset Kaggle vers le format de notre modèle Exercise.
    Le dataset Kaggle a cette structure :
    {
        "exerciseId": "01qpYSe",
        "name": "upward facing dog",
        "gifUrl": "https://static.exercisedb.dev/media/01qpYSe.gif",
        "bodyParts": ["back"],
        "equipments": ["body weight"],
        "targetMuscles": ["spine"],
        "secondaryMuscles": ["shoulders", "chest"],
        "instructions": ["Step:1 ...", "Step:2 ..."]
    }
    """
    return {
        "id": uuid4(),
        "title": item.get("name", "Exercice sans nom"),
        "description": None,
        "gif_url": item.get("gifUrl"),
        "video_url": None,
        "body_parts": item.get("bodyParts", []),
        "target_muscles": item.get("targetMuscles", []),
        "secondary_muscles": item.get("secondaryMuscles", []),
        "equipments": item.get("equipments", []),
        "instructions": item.get("instructions", []),
        "is_premium": False,
    }


# ──────────────────────────────────────────────
# Opérations CRUD sur les exercices (DB)
# ──────────────────────────────────────────────

async def get_exercises(
    session: AsyncSession,
    page: int = 1,
    page_size: int = 20,
    body_part: Optional[str] = None,
    target_muscle: Optional[str] = None,
    equipment: Optional[str] = None,
    search: Optional[str] = None,
    is_premium: Optional[bool] = None,
) -> dict:
    """
    Récupère les exercices avec filtres et pagination.

    Retourne: {"total": int, "page": int, "page_size": int, "exercises": List[Exercise]}
    """
    query = select(Exercise)
    count_query = select(func.count(Exercise.id))

    # Filtres
    if body_part:
        query = query.where(Exercise.body_parts.contains([body_part]))
        count_query = count_query.where(Exercise.body_parts.contains([body_part]))

    if target_muscle:
        query = query.where(Exercise.target_muscles.contains([target_muscle]))
        count_query = count_query.where(Exercise.target_muscles.contains([target_muscle]))

    if equipment:
        query = query.where(Exercise.equipments.contains([equipment]))
        count_query = count_query.where(Exercise.equipments.contains([equipment]))

    if search:
        search_filter = or_(
            Exercise.title.ilike(f"%{search}%"),
            Exercise.description.ilike(f"%{search}%"),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    if is_premium is not None:
        query = query.where(Exercise.is_premium == is_premium)
        count_query = count_query.where(Exercise.is_premium == is_premium)

    # Compter le total
    total_result = await session.execute(count_query)
    total = total_result.scalar() or 0

    # Pagination
    offset = (page - 1) * page_size
    query = query.offset(offset).limit(page_size)

    result = await session.execute(query)
    exercises = result.scalars().all()

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "exercises": exercises,
    }


async def get_exercise_by_id(session: AsyncSession, exercise_id: UUID) -> Optional[Exercise]:
    """Récupère un exercice par son ID."""
    result = await session.execute(select(Exercise).where(Exercise.id == exercise_id))
    return result.scalar_one_or_none()


async def create_exercise(session: AsyncSession, data: ExerciseCreate) -> Exercise:
    """Crée un nouvel exercice."""
    exercise = Exercise(**data.model_dump())
    session.add(exercise)
    await session.flush()
    await session.refresh(exercise)
    return exercise


async def update_exercise(
    session: AsyncSession, exercise_id: UUID, data: ExerciseUpdate
) -> Optional[Exercise]:
    """Met à jour un exercice existant."""
    exercise = await get_exercise_by_id(session, exercise_id)
    if not exercise:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(exercise, key, value)

    session.add(exercise)
    await session.flush()
    await session.refresh(exercise)
    return exercise


async def delete_exercise(session: AsyncSession, exercise_id: UUID) -> bool:
    """Supprime un exercice."""
    exercise = await get_exercise_by_id(session, exercise_id)
    if not exercise:
        return False
    await session.delete(exercise)
    await session.flush()
    return True


# ──────────────────────────────────────────────
# Listes de catégories
# ──────────────────────────────────────────────

async def get_body_parts(session: AsyncSession) -> List[dict]:
    """Récupère toutes les body parts avec le nombre d'exercices."""
    raw = _load_dataset()
    counts: Dict[str, int] = {}
    for item in raw:
        for bp in item.get("bodyParts", []):
            counts[bp] = counts.get(bp, 0) + 1
    return [{"name": k, "exercise_count": v} for k, v in sorted(counts.items())]


async def get_target_muscles(session: AsyncSession) -> List[dict]:
    """Récupère tous les muscles cibles avec le nombre d'exercices."""
    raw = _load_dataset()
    counts: Dict[str, int] = {}
    for item in raw:
        for tm in item.get("targetMuscles", []):
            counts[tm] = counts.get(tm, 0) + 1
    return [{"name": k, "exercise_count": v} for k, v in sorted(counts.items())]


async def get_equipments(session: AsyncSession) -> List[dict]:
    """Récupère tous les équipements avec le nombre d'exercices."""
    raw = _load_dataset()
    counts: Dict[str, int] = {}
    for item in raw:
        for eq in item.get("equipments", []):
            counts[eq] = counts.get(eq, 0) + 1
    return [{"name": k, "exercise_count": v} for k, v in sorted(counts.items())]


# ──────────────────────────────────────────────
# Import du dataset Kaggle dans la DB
# ──────────────────────────────────────────────

async def import_dataset_to_db(session: AsyncSession) -> int:
    """
    Importe le dataset Kaggle complet dans la base de données.
    Évite les doublons en vérifiant le title.

    Retourne le nombre d'exercices importés.
    """
    raw_data = _load_dataset()
    imported = 0

    for item in raw_data:
        # Vérifier si l'exercice existe déjà
        existing = await session.execute(
            select(Exercise).where(Exercise.title == item.get("name"))
        )
        if existing.scalar_one_or_none():
            continue

        exercise_data = _map_kaggle_to_exercise(item)
        exercise = Exercise(**exercise_data)
        session.add(exercise)
        imported += 1

    await session.flush()
    return imported