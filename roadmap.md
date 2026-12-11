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
- [ ] `POST /auth/register` — création de compte (email, mot de passe hashé, prénom/pseudo) + retour JWT.
- [ ] `POST /auth/login` — connexion email/mot de passe + retour JWT (`access_token`, `refresh_token` si besoin).
- [ ] `POST /auth/google` — vérification du token Google OAuth et connexion/création de compte.
- [ ] `GET /me` — profil complet de l'utilisateur connecté.
- [ ] `PATCH /me` — mise à jour du profil (`display_name`, préférences `weight_unit`, `reminders`, objectif onboarding `(goal)`).
- [ ] `POST /auth/forgot-password` — demande de réinitialisation de mot de passe.

### Mobile (`ton-pote-muscle-mobile`)
- [ ] Brancher `LoginScreen` et `RegisterScreen` sur `/auth/login`, `/auth/register` et `/auth/google`.
- [ ] Stocker uniquement le JWT dans `expo-secure-store` (`session.ts`).
- [ ] Synchroniser `AccountScreen` et le tunnel `(goal)` avec `GET /me` et `PATCH /me`.

---

## Étape 2 — Catalogue : Exercices, Séances & Programmes
### Backend (FastAPI)
- [ ] `GET /exercises` & `GET /exercises/{slug}` — liste/détail des exercices (groupe musculaire, matériel, consignes audio, URL vidéo).
- [ ] `GET /workouts` & `GET /workouts/{id}` — séances ciblées (par zone : abdos, bras, poitrine, jambes, fessiers, épaules, dos + niveau débutant/intermédiaire/avancé).
- [ ] `GET /programs` & `GET /programs/{id}` — programmes (`14`, `21`, `28` jours) et leur planning de séances.
- [ ] `GET /search?q=...` — recherche unifiée sur programmes, défis et exercices.
- [ ] Stockage distant des vidéos d'exercices (S3 / Cloudflare R2) pour sortir les `.mp4` du bundle mobile.

### Mobile
- [ ] Remplacer progressivement les tableaux statiques (`programs.ts`, `workouts.ts`, `exercises.ts`, `targetedWorkouts.ts`) par les données API avec cache local léger.
- [ ] Brancher `SearchScreen` sur `GET /search`.

---

## Étape 3 — Inscription aux programmes, Player & Historique
### Backend (FastAPI)
- [ ] `POST /programs/{id}/join` — démarrer un programme en solo.
- [ ] `GET /me/programs` — progression des programmes en cours (`HomeEnCours`).
- [ ] `POST /workouts/complete` — enregistrer une séance terminée (durée réelle, calories, séries/reps, ressenti, points).
- [ ] `GET /me/history` — historique paginé des séances (`HistoryScreen` et `HomeCalendar`).
- [ ] `GET /me/report` — statistiques agrégées pour `ReportScreen` (séances, minutes, calories, série de jours).

### Mobile
- [ ] Brancher `ExercisePlayerScreen` / `SessionCompleteScreen` sur `POST /workouts/complete`.
- [ ] Alimenter `HomeEnCours`, `HomeCalendar`, `HistoryScreen` et `ReportScreen` depuis l'API.
- [ ] Nettoyer les mini-stores locaux dupliqués (`programEnrollment.ts`, `workoutHistory.ts`).

---

## Étape 4 — Défis publics & Salons privés entre amis
### Backend (FastAPI)
- [ ] `GET /challenges` & `POST /challenges/{id}/join` & `DELETE /challenges/{id}/leave` — saisons publiques.
- [ ] `POST /private-challenges` — créer un salon privé basé sur un programme (durée = `program.days`, date de départ, génération code unique `TPM-XXXX`).
- [ ] `POST /private-challenges/join` — rejoindre un salon privé via son code.
- [ ] `DELETE /private-challenges/{id}` — suppression autorisée uniquement par le créateur.
- [ ] `GET /challenges/{id}/board` — classement et ligues calculés côté serveur (remplace le moteur local `leagues.ts`).

### Mobile
- [ ] Brancher `CreatePrivateChallengeScreen`, `JoinPrivateChallengeScreen`, `ChallengeSettingsScreen` et `ChallengeRankingScreen` sur l'API.
- [ ] Supprimer la simulation locale de membres et de ligues (`challengeMembers.ts`, logique de simulation de `leagues.ts`).

---

## Étape 5 — Notifications Push (Serveur ↔ Mobile)
### Backend (FastAPI)
- [ ] `POST /me/push-token` — enregistrer le `ExpoPushToken` de l'appareil.
- [ ] Service d'envoi push via Expo Push API (`exponent-server-sdk`).
- [ ] Déclencheurs push :
  - Un ami rejoint ton salon privé.
  - Un ami termine une séance dans un salon partagé.
  - Rappel d'inactivité ou fin de semaine de saison.

### Mobile
- [ ] Envoyer le `ExpoPushToken` à `/me/push-token` après connexion (sur appareil physique / dev build).
- [ ] Garder les rappels matinaux locaux (`localNotifications.ts`) synchronisés avec le réglage `Rappels de séance`.

---

## Étape 6 — Vision long terme : IA & Computer Vision
- [ ] Analyse de posture / comptage automatique de répétitions via caméra (MediaPipe / modèle dédié côté Python).
- [ ] Génération de programmes personnalisés (et création de défis privés sur programme personnalisé).
- [ ] Recommandations adaptatives selon l'historique et le ressenti post-séance.
