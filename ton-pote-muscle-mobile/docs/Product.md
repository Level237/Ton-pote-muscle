# Product.md — Ton Pote Musclé (mobile)

Référence produit de **l’application mobile** (`ton-pote-muscle-mobile`) et de **l’API** (`ton_pote_musclé_api`). Périmètre **figé** : ce qui est décrit ici. Les idées hors de ce document sont gelées (voir fin de fichier).

Le site Laravel (`tonpotemuscle-web`) reste l’outil **coach / club**. Ce fichier ne le remplace pas. Même catalogue d’idées (exercice, séance, programme, live), **deux façons d’y entrer**.

## 1. Vision

App d’entraînement : un exercice à la carte, un programme en solo, ou un **challenge** — une saison datée, un groupe, un classement, un palier au-dessus pour les cinq premiers.

Promesse : **tu t’entraînes pour de vrai, avec des gens qui ont le même calendrier** — pas une ligue cosmétique.

## 2. Problème

- Un **exercice** n’est pas un **programme**. Un programme n’est pas un **challenge**.
- Si tout le monde peut « déclarer » une séance, le classement ne veut plus rien dire.
- Copier Duolingo (ligues infinies, même contenu) ne change pas l’entraînement. Ici, **monter de palier change le programme**.

## 3. Utilisateurs

| Rôle | Où | Besoin |
|------|-----|--------|
| **Athlète** | Mobile | Faire : exercice, programme solo, saison de challenge |
| **Coach / admin** | Web | Catalogue, dons privés, suivi (fiche, chat, eau, repas) |

Le mobile **n’est pas** le back-office. Pas de « Donner » sur le téléphone. Le coach ne gère pas les saisons depuis l’app athlète (V1 : saisons créées côté API / ops, catalogue aligné sur le web plus tard).

## 4. Concepts

**Exercice** — un mouvement (consignes, média). À la carte, sans date, sans groupe, **sans points de challenge**.

**Séance** — exercices ordonnés (reps ou durée, repos). Réutilisable. Seule, dans un programme, ou au calendrier d’une saison.

**Programme** — calendrier d’entraînements, **avec une fin**. Ce n’est pas un type « challenge ». Deux **modes** :

| Mode | Entrée | Classement |
|------|--------|------------|
| **Solo** | Tu commences quand tu veux | Aucun |
| **Challenge** | Tu t’inscris à une **saison** | Oui, à la clôture |

Un programme n’« dépend » pas d’un challenge. Un challenge **utilise** un programme.

**Challenge (saison)** — instance datée d’un programme :

- un programme + date de début + date de fin (durée fixe) ;
- une **cohorte** (les inscrits de cette saison) ;
- le **même calendrier** pour tout le monde ;
- classement **de cette cohorte uniquement** ;
- clôture → snapshot → les **5 premiers éligibles** débloquent le palier supérieur.

**Palier** — niveau du challenge, pas une ligue cosmétique. Le palier d’au-dessus = **autre programme, plus exigeant** (ou saison suivante plus relevée du palier).

| Palier | Accès |
|--------|--------|
| **Base** | Ouvert |
| **Relève** | Top 5 éligibles d’une saison Base |
| **Cime** | Top 5 éligibles d’une saison Relève |

V1 : **3 paliers**. Pas plus.

**Log** — preuve qu’une séance du calendrier a été tentée. Un log par séance et par jour de calendrier.

**Montée** — droit de **s’inscrire** à la prochaine saison du palier supérieur. Pas un PDF, pas une médaille vide.

Les non-promus restent au palier, saison suivante. **Pas de relégation** en V1.

## 5. Live, déclarée, live valide

Les deux modes existent. **Seuls les lives valides paient le challenge.**

| | Live | Déclarée |
|---|------|----------|
| | Player, timer, horodatage | « C’est fait » |
| Challenge | Points si **valide** | **0** point, pastille grise |
| Solo / à la carte | Suivi perso | Suivi perso |

### Live valide (sinon 0 point challenge)

Calculé à partir de la séance prescrite (travail + repos) :

