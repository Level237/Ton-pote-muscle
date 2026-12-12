# Journal d'avancement API & Interconnexion Mobile

Ce fichier trace chaque étape réalisée entre `ton_pote_musclé_api` (FastAPI) et `ton-pote-muscle-mobile` (Expo), ainsi que les choix techniques retenus.

---

## État global
- **Étape en cours** : Étapes 0 à 5 terminées + **Base PostgreSQL migrée & seedée** + **Accueil (`HomeEnCours`, `ProgramSection`, `ChallengesSection`), Parcours (`ChallengeMapScreen`) et Classement multi-divisions (`ChallengeRankingScreen`) connectés à l'API** !
- **Prochaine action recommandée** : Synchroniser le tunnel d'onboarding `(goal)` vers `PATCH /me` (Point 1).

---

## Progression réelle « En cours » Backend ↔ Mobile (Terminée)
- **Backend (`GET /me/programs`, `GET /me/challenges`, `GET /challenges/{id}/journey`)** :
  - [training.py](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton_pote_musclé_api/app/schemas/training.py) & [training_service.py](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton_pote_musclé_api/app/services/training_service.py) : `ProgramRunRead` retourne désormais `total_sessions` et `progress_percent` calculés depuis `ProgramSlot` (`kind != "rest"`).
  - [challenges.py](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton_pote_musclé_api/app/schemas/challenges.py), [challenge_service.py](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton_pote_musclé_api/app/services/challenge_service.py) & [challenges.py (router)](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton_pote_musclé_api/app/routers/challenges.py) : ajout de `GET /me/challenges` retournant les défis rejoints avec `done_count`, `total_sessions` et `progress_percent` calculés en lot depuis `ProgramSlot` + `WorkoutLog` (sans N+1).
- **Mobile (`HomeEnCours.tsx`)** :
  - [HomeEnCours.tsx](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/workout/components/HomeEnCours.tsx) rafraîchit `GET /me/challenges` et `GET /me/programs` au focus (`useFocusEffect`) pour afficher le pourcentage réel et le compteur `X/Y séances` directement issus du backend, avec fallback local hors ligne.

---

