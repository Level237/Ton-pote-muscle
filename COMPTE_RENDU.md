# Compte rendu — Ton Pote Musclé

Date : 4 décembre 2026  
Objectif de ce fichier : permettre à un autre modèle / développeur de savoir **où se trouve le projet**, **ce qui est déjà livré**, et **ce qui reste**. Ne pas relire l’historique de chat : ce document + le code.

Le dépôt est un monorepo. Trois apps :

| Dossier | Stack | Rôle |
|---------|--------|------|
| `tonpotemuscle-web` | Laravel 13, Blade, Vite, Tailwind 4 | Coach / club / membres (outil réel, métier dans cette app) |
| `ton-pote-muscle-mobile` | Expo ~58, Expo Router, RN 0.88, TypeScript | App athlète (UI prototype, **données locales**, pas d’API) |
| `ton_pote_musclé_api` | FastAPI (ébauche) | Prévue pour le mobile. Quasi vide. **Non branchée.** |

Références produit (périmètre figé) :

- Mobile + API : `ton-pote-muscle-mobile/docs/Product.md`
- Web : `tonpotemuscle-web/docs/Product.md`

Le mobile et le web partagent le **même catalogue d’idées** (exercice, séance, programme, live) mais **deux façons d’y entrer**. Le mobile n’est pas le back-office. Le coach n’y gère pas les saisons.

---

## 1. Contraintes de design (à respecter)

Répétées partout sur le mobile. Ne pas les casser.

- Fond mat `#0D0D0E` / `#000000`. Accent **lime** `COLORS.primary` = `#e6f419`. Réservé au CTA / état actif.
- Pas de bordures néon, pas de spam d’icônes, pas de faux biseaux CSS, pas de `—` dans titres / descriptions, pas de sheets empilés, pas de blur boueux.
- Copy UI **en français**.
- Langage affirmatif. Pas de « X, pas Y » dans l’UI.
- Ne pas inventer de noms produit.
- Ne pas committer sauf demande explicite.
- UI web : vérifier dans le navigateur. UI mobile : `tsc --noEmit` dans `ton-pote-muscle-mobile`. L’avertissement TS5101 `baseUrl` est connu, **ne pas le « corriger »**.

---

## 2. Comment lancer

**Web** (`tonpotemuscle-web`)

- Laravel local, souvent `http://127.0.0.1:8000`.
- Admin : `arthur@tonpotemuscle.com` / `arthurtonpotemuscle123` (seeder).
- Login admin : `/admin/login`. Espace membre : `/login`.

**Mobile** (`ton-pote-muscle-mobile`)

- `pnpm start` / `expo start`.
- Login démo (simulation, pas Laravel) : `bramslevel129@gmail.com` / `password123`.
- Jeton local 24 h (`SecureStore` natif, `localStorage` web). Clé `tpm.session`. Flag onboarding `tpm.onboarded`.

**API** : pas de contrat consommé par le mobile. Ignorer pour l’UI actuelle.

---

## 3. Fait — application web (`tonpotemuscle-web`)

Outil coach / club. Métier dans Laravel. Tests Feature nombreux.

### 3.1 Auth et espaces

- Login / logout admin et membre, register membre.
- Middleware `admin` vs `member`.
- Après inscription membre : bilan de départ obligatoire, puis dashboard.

### 3.2 Admin — catalogue

- CRUD **exercices** (titre, description, consignes, zones, matériel, médias GIF/image/vidéo).
- CRUD **séances** (composition d’exercices, séries, reps ou durée, repos). Création JSON pour les drawers.
- CRUD **programmes** (période, calendrier, slots séance / repos). Drawer « nouvelle séance » + drawer « nouvel exercice » sans quitter le formulaire.
- CRUD **bilans** (questionnaires).
- Tableau de bord admin (membres, exercices, programmes, séances récentes, messages).

### 3.3 Admin — inscrits et « Donner »

Page `admin/inscrits/{user}/donner` :

- Mode **Une séance** : filtre catégories, select catalogue, charges kg si haltères/barre/kettlebell, calendrier semaine (plusieurs jours).
- Mode **Une semaine** : programme ouvert, choix de semaine, charges, « cette semaine » / « semaine prochaine ».
- **Ajouter une séance** sur place : même drawer que les programmes (`admin/programs/_workout-dialog`). La séance rejoint le catalogue puis est sélectionnée dans le select. Charges recalculées. Event JS `inline-workout-created`.
- Historique des dons, retirer un jour, annuler un don.
- Fiche membre : hydratation prescrite, repas prescrits, désactiver / réactiver, réponses des bilans, chat.

