# Roadmap API & Interconnexion Mobile — Ton Pote Musclé

> **Principe directeur :** zéro suringénierie. On livre étape par étape, uniquement ce que l'app mobile consomme réellement.
>
> - **API** : `ton_pote_musclé_api` (FastAPI)
> - **Client mobile** : `ton-pote-muscle-mobile` (Expo / React Native)
> - **Web admin** : `tonpotemuscle-web` (indépendant, ne consomme pas cette API)

---

## Étape 0 — Socle technique & propreté API
- [x] Vérifier et nettoyer la structure `ton_pote_musclé_api` (standardiser `app/routers`, `app/schemas`, `app/services`, renommer `exercices.services.py` en `exercise_service.py`, supprimer `app/api/v1` inutilisé).
- [x] Configurer CORS, variables d'environnement (`.env.example`), connexion BDD (`app/db/session.py`) et assainissement de `DATABASE_URL`. *(Note : installer `asyncpg` dans le `venv` Python au moment de lancer l'API + configurer Alembic quand on créera les premières tables d'auth.)*
- [x] Ajouter un endpoint de santé `GET /health`.
- [x] Créer le client HTTP mobile (`ton-pote-muscle-mobile/src/lib/api.ts`) avec `EXPO_PUBLIC_API_URL`, injection du JWT et gestion propre des erreurs `401`.

---

## Étape 1 — Authentification & Profil utilisateur
### Backend (FastAPI)
- [x] `POST /auth/register` — création de compte (email, mot de passe hashé, prénom/pseudo) + retour JWT.
- [x] `POST /auth/login` — connexion email/mot de passe + retour JWT (`access_token`).
- [x] `POST /auth/google` — vérification du `id_token` Google OAuth (avec fallback email en `development`) et connexion/création de compte.
- [x] `GET /me` — profil complet de l'utilisateur connecté.
- [x] `PATCH /me` — mise à jour du profil (`display_name`, préférences `weight_unit`, `reminders_enabled`, objectif onboarding `(goal)`).
- [x] `POST /auth/forgot-password` — demande de réinitialisation de mot de passe.

### Mobile (`ton-pote-muscle-mobile`)
- [x] Brancher `LoginScreen` et `RegisterScreen` sur `/auth/login`, `/auth/register` et `/auth/forgot-password`.
- [x] Stocker le JWT et sa durée d'expiration dans `expo-secure-store` (`session.ts`).
- [x] Synchroniser `AccountScreen` avec `GET /me` et `PATCH /me` (le tunnel `(goal)` reste à synchroniser lors de sa finalisation).

---

## Étape 2 — Catalogue : Exercices, Séances & Programmes
### Backend (FastAPI)
- [x] `GET /api/v1/exercises` & `GET /api/v1/exercises/{id}` — liste/détail des exercices (déjà en place et nettoyé).
- [x] `GET /workouts` & `GET /workouts/{id}` — séances ciblées (par zone `body_part`, difficulté `difficulty`, recherche).
- [x] `GET /programs` & `GET /programs/{identifier}` — programmes (`14`, `21`, `28` jours) et leur planning `ProgramSlot`.
- [x] `GET /search?q=...` — recherche unifiée sur programmes, séances et exercices.
- [ ] Stockage distant des vidéos d'exercices (S3 / Cloudflare R2) pour sortir les `.mp4` du bundle mobile.

### Mobile
- [x] Créer `catalogApi.ts` (`fetchExercises`, `fetchWorkouts`, `fetchWorkoutDetail`, `fetchPrograms`, `fetchProgramDetail`, `searchCatalog`).
- [x] Brancher `SearchScreen` sur `GET /search` (avec fallback local transparent si hors ligne).
- [x] Brancher `ProgramSection` et `ChallengesSection` sur `GET /programs` et `GET /challenges` (avec fallback local hors ligne).
- [ ] Remplacer complètement les tableaux statiques (`programs.ts`, `workouts.ts`, `exercises.ts`, `targetedWorkouts.ts`) une fois les médias sur R2.

---

## Étape 3 — Inscription aux programmes, Player & Historique
### Backend (FastAPI)
- [x] `POST /programs/{id}/join` — démarrer un programme en solo.
- [x] `GET /me/programs` — progression des programmes en cours (`HomeEnCours`).
- [x] `POST /workouts/complete` — enregistrer une séance terminée (durée réelle, calories, séries/reps, ressenti).
- [x] `GET /me/history` — historique paginé des séances (`HistoryScreen` et `HomeCalendar`).
- [x] `GET /me/report` — statistiques agrégées pour `ReportScreen` (séances, minutes, calories, série de jours).

### Mobile
- [x] Créer `trainingApi.ts` et brancher `joinProgram`, `recordWorkoutHistory` et la synchronisation automatique à la connexion / `/me`.
- [x] Alimenter `HomeEnCours`, `HomeCalendar`, `HistoryScreen` et `ReportScreen` via la synchronisation des stores.
- [ ] Nettoyer les mini-stores locaux dupliqués (`programEnrollment.ts`, `workoutHistory.ts`) une fois l'API en prod.

---

## Étape 4 — Défis publics & Salons privés entre amis
### Backend (FastAPI)
- [x] `GET /challenges` & `POST /challenges/{id}/join` & `DELETE /challenges/{id}/leave` — saisons publiques.
- [x] `POST /private-challenges` — créer un salon privé basé sur un programme (durée = `program.days`, date de départ, génération code unique `TPM-XXXX`).
- [x] `POST /private-challenges/join` — rejoindre un salon privé via son code.
- [x] `DELETE /private-challenges/{id}` — suppression autorisée uniquement par le créateur.
- [x] `GET /challenges/{id}/board` — classement et ligues calculés côté serveur.

### Mobile
- [x] Créer `challengesApi.ts` et brancher `privateChallenges.ts`, `challengeEnrollment.ts` et `ChallengeRankingScreen` (`GET /challenges/{id}/board`) sur l'API.
- [ ] Supprimer la simulation locale de membres et de ligues (`challengeMembers.ts`, logique de simulation de `leagues.ts`) une fois l'API en prod.

---

## Étape 5 — Notifications Push (Serveur ↔ Mobile)
### Backend (FastAPI)
- [x] `POST /me/push-token` — enregistrer le `ExpoPushToken` de l'appareil.
- [x] Service d'envoi push via Expo Push API (`app/services/push_service.py`).
- [x] Déclencheurs push :
  - Un ami rejoint ton salon privé (`notify_salon_joined`).
  - Un ami termine une séance dans un salon/défi partagé (`notify_challenge_workout_completed`).

### Mobile
- [x] Récupérer et envoyer le `ExpoPushToken` à `/me/push-token` après connexion / `fetchMe` (sur appareil physique / dev build).
- [x] Garder les rappels matinaux locaux (`localNotifications.ts`) synchronisés avec le réglage `Rappels de séance`.

---

## Étape 6 — Vision long terme : IA & Computer Vision
- [ ] Analyse de posture / comptage automatique de répétitions via caméra (MediaPipe / modèle dédié côté Python).
- [ ] Génération de programmes personnalisés (et création de défis privés sur programme personnalisé).
- [ ] Recommandations adaptatives selon l'historique et le ressenti post-séance.