1. Durée de player **≥ 60 %** du temps prévu (pause trop longue = ça ne compte pas comme temps de travail).
2. Skips **≤ 30 %** des exercices — au-delà : live **incomplet**, 0 pt challenge.
3. Durée absurde (< 2 min, 100 % skip, abandon) : 0.
4. **Un** log par séance du calendrier et par jour.

On ne prouve pas que la personne a sué. On rend la triche **inutile pour monter** : rester 12 minutes dans le player, plusieurs fois par semaine, pour un palier plus dur ensuite.

La déclarée reste utile **hors classement** (habitude, solo, jours où le live est impossible).

## 6. Périmètre (on implémente ça)

### Mobile (athlète)

- Auth.
- Catalogue **exercices** : détail, live à la carte (sans points challenge).
- **Programme solo** : s’inscrire, calendrier, live / déclarée, fin.
- **Challenge** : liste des saisons ouvertes de son palier, inscription, séance du jour, place provisoire, % de lives, clôture + résultat.
- Player live (timer, pause, skip) — mêmes garde-fous que le web.
- Profil minimal (pour jouer).
- Classement de **sa** cohorte, pendant et après snapshot.

### API

- Auth athlète.
- Exercices, séances, programmes, saisons, inscriptions, logs, classement / snapshot.
- Règles de **live valide**, barème challenge, éligibilité top 5, clôture.

### Hors mobile V1 (reste sur le web)

Coach, dons, fiche membre, chat, hydratation, repas prescrits, bilans, « partager à un utilisateur ».

## 7. Points (challenge uniquement)

Solde **par saison**. Une séance du calendrier paie **une fois**. Pas de points pour la vitesse, l’eau, les repas, les kilos, les minutes déclarées.

| Action | Points challenge |
|--------|------------------|
| Live **valide** le jour J | **10** |
| Live **valide** J±1 | **7** |
| Live valide sans skip | **+2** |
| Déclarée | **0** |
| Live incomplet, abandonné, hors fenêtre, hors calendrier | **0** |

Hors challenge (solo, exercice à la carte) : **pas de ligue**, pas de points de saison.

**Égalité :** total de points → nombre de lives J → nombre de lives sans skip → date d’inscription à la saison (le plus tôt l’emporte).

**Clôture :** à la date de fin, plus aucun log. Snapshot. Les places et les 5 sont figés.

## 8. Éligibilité top 5

Le classement provisoire est public dans la cohorte (points, `lives / séances`, badge live vs déclaré).

**Monter de palier** = être dans les 5 premiers **éligibles**, pas seulement les 5 plus de points.

À la clôture, éligible si :

- au moins **70 %** des séances du calendrier en **live valide** ;
- au moins **1 live valide** dans la **dernière semaine** de la saison.

Un athlète 100 % déclarée : 0 point, **inéligible**.  
Places 1–5 affichées parmi les éligibles ; les inéligibles restent visibles dans le tableau, sans montée.

Inscription à une saison : ouverte jusqu’au kickoff ou **J+2**, puis fermée.

**1 saison à la fois** par palier (pas trois challenges Base en parallèle).

## 9. Technique

- App : Expo Router / React Native (`ton-pote-muscle-mobile`).
- API : FastAPI (`ton_pote_musclé_api`), consommée par le mobile.
- Web Laravel : coach / club ; pas l’UI des saisons mobiles en V1.
- Même esprit de log que le web (1 séance / jour, live vs déclaré) ; **barème challenge plus strict** (déclarée = 0).

## 10. Succès

Un athlète fait un exercice ce soir, ou tient un programme solo jusqu’au bout, ou finit une saison Base avec assez de lives pour prétendre au top 5. Les cinq qui montent trouvent un **programme plus dur**, pas une ligue au nom plus long. Un menteur au tap « c’est fait » ne monte pas.

## 11. Gelé (ne pas implémenter maintenant)

Relégation, plus de 3 paliers, ligues style Duolingo sans changement de contenu, caméra / IA / wearable comme preuve, GPS, invitation par lien magique, partage « à un utilisateur », duels, équipes, fil d’activité, hydratation / repas / chat dans l’app, premium, badges hors palier, self-join web public, back-office coach dans le mobile.