### 3.4 Admin — classements

- Classement provisoire, clôture / publication, snapshot, export CSV.

### 3.5 Membre

- Dashboard / board d’entraînement (semaine, séances du jour, rattrapage limité, hydratation, repas).
- Détail séance, **player live** (timer, pause, skip, GIF, démo).
- **Comment faire** en live : bouton si description ou consignes existent. Dialog avec texte, étapes, démo. Le chrono se met en pause pendant la lecture, reprend à la fermeture. Pendant le repos, le bouton explique l’exercice suivant.
- Recap / feedback après séance.
- Profil, poids, hydratation, check-in repas, chat coach, programmes donnés, bilans.
- Partage public de rang (token).

### 3.6 Points web (différents du mobile)

Live J = 10, déclarée J = 6, live J±1 = 7, déclarée J±1 = 4, hors fenêtre / abandon = 0, live sans skip = +2. Une séance du calendrier paie une fois.

### 3.7 Web — pas encore / partiel

- **Séance déclarée** : prévue au Product.md (« ensuite »). Le modèle de log a un mode, le flux membre « c’est fait » n’est pas le cœur du live.
- Self-join public d’un programme : gelé / plus tard. Le coach attribue.
- Ligues style mobile : **hors web**. Le web a un classement de programme, pas de ligues Obsidienne/Or/Bronze.
- Pas d’UI des saisons « challenge mobile » dans Laravel (Product.md mobile).

---

## 4. Fait — application mobile (`ton-pote-muscle-mobile`)

Prototype UI + logique locale. **Aucune requête vers Laravel ni FastAPI.** Les catalogues sont des fichiers TS + assets.

Stack : Expo Router, Reanimated, expo-video, expo-image, expo-haptics, expo-secure-store ~58.0.3, expo-audio ~58.0.12.

### 4.1 Boot, onboarding, auth

Fichiers : `src/app/_layout.tsx`, `src/app/index.tsx`, `src/features/auth/session.ts`, `src/features/onboarding/`, `src/features/auth/`.

- Premier lancement : splash custom ~1,5 s, welcome ~4 s, slides onboarding.
- Fin onboarding → `markOnboarded` → `/(auth)` (landing : image cover + Google OU se connecter OU créer un compte).
- Pages **login** et **register** séparées. Bouton Google officiel dark + vrai G (`google-g.png`). **OAuth Google non branché** (visuel + `saveSession({ provider: 'google' })`).
- Login email démo `bramslevel129@gmail.com` / `password123` → dashboard `/(home)`.
- Register et Google depuis landing / register → encore `/(goal)/gender` (tunnel objectif), **pas** le dashboard.
- Session locale 24 h (TTL depuis `issuedAt`, pas minuit). Si session valide au boot → dashboard, skip slides. Si onboarded mais session expirée → auth. AppState : si dashboard et session expirée au resume → `/(auth)`.
- Transition onboarding → auth : animation `'none'`.

Tunnel goal (après register) : genre, poids, taille, objectif, motivation, niveau activité, niveau training, preparing. Fichier mort / typo : `src/app/(goal)/level-ativity.tsx` (doublon de `level-activity.tsx`).

### 4.2 Navigation principale

Tabs home (`src/app/(home)/_layout.tsx`) : **Accueil · Découvrir · Rapport · Paramètres**. Barre flottante grise, pastille lime sur l’onglet actif.

- **Accueil** : implémenté (voir 4.3).
- **Découvrir / Rapport / Paramètres** : **écrans vides** (titre seulement).

Le défi a **ses propres tabs** (pas ceux de l’accueil) : **Accueil · Classements · Participants · Paramètres**. `leave` n’est pas un onglet (`href: null`). La **carte / parcours** n’est **pas** un tab : stack `/(workout)/challenge-map`, ouverte depuis une barre fixe en bas de l’accueil défi.

### 4.3 Accueil athlète (dashboard)

Ordre actuel (`src/app/(home)/index.tsx`) :

