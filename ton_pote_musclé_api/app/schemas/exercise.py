from pydantic import BaseModel
from typing import Optional, List
from uuid import UUID


# ──────────────────────────────────────────────
# Schemas pour les Exercices
# ──────────────────────────────────────────────

class ExerciseRead(BaseModel):
    """Schema de lecture d'un exercice (retourné par l'API)."""
    id: UUID
    title: str
    description: Optional[str] = None
    gif_url: Optional[str] = None
    video_url: Optional[str] = None
    body_parts: List[str] = []
    target_muscles: List[str] = []
    secondary_muscles: List[str] = []
    equipments: List[str] = []
    instructions: List[str] = []
    is_premium: bool = False

    model_config = {"from_attributes": True}


class ExerciseCreate(BaseModel):
    """Schema pour créer un exercice manuellement."""
    title: str
    description: Optional[str] = None
    gif_url: Optional[str] = None
    video_url: Optional[str] = None
    body_parts: List[str] = []
    target_muscles: List[str] = []
    secondary_muscles: List[str] = []
    equipments: List[str] = []
    instructions: List[str] = []
    is_premium: bool = False


class ExerciseUpdate(BaseModel):
    """Schema pour mettre à jour un exercice (tous les champs optionnels)."""
    title: Optional[str] = None
    description: Optional[str] = None
    gif_url: Optional[str] = None
    video_url: Optional[str] = None
    body_parts: Optional[List[str]] = None
    target_muscles: Optional[List[str]] = None
    secondary_muscles: Optional[List[str]] = None
    equipments: Optional[List[str]] = None
    instructions: Optional[List[str]] = None
    is_premium: Optional[bool] = None


class ExerciseListResponse(BaseModel):
    """Réponse paginée pour la liste d'exercices."""
    total: int
    page: int
    page_size: int
    exercises: List[ExerciseRead]


# ──────────────────────────────────────────────
# Schemas pour les listes de référence
# ──────────────────────────────────────────────

class CategoryItem(BaseModel):
    name: str
    exercise_count: int


class CategoryListResponse(BaseModel):
    categories: List[CategoryItem]