# Journal d'avancement API & Interconnexion Mobile

Ce fichier trace chaque étape réalisée entre `ton_pote_musclé_api` (FastAPI) et `ton-pote-muscle-mobile` (Expo), ainsi que les choix techniques retenus.

---

## État global
- **Étape en cours** : Étape 0 terminée → prêt pour l'**Étape 1 (Authentification & Profil `/me`)**
- **Prochaine action recommandée** : Installer les dépendances dans `ton_pote_musclé_api/venv` (`pip install -r requirements.txt`) puis implémenter l'Étape 1 (`/auth/register`, `/auth/login`, `/me`).

---

## Étape 0 — Socle technique & propreté API (Terminée)

### Ce qui a été implémenté
1. **Nettoyage & cohérence des imports FastAPI (`ton_pote_musclé_api`)** :
   - Renommage de `app/routers/exercices.py` → `app/routers/exercises.py` (+ ajout de `app/routers/__init__.py`).
   - Renommage de `app/schemas/exercice.py` → `app/schemas/exercise.py`.
   - Renommage de `app/services/exercices.services.py` → `app/services/exercise_service.py`.
   - Suppression du dossier vide `app/api/v1`.
2. **Configuration & Santé (`app/core/config.py`, `main.py`, `.env.example`)** :
   - Ajout de `ENVIRONMENT` et `CORS_ORIGINS` dans `Settings`.
   - Ajout d'un validateur `sanitize_database_url` dans `Settings` pour nettoyer les guillemets ou préfixes `f"..."` dans `.env`.
   - Ajout de la route `GET /health` testant la connexion PostgreSQL (`SELECT 1`).
   - Remplissage de `ton_pote_musclé_api/.env.example`.
3. **Client HTTP mobile (`ton-pote-muscle-mobile/src/lib/api.ts`)** :
   - Client `fetch` typé (`api.get`, `api.post`, `api.patch`, `api.delete`, `checkApiHealth`).
   - Base URL pilotée par `EXPO_PUBLIC_API_URL` (documentée dans `ton-pote-muscle-mobile/.env.example`).
   - Injection automatique du token Bearer depuis `session.ts` (`expo-secure-store`).
   - Déconnexion automatique (`clearSession()` + redirection `/(auth)`) sur réponse `401`.

### Choix techniques
- **Un seul client `fetch` natif sans Axios** : zéro dépendance supplémentaire, compatible Expo Web/iOS/Android et suffisant pour nos appels JSON + `FormData`.
- **Variables `CORS_ORIGINS` et `ENVIRONMENT` dans `Settings`** : permet de garder `*` en développement local tout en restreignant proprement en production sans toucher au code.
- **Validation défensive sur `DATABASE_URL`** : corrige immédiatement l'erreur SQLAlchemy liée au format `f"postgresql+asyncpg://..."` présent dans `.env`.
- **Point d'attention détecté** : le `venv` de `ton_pote_musclé_api` n'a pas encore `asyncpg` d'installé (`ModuleNotFoundError: No module named 'asyncpg'` lors du test d'import). À installer avant de démarrer Uvicorn.