1. `HeaderWorkout` (recherche visuelle, pas branchée).
2. `HomeEnCours` — carrousel horizontal des défis et programmes **rejoints** (barre de progression %, badge « En cours »). Tap défi → tabs défi. Tap programme → `challenge-detail?kind=program`.
3. `HomeCalendar` — carte « Calendrier », 7 jours lun–dim, **sans** noms de jours, **sans** « Objectif hebdomadaire », **sans** « Jour de repos », **sans** plage « 23 au… ». Check lime sous les jours avec activité. Jour actuel = anneau blanc 34 px. Si un défi est rejoint, les nœuds viennent du journey ; sinon offsets d’entraînement [0,2,4,5] (lun/mer/ven/sam).
4. `ChallengesSection` — cartes défi (cover photo, GradientScrim vers `#0D0D0E`, titre blanc, description grise, pastille durée). Badge « En cours » si rejoint.
5. `ProgramSection` — même traitement de cartes. Badge « En cours ».
6. `TargetedExerciseSection` — exercices ciblés (zones).
7. `HeroSection`.

**Retiré** : recap de la semaine sur l’accueil, bloc « Aujourd’hui » (`HomeToday.tsx` supprimé). Le fichier `WeeklyRecap.tsx` existe encore, **non utilisé**.

Participation programme : persistée `SecureStore` clé `tpm.programs` (`ProgramRun[]` : `programId`, `completedSessions`). `joinProgram` idempotent. Si déjà rejoint, le modal affiche progression + « Continuer », plus « Participer ».

Participation défi : **en mémoire seulement** (`challengeEnrollment.ts`, `Set`). Perdue au kill de l’app.

### 4.4 Programmes solo

Data : `src/features/workout/data/programs.ts`.

- Solo = **séquence de séances, pas de jours de repos**. `sessionPlan(count, rotation)`.
  - Reprise : 8 séances (reprise-a/b).
  - Corps complet : 12 (full-a/b/c).
  - Bas du corps : 16 (bas-a, bas-b, full-c, bas-a).
- Descriptions sans « quatre séances par semaine ».
- `slot.day` = 1..N de séances, pas un jour calendaire.

**Écran détail** `ProgramDetailScreen.tsx` :

- Cover ~44 % écran, titre + description, GradientScrim. **Pas** de stats « X min / 8 séances / N jours ».
- Parcours **haut → bas**, même technique de route que le défi (sinus, ruban, virages réels). Route sombre, portion marchée lime. Cercles 42, courant 52 lime. Labels « Jour N » + titre séance. Drapeau « Arrivée ». Tout cercle ouvre le détail séance.
- Header sticky au scroll : titre + flèche retour (fond qui apparaît).
- CTA footer toujours `Commencer le jour {n}` (`nextSlot`, si tout est fini retombe au jour 1).
- `joinProgram` au CTA puis `session-detail`.

Fichiers `ChallengeHeroSection.tsx` / `ChallengeStatsCard.tsx` : ancien look overlapping lime. **Plus utilisés** par ProgramDetail. Ne pas les remettre.

### 4.5 Défis / saisons (UI locale)

Data : `challenges.ts`, `challengeJourney.ts`, `challengeMembers.ts`, `leagues.ts`.

- Saison datée, palier, image, description sans tirets cadratins.
- Inscription locale, modal rejoindre (même cover que le détail).
- **Accueil défi** `ChallengeHomeScreen` : cover full, palier, dates, séance du jour, participants, **bandeau ligue / rang / points**. La ligue est le **badge SVG**, plus le texte D1 / « Or ».
- Tabs Classements / Participants / Paramètres / Abandonner.
- **Carte parcours** `ChallengeMapScreen` : **bas → haut** (semaine 1 / Départ en bas, Fin de saison en haut). Fond type sol / parchemin, pas un dark plat Candy Crush. Tous les jours de la semaine, y compris **repos** (ex. dimanche). Training offsets défi : lun/mer/ven/sam (0, 2, 4, 5). Tap repos → flash « Jour de repos ». Nœuds : done, missed, catchup, today, locked. Dates collées au chemin. Pill « revenir à cette semaine » type Candy Crush si on scrolle hors de la semaine en cours. **Pas** de flèche retour dans un tab (la map n’est plus un tab).
- Profil membre `MemberProfileScreen` : identité, **badge de ligue sous le nom**, rang `3e / 12`, points, lives, zone montée/maintien/relégation. Plus de libellé « Ligue Or D2 » en texte.
- Classements : picker de divisions avec **badges** `league-obsidienne.svg`, `league-or.svg`, `league-bronze.svg` (`LeagueEmblem`). Taille médium ~68 px. Ligues sans SVG (Unique, Argent) : fallback icône. Division active vs atténuée.

