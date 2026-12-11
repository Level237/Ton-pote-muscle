"""
Script pour télécharger le dataset Kaggle des exercices.

Utilisation :
    1. pip install kagglehub
    2. python scripts/download_dataset.py

Le dataset sera sauvegardé dans data/exercises.json
"""

import json
import shutil
from pathlib import Path

try:
    import kagglehub
except ImportError:
    print("Erreur : kagglehub n'est pas installé.")
    print("Exécutez : pip install kagglehub")
    exit(1)


def download_dataset():
    """Télécharge le dataset et le convertit au format JSON."""
    project_root = Path(__file__).resolve().parent.parent
    data_dir = project_root / "data"
    output_file = data_dir / "exercises.json"

    print("Téléchargement du dataset Kaggle...")
    print("Dataset : exercisedb/fitness-exercises-dataset")

    # Télécharger le dataset
    dataset_path = kagglehub.dataset_download("exercisedb/fitness-exercises-dataset")
    dataset_path = Path(dataset_path)

    print(f"Dataset téléchargé dans : {dataset_path}")

    # Chercher le fichier JSON dans le dataset
    json_files = list(dataset_path.glob("*.json"))

    if not json_files:
        print("Erreur : Aucun fichier JSON trouvé dans le dataset.")
        print(f"Fichiers disponibles : {list(dataset_path.iterdir())}")
        return

    # Prendre le premier fichier JSON trouvé
    source_file = json_files[0]
    print(f"Fichier source : {source_file}")

    # Créer le dossier data s'il n'existe pas
    data_dir.mkdir(parents=True, exist_ok=True)

    # Charger et valider le JSON
    with open(source_file, "r", encoding="utf-8") as f:
        data = json.load(f)

    if isinstance(data, list):
        print(f"Le dataset contient {len(data)} exercices")
    else:
        print(f"Format inattendu : {type(data)}")

    # Sauvegarder dans data/exercises.json
    with open(output_file, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

    print(f"\nDataset sauvegardé dans : {output_file}")
    print(f"Taille du fichier : {output_file.stat().st_size / 1024 / 1024:.1f} MB")

    # Afficher un échantillon
    if isinstance(data, list) and len(data) > 0:
        sample = data[0]
        print(f"\nExemple d'exercice :")
        print(json.dumps(sample, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    download_dataset()