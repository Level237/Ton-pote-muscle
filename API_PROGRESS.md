# Journal d'avancement API & Interconnexion Mobile

Ce fichier trace chaque étape réalisée entre `ton_pote_musclé_api` (FastAPI) et `ton-pote-muscle-mobile` (Expo), ainsi que les choix techniques retenus.

---

## État global
- **Étape en cours** : Étape 2 implémentée (socle API catalogue + `catalogApi.ts` + recherche) → prêt pour l'**Étape 3 (Inscription aux programmes, Player & Historique)**
- **Prochaine action recommandée** : Peupler les exercices/séances/programmes en base puis démarrer l'Étape 3 (`POST /programs/{id}/join`, `POST /workouts/complete`, `GET /me/history`, `GET /me/report`).

---

## Étape 2 — Catalogue : Exercices, Séances & Programmes (Implémentée)

### Ce qui a été implémenté
1. **Modèles & Schémas (`ton_pote_musclé_api/app/models/program.py`, `workout.py`, `app/schemas/catalog.py`)** :
   - Ajout des tables `Program` (`programs`) et `ProgramSlot` (`program_slots`) pour modéliser les programmes (`14`, `21`, `28` jours) et leur calendrier jour par jour.
   - Ajout de `slug` et `body_part` sur `Workout` pour filtrer les séances ciblées par zone.
2. **Services & Endpoints (`app/services/catalog_service.py`, `app/routers/catalog.py`, `main.py`)** :
   - `GET /workouts` (filtres `body_part`, `difficulty`, `search`) et `GET /workouts/{id}` (détail avec exercices ordonnés).
   - `GET /programs` (filtres `level`, `search`) et `GET /programs/{identifier}` (par UUID ou `slug`, avec `schedule`).
   - `GET /search?q=...` (recherche unifiée sur `programs`, `workouts` et `exercises`).
3. **Client Mobile (`ton-pote-muscle-mobile/src/features/workout/catalogApi.ts`, `SearchScreen.tsx`)** :
   - Création de `catalogApi.ts` (`fetchExercises`, `fetchWorkouts`, `fetchWorkoutDetail`, `fetchPrograms`, `fetchProgramDetail`, `searchCatalog`).
   - Branchement de `SearchScreen.tsx` sur `GET /search` avec debounce (`250 ms`), `AbortController` et fallback local transparent hors ligne.

### Choix techniques
- **Recherche par `id` ou `slug` sur `/programs/{identifier}`** : permet d'utiliser directement les slugs lisibles du mobile (`reprise`, `full-body`) sans casser la compatibilité UUID.
- **Fallback local conservé sur mobile** : tant que la BDD PostgreSQL n'est pas encore peuplée et les `.mp4` pas encore migrés sur S3/R2, le mobile reste 100 % fonctionnel hors ligne.

---

## Étape 1 — Authentification & Profil `/me` (Terminée)

### Ce qui a été implémenté
1. **Sécurité & JWT (`ton_pote_musclé_api/app/core/security.py`)** :
   - Hash/vérification des mots de passe avec `passlib` (`bcrypt`).
   - Génération et validation des JWT (`HS256` via `python-jose`) + dépendance `get_current_user` (`HTTPBearer`).
2. **Modèle & Schémas (`app/models/user.py`, `app/schemas/auth.py`)** :
   - Ajout des champs mobile sur `UserBase` : `display_name`, `height_cm`, `weight_unit`, `reminders_enabled`, `auth_provider`.
   - Schémas Pydantic : `RegisterRequest`, `LoginRequest`, `GoogleAuthRequest`, `ForgotPasswordRequest`, `UserRead`, `UserUpdate`, `TokenResponse`.
3. **Endpoints (`app/services/auth_service.py`, `app/routers/auth.py`, `main.py`)** :
   - `POST /auth/register`, `POST /auth/login`, `POST /auth/google`, `POST /auth/forgot-password`.
   - `GET /me`, `PATCH /me` protégés par JWT.
4. **Client Mobile (`ton-pote-muscle-mobile`)** :
   - `src/features/auth/authApi.ts` (`loginWithEmail`, `registerWithEmail`, `forgotPassword`, `fetchMe`, `updateMe`).
   - `session.ts` adapté pour stocker le vrai JWT et son `expiresInMinutes`.
   - `LoginScreen.tsx` (suppression du compte démo codé en dur), `RegisterScreen.tsx` et `AccountScreen.tsx` connectés à l'API.

### Choix techniques
- **JWT stateless HS256 unique (sans refresh token complexe pour l'instant)** : suffisant avec une durée configurable (`ACCESS_TOKEN_EXPIRE_MINUTES = 11520`, soit 8 jours) et une déconnexion propre sur `401`.
- **Vérification Google `id_token` via `tokeninfo` avec `urllib` standard** : évite d'ajouter une dépendance lourde côté Python, tout en autorisant un fallback `email` uniquement quand `ENVIRONMENT == "development"`.
- **Sync non bloquante sur `AccountScreen`** : `PATCH /me` est envoyé en tâche de fond après mise à jour locale, pour que les switches restent instantanés même hors ligne.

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