Ligues (logique locale, **pas** Product.md paliers Base/Relève/Cime) : Obsidienne / Or / Bronze / Argent, montée-descente lundi, inactifs poussés vers le bas. C’est un **prototype visuel**. Le Product.md mobile dit explicitement : pas de ligues cosmétique Duolingo ; palier = autre programme. **Écart produit à trancher.**

### 4.6 Détail séance et player

**Détail** `SessionDetailScreen` :

- Cover expo-image + scrim haut/bas vers `#0D0D0E`. Contexte `{saison ou programme} · Jour N`. Résumé clock · séries · kcal.
- Liste d’exercices : **chaque rangée monte un `ExerciseLoopVideo` en pause**, frame 0.05 s, `surfaceType="textureView"`. Toutes les vidéos visibles, aucune ne joue dans la liste.
- Tap exercice → **sheet détail** (consignes, points clés, **une** vidéo qui joue). Ne lance **pas** le player.
- CTA « Commencer la séance » → `/(workout)/exercise-player` index 0.

**Player** `ExercisePlayerScreen` :

- Phases : `prep` | `work` | `rest`.
- **10 s de préparation au début de chaque exercice** (première série seulement). Mouvement à l’écran, compte 10 → 1, 3 dernières secondes lime + haptics. À zéro : **sifflet** (`src/assets/sounds/whistle.wav` via expo-audio, `mixWithOthers`, silent mode). Bouton « C’est parti » coupe l’attente et siffle.
- Séries suivantes : repos puis work, **sans** refaire 10 s. Nouvel exercice → nouvelle prep.
- Work : timer si `durationSeconds`, sinon reps + bouton Fait/Terminer.
- Rest : +20 s, Passer.
- Pause sheet, consignes, quitter.
- Fin de séance : `completeProgramSession` **une seule fois** (ref guard). Import unique (bug historique « CompleteProgramSession has already been declared »).

`expo-audio` est un module natif : **rebuild natif** si le sifflet ne sort pas après `expo start`.

### 4.7 Assets et data locale

- Animations MP4 par exercice sous `src/assets/images/animations/`.
- Ligues SVG : `src/assets/images/leagues/league-{or,obsidienne,bronze}.svg`. Pas de SVG Argent.
- Programmes / défis / workouts / exercises en TS.

### 4.8 Mobile — fichiers morts / pièges

- `src/app/(tabs)/` : tabs Expo template (index/explore). **Pas** l’accueil produit.
- `src/app/(goal)/level-ativity.tsx` : typo, doublon.
- `WeeklyRecap.tsx` unused.
- `ChallengeHeroSection` / `ChallengeStatsCard` unused.
- `ChallengeHubScreen` / `ChallengeLeagueScreen` : anciennes surfaces, le flux vivant est `ChallengeHomeScreen` + tabs `/(workout)/challenge`.
- Google = fake. Token = string random, pas JWT backend.

---

## 5. Fait — API FastAPI (`ton_pote_musclé_api`)

Ébauche : models exercise / workout / workoutlog, un router `exercices`, script `download_dataset.py`. **Pas d’auth athlète, pas de saisons, pas de live valide, pas de snapshot, pas consommée par le mobile.** Product.md mobile la décrit comme cible V1. Dans les faits : **à construire**.

---

## 6. Reste à faire

Classé par priorité produit, pas par envie UI.

### 6.1 Bloquant pour une V1 réelle (mobile + API)

D’après `ton-pote-muscle-mobile/docs/Product.md` :