## QR code réel & Deep Link défi privé V1 (Terminée)
- **Génération QR JS pur (0 rebuild natif)** : [QrCodeMatrix.tsx](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/workout/components/QrCodeMatrix.tsx) (via `qrcode`, niveau `H` + logo centré) + [inviteLinks.ts](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/workout/data/inviteLinks.ts) générant `tonpotemuscle://join/TPM-XXXX` pour le QR code et un lien HTTP cliquable (`${API_BASE_URL}/join/TPM-XXXX` ou `EXPO_PUBLIC_INVITE_BASE_URL`) pour WhatsApp/SMS.
- **Page relais cliquable FastAPI** : `GET /join/{code}` dans [challenges.py (router)](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton_pote_musclé_api/app/routers/challenges.py) ouvre automatiquement `tonpotemuscle://join/{code}` ou affiche le bouton **Ouvrir dans l'app**.
- **Deep Link Expo Router & parcours sans compte** : [\[code\].tsx](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/app/join/%5Bcode%5D.tsx) vérifie la session : redirige vers [JoinPrivateChallengeScreen.tsx](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/workout/screens/JoinPrivateChallengeScreen.tsx) si connecté, sinon mémorise le code en attente et envoie vers `/(auth)/register`, puis reprend automatiquement l'adhésion à l'arrivée sur `/(home)`.
- **Expiration automatique des salons privés** : [challenge_service.py](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton_pote_musclé_api/app/services/challenge_service.py) libère `invite_code = NULL` dès que `ends_on < aujourd'hui` (libérant le pool `TPM-XXXX` et renvoyant `410` à l'adhésion), et exclut les salons terminés de `GET /challenges`, `GET /me/challenges` et [HomeEnCours.tsx](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/workout/components/HomeEnCours.tsx).
- **Création restructurée** : [CreatePrivateChallengeScreen.tsx](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/workout/screens/CreatePrivateChallengeScreen.tsx) restructuré en sections propres (`NOM DU SALON`, `CALENDRIER`, `RÉCAPITULATIF`), puis carte d'invitation avec vrai QR code scannable + code réel renvoyé par `POST /private-challenges`, et QR code réaffichable depuis [ChallengeSettingsScreen.tsx](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/workout/screens/ChallengeSettingsScreen.tsx).

---

## Avatars personnages synchronisés API (Terminée)
- **Backend (`ton_pote_musclé_api`)** :
  - [auth_service.py](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton_pote_musclé_api/app/services/auth_service.py) : attribution automatique d'un personnage par défaut (`avatar:🦁:#2B2E12`, etc.) dans `User.avatar_url` à l'inscription (`POST /auth/register`), modifiable via `PATCH /me`.
  - [challenges.py](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton_pote_musclé_api/app/schemas/challenges.py) & [challenge_service.py](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton_pote_musclé_api/app/services/challenge_service.py) : `BoardMemberRead` expose désormais `avatar_url`.
- **Mobile (`ton-pote-muscle-mobile`)** :
  - [avatars.ts](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/account/avatars.ts) & [preferences.ts](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/account/preferences.ts) : catalogue de 10 personnages encodés en `avatar:<emoji>:<bg>` et synchronisés via [authApi.ts](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/auth/authApi.ts).
  - [AccountScreen.tsx](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/account/screens/AccountScreen.tsx) : grille de sélection du personnage dans le modal *Modifier le profil*.
  - [HeaderWorkout.tsx](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/workout/components/HeaderWorkout.tsx) & [useChallengeBoard.ts](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/workout/data/useChallengeBoard.ts) : affichage du vrai personnage de chaque membre dans le header d'accueil, le podium, le classement et la liste des participants.

---

## Ligues réelles hebdomadaires & Promotion 3D (Terminée)
- **Backend (`ton_pote_musclé_api`)** :
  - Migration Alembic `8515d942a553_add_league_tier_and_weekly_evaluation` appliquée : `challenge_memberships.league_tier` (défaut `"bronze"`, `"unique"` pour les salons privés) et `challenges.last_evaluated_week`.
  - [challenge_service.py](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton_pote_musclé_api/app/services/challenge_service.py) : évaluation hebdomadaire paresseuse et idempotente (`_evaluate_completed_weeks`) qui promeut le Top actif (`bronze → argent → or → obsidienne`) **et relègue les inactifs / bas du classement** (`obsidienne → or → argent → bronze`) en fin de semaine, et expose `my_league_tier`, `my_rank`, `my_points`, `my_division_size` dans `GET /challenges/{id}/board`.
  - [training_service.py](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton_pote_musclé_api/app/services/training_service.py) : chaque séance validée crédite `+100 pts` et `+1 sessions_done` sur les défis actifs correspondants.
- **Mobile (`ton-pote-muscle-mobile`)** :
  - Page réelle dédiée [LeagueUpgradeScreen.tsx](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/workout/screens/LeagueUpgradeScreen.tsx) (`/league-upgrade`) + éclats d'explosion [LeagueExplosionShards.tsx](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/workout/components/LeagueExplosionShards.tsx), séparée de la page de simulation [LeaguePromotionScreen.tsx](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/workout/screens/LeaguePromotionScreen.tsx) (qui inclut maintenant aussi le preset **Descente**).
  - [leagueProgress.ts](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/workout/data/leagueProgress.ts) & [ChallengeRankingScreen.tsx](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/workout/screens/ChallengeRankingScreen.tsx) : déclenchement automatique 1 seule fois par changement (Bienvenue Bronze, Montée 3D, ou Descente avec tremblement + explosion de l'ancien badge).

---

## Connexion UI Accueil & Classement (Terminée)
- [ProgramSection.tsx](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/workout/components/ProgramSection.tsx) : charge les programmes depuis `GET /programs` avec fallback local instantané.
- [ChallengesSection.tsx](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/workout/components/ChallengesSection.tsx) : charge les défis et salons privés depuis `GET /challenges` avec fallback local.
- [ChallengeRankingScreen.tsx](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton-pote-muscle-mobile/src/features/workout/screens/ChallengeRankingScreen.tsx) : charge le classement réel depuis `GET /challenges/{id}/board` (et retombe sur le classement local si hors ligne ou vide).

---

## Base de données & Migrations Alembic (Terminée)
- Paquets installés dans `ton_pote_musclé_api/.venv` : `asyncpg`, `python-jose[cryptography]`, `email-validator`, `alembic`.
- Correction de `app/models/exercise.py` (`sa_column=Column(JSON)` sur les listes) pour la compatibilité SQLAlchemy/Alembic.
- Configuration d'Alembic async (`alembic.ini`, `migrations/env.py`, `migrations/script.py.mako`).
- Migration initiale générée et appliquée (`36f370ec87ce_initial_schema`) : création des 10 tables (`users`, `exercises`, `programs`, `program_slots`, `workouts`, `workout_exercises`, `workout_logs`, `program_enrollments`, `challenges`, `challenge_memberships`).
- Seeder idempotent [seed_catalog.py](file:///home/level/dev/web/fullstack/TonPoteMuscléProject/ton_pote_musclé_api/scripts/seed_catalog.py) exécuté avec succès : **35 exercices, 13 séances, 6 programmes, 3 défis publics** insérés avec liens médias configurables via `MEDIA_BASE_URL` (et montage `/static` dans `main.py`).

---

## Étape 5 — Notifications Push Serveur ↔ Mobile (Terminée)

### Ce qui a été implémenté
1. **Token Push & Modèle (`ton_pote_musclé_api/app/models/user.py`, `app/schemas/auth.py`, `app/routers/auth.py`)** :
   - Ajout de `expo_push_token` sur `UserBase`.
   - Endpoint `POST /me/push-token` protégé par JWT.
2. **Service Expo Push (`app/services/push_service.py`)** :
   - Envoi vers `https://exp.host/--/api/v2/push/send` via `urllib` en tâche asynchrone (`asyncio.to_thread`).
   - Déclencheurs automatiques :
     - `notify_salon_joined` quand un ami rejoint un salon privé via `/private-challenges/join`.
     - `notify_challenge_workout_completed` quand un membre termine une séance via `/workouts/complete`.
3. **Mobile (`ton-pote-muscle-mobile/src/features/notifications/localNotifications.ts`, `authApi.ts`)** :
   - Ajout de `registerForExpoPushToken()` (vérifie `Device.isDevice`, permissions, canal Android) et `syncPushTokenWithApi()`.
   - Synchronisation automatique du token après connexion ou `fetchMe()`.

### Choix techniques
- **Appel direct HTTP vers Expo Push API sans SDK tiers** : évite une dépendance supplémentaire dans `requirements.txt` tout en gardant un envoi non bloquant qui n'échoue jamais la requête principale en cas de coupure réseau.

---

## Étape 4 — Défis publics & Salons privés entre amis (Terminée)

### Ce qui a été implémenté
1. **Modèles & Schémas (`ton_pote_musclé_api/app/models/challenge.py`, `app/schemas/challenges.py`)** :
   - Tables `Challenge` (`challenges`) et `ChallengeMembership` (`challenge_memberships`).
   - Support des saisons publiques et des salons privés (`is_private`, `invite_code`, `creator_id`, `period_weeks`).
2. **Services & Endpoints (`app/services/challenge_service.py`, `app/routers/challenges.py`, `main.py`)** :
   - `GET /challenges`, `POST /challenges/{id}/join`, `DELETE /challenges/{id}/leave`.
   - `POST /private-challenges` (Logique 1 : durée calée sur `days` du programme + génération de code unique `TPM-XXXX`).
   - `POST /private-challenges/join`, `DELETE /private-challenges/{id}` (vérification stricte `creator_id == user.id`), et `GET /challenges/{id}/board` (classement calculé en base, `Ligue Unique` pour les salons privés).
3. **Client Mobile (`ton-pote-muscle-mobile/src/features/workout/challengesApi.ts`, `privateChallenges.ts`, `challengeEnrollment.ts`)** :
   - Ajout de `challengesApi.ts` et synchronisation arrière-plan des inscriptions, créations et suppressions de salons privés.

### Choix techniques
- **Classement calculé par requête SQL (`ORDER BY points DESC, sessions_done DESC`)** : supprime la complexité du moteur de simulation local `leagues.ts` dès que les utilisateurs passent en mode connecté.
- **Vérification créateur côté serveur (`403 Forbidden`)** : empêche tout autre participant de supprimer un salon privé.

---

## Étape 3 — Inscription aux programmes, Player & Historique (Terminée)

### Ce qui a été implémenté
1. **Modèles & Schémas (`ton_pote_musclé_api/app/models/enrollment.py`, `workoutlog.py`, `app/schemas/training.py`)** :
   - Ajout de la table `ProgramEnrollment` (`program_enrollments`) pour suivre les programmes démarrés et le nombre de séances validées.
   - Adaptation de `WorkoutLog` (`workout_id` optionnel + `workout_slug`, `workout_title`, `program_slug`, `day_number`, `exercises_count`) pour accepter aussi bien les slugs du catalogue local que les UUID de la BDD.
2. **Endpoints (`app/services/training_service.py`, `app/routers/training.py`, `main.py`)** :
   - `POST /programs/{program_id}/join` et `GET /me/programs`.
   - `POST /workouts/complete` (enregistre le log et incrémente automatiquement `completed_sessions` sur le programme lié).
   - `GET /me/history` (paginé) et `GET /me/report` (total séances, minutes, kcal et série de jours consécutifs).
3. **Client Mobile (`ton-pote-muscle-mobile/src/features/workout/trainingApi.ts`, `programEnrollment.ts`, `workoutHistory.ts`, `authApi.ts`)** :
   - Enregistrement asynchrone des inscriptions et séances terminées vers FastAPI.
   - Synchronisation automatique (`syncProgramRunsFromApi`, `syncWorkoutHistoryFromApi`) à la connexion et lors de `fetchMe()`.

### Choix techniques
- **`program_id` en `str` et `workout_slug` en fallback sur `WorkoutLog`** : évite tout blocage de clé étrangère tant que tous les programmes/séances locaux n'ont pas été importés en UUID côté BDD.
- **Sync optimiste locale + push arrière-plan** : l'utilisateur ne subit aucune latence à la fin d'une séance, tout en synchronisant ses données dès que le serveur est joignable.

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