1. **API athlète** : auth, exercices, séances, programmes, saisons, inscriptions, logs, classement / snapshot.
2. **Brancher le mobile** sur l’API (aujourd’hui 100 % mock).
3. **Auth réelle** : email Laravel/API + Google OAuth. Register ne doit plus être un tunnel décoratif. Token backend, refresh, pas un UUID local 24 h.
4. **Live valide** (règles strictes challenge) : ≥ 60 % du temps prescrit, skips ≤ 30 %, durée absurde = 0, 1 log / séance / jour calendrier. Points : live J 10, J±1 7, sans skip +2, **déclarée = 0**.
5. **Séance déclarée** sur mobile (hors points challenge).
6. **Paliers Base / Relève / Cime** (top 5 **éligibles**, 70 % lives, 1 live dernière semaine). Les ligues Obsidienne/Or/Bronze actuelles **ne sont pas** ce modèle. Décider : garder les badges comme habillage de division interne, ou les remplacer par les paliers.
7. **1 saison à la fois** par palier, inscription jusqu’au kickoff ou J+2.
8. Clôture saison + snapshot + droit de s’inscrire au palier supérieur.
9. Catalogue exercices/séances/programmes **aligné web** (aujourd’hui deux catalogues).
10. Player : skips / durée / pauses doivent **alimenter le log**, pas seulement l’UI.

### 6.2 Mobile — écrans encore vides ou incomplets

- Tab **Découvrir**.
- Tab **Rapport** (le recap semaine a été retiré de l’accueil **volontairement** ; il n’a pas été replacé ici).
- Tab **Paramètres** / profil athlète (Product.md : profil minimal pour jouer).
- Recherche header accueil.
- Persistance **inscription défi** (comme les programmes).
- Hydratation du carrousel En cours : `tpm.programs` async, flash vide au boot.
- Calendrier home : un user **programme only** voit encore des jours de repos issus des offsets défi [0,2,4,5]. Les programmes solo n’ont pas de repos. À aligner si on le demande.
- Google bouton : brancher ou retirer du chemin register → dashboard.
- Ligues Argent / Unique : pas de SVG.
- Rebuild natif expo-audio si besoin.
- Nettoyer fichiers morts (tabs template, `level-ativity`, WeeklyRecap, vieux hub).

### 6.3 Web — restes Product.md

- Finaliser / exposer clairement le flux **séance déclarée** membre.
- Classement / points / partage « une fois les logs en place » : une partie existe (snapshot, share rank) ; vérifier le parcours membre complet vs le doc.
- Self-join public : volontairement plus tard.

### 6.4 Gelé (ne pas implémenter maintenant)

**Mobile Product.md** : relégation hors modèle palier, plus de 3 paliers, ligues infinies sans changement de contenu, caméra / IA / wearable comme preuve, GPS, invitation magique, duels, équipes, fil d’activité, hydratation / repas / chat **dans l’app**, premium, badges hors palier, self-join web public, back-office coach dans le mobile.

**Web Product.md** : fil d’activité, podium semaine, mails « dépassé », duels, invitations, ligues, équipes, streak, courbe de poids, premium, nutrition, IA, visio, wearables. (Hydratation existe déjà côté web malgré le gel historique du doc — ne pas l’étendre en gadget.)

---

## 7. Décisions UX déjà tranchées (ne pas relitiger)

- Accueil mobile : En cours (carrousel) → Calendrier 7 j → catalogues. Pas de recap semaine, pas de bloc Aujourd’hui.
- Parcours défi : bas → haut, tous les jours, repos labellisés, map hors tabs.
- Parcours programme : haut → bas, **sans** repos, bouton « Commencer le jour N ».
- Détail séance : vidéos **toutes visibles et stoppées**. Le sheet joue. Le CTA lance le player.
- Player : 10 s prep + sifflet au premier set de chaque exo.
- Live web : description via **Comment faire**, pas un pavé sous le titre.
- Donner une séance (admin) : pouvoir **créer** une séance dans le flux, pas seulement choisir le catalogue.
- Ligues affichées par **badge**, pas par le nom, sur profil membre et accueil défi.
- Session mobile 24 h, onboarding une fois.

---

## 8. État en une phrase

Le **web coach** est un produit utilisable (catalogue, dons, live, suivi). Le **mobile** est une **maquette jouable riche** (auth fake, programmes persistés, défis/ligues/player/parcours) **sans backend**. L’**API FastAPI** n’existe presque pas. La V1 Product.md (saisons, live valide, paliers, points challenge) n’est **pas** branchée.

Prochaine étape naturelle si on avance le produit : **API + auth réelle + remplacer les mocks du mobile**, ou continuer le polish UI uniquement si c’est encore le brief.
