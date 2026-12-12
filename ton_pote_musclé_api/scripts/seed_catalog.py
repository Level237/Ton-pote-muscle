"""
Seeder idempotent du catalogue Ton Pote Musclé :
- Exercices + URLs vidéo
- Séances (workouts) + exercices ordonnés
- Programmes (14, 21, 28 jours) + planning
- Défis publics (saisons)

Usage :
    cd ton_pote_musclé_api
    ./venv/bin/python -m scripts.seed_catalog
"""

import asyncio
from datetime import date

from sqlmodel import select

from app.core.config import settings
from app.core.security import hash_password
from app.db.session import async_session
from app.models.challenge import Challenge
from app.models.exercise import Exercise
from app.models.program import Program, ProgramSlot
from app.models.user import User
from app.models.workout import Workout
from app.models.workoutexercise import WorkoutExercise


def media_url(path: str) -> str:
    base = settings.MEDIA_BASE_URL.rstrip("/")
    clean = path.lstrip("/")
    return f"{base}/{clean}"


EXERCISES_DATA = [
    ("pompes", "Pompes", "Pompe classique, corps gainé, poitrine vers le sol.", ["chest", "arms", "full_body"], ["chest"], ["bodyweight"], "animations/pompes.mp4"),
    ("pompes-genoux", "Pompes sur les genoux", "Variante débutant : genoux au sol, même alignement du tronc.", ["chest", "arms"], ["chest"], ["bodyweight"], "animations/pompes-genoux.mp4"),
    ("pompes-diamant", "Pompes diamant", "Mains en losange, focus triceps.", ["arms", "chest"], ["triceps"], ["bodyweight"], "animations/pompes-diamant.mp4"),
    ("dips-banc", "Dips sur banc", "Extension des bras, fesses devant le banc.", ["arms", "chest"], ["triceps"], ["bench", "bodyweight"], "animations/dips-banc.mp4"),
    ("curl-biceps", "Curl biceps", "Flexion des bras contrôlée avec haltères.", ["arms"], ["biceps"], ["dumbbells"], "animations/curl-biceps.mp4"),
    ("extension-triceps", "Extension triceps", "Extension verticale des avant-bras au-dessus de la tête.", ["arms"], ["triceps"], ["dumbbells"], "animations/extension-triceps.mp4"),
    ("developpe-militaire", "Développé militaire", "Poussée verticale au-dessus des épaules.", ["shoulders", "arms"], ["shoulders"], ["dumbbells"], "animations/developpe-militaire.mp4"),
    ("elevations-laterales", "Élévations latérales", "Élévation des bras jusqu’à l’horizontale.", ["shoulders"], ["deltoids"], ["dumbbells"], "animations/elevations-laterales.mp4"),
    ("rowing-halteres", "Rowing haltères", "Tirage du buste penché pour le dos.", ["back"], ["lats"], ["dumbbells"], "animations/rowing-halteres.mp4"),
    ("face-pull", "Face pull", "Tirage haut vers le visage pour l’arrière d’épaule.", ["back", "shoulders"], ["upper_back"], ["band"], "animations/face-pull.mp4"),
    ("traction-assistee", "Traction assistée", "Tirage vertical assisté pour le dos.", ["back", "arms"], ["lats"], ["band"], "animations/traction-assistee.mp4"),
    ("superman", "Superman", "Extension lombaire au sol, fessiers et dos engagés.", ["back"], ["lower_back"], ["bodyweight"], "animations/superman_960.mp4"),
    ("crunch", "Crunch", "Relevé de buste contrôlé pour les abdominaux.", ["abs"], ["abs"], ["bodyweight"], "animations/crunch.mp4"),
    ("planche", "Planche", "Gainage frontal sur avant-bras.", ["abs", "full_body"], ["core"], ["bodyweight"], "animations/planche.mp4"),
    ("planche-laterale", "Planche latérale", "Gainage latéral pour les obliques.", ["abs"], ["obliques"], ["bodyweight"], "animations/planche-laterale.mp4"),
    ("dead-bug", "Dead bug", "Gainage dynamique bras et jambes opposés.", ["abs"], ["core"], ["bodyweight"], "animations/dead-bug.mp4"),
    ("hollow-hold", "Hollow hold", "Gainage creux jambes et épaules décollées.", ["abs"], ["core"], ["bodyweight"], "animations/hollow-hold_960.mp4"),
    ("mountain-climbers", "Mountain climbers", "Montées de genoux rapides en appui mains.", ["abs", "full_body"], ["core"], ["bodyweight"], "animations/mountain-climbers.mp4"),
    ("squat", "Squat", "Flexion de jambes complète, dos droit.", ["legs", "glutes"], ["quads"], ["bodyweight"], "animations/squat.mp4"),
    ("squat-goblet", "Squat goblet", "Squat avec charge tenue devant la poitrine.", ["legs", "glutes"], ["quads"], ["dumbbells", "kettlebell"], "animations/squat-goblet.mp4"),
    ("squat-saute", "Squat sauté", "Squat explosif avec saut vertical.", ["legs", "full_body"], ["quads"], ["bodyweight"], "animations/squat-saute_960.mp4"),
    ("squat-sumo", "Squat sumo", "Squat pieds écartés, focus adducteurs et fessiers.", ["legs", "glutes"], ["glutes"], ["bodyweight"], "animations/squat-sumo_960.mp4"),
    ("fentes-avant", "Fentes avant", "Pas en avant alterné, genou arrière proche du sol.", ["legs", "glutes"], ["quads"], ["bodyweight"], "animations/fentes-avant.mp4"),
    ("fentes-arriere", "Fentes arrière", "Pas en arrière contrôlé pour protéger le genou.", ["legs", "glutes"], ["glutes"], ["bodyweight"], "animations/fentes-arriere.mp4"),
    ("hip-thrust", "Hip thrust", "Extension de hanches dos appuyé.", ["glutes", "legs"], ["glutes"], ["bodyweight", "bench"], "animations/hip-thrust.mp4"),
    ("pont-fessier", "Pont fessier", "Relevé de bassin au sol.", ["glutes"], ["glutes"], ["bodyweight"], "animations/pont-fessier.mp4"),
    ("souleve-terre-roumain", "Soulevé de terre roumain", "Charnière de hanche pour ischios et fessiers.", ["legs", "glutes", "back"], ["hamstrings"], ["dumbbells"], "animations/souleve-terre-roumain.mp4"),
    ("mollets-debout", "Mollets debout", "Extension sur la pointe des pieds.", ["legs"], ["calves"], ["bodyweight"], "animations/mollets-debout.mp4"),
    ("burpees", "Burpees", "Enchaînement complet squat, planche et saut.", ["full_body"], ["full_body"], ["bodyweight"], "animations/burpees.mp4"),
    ("jumping-jacks", "Jumping jacks", "Sauts écartés rythmés d’échauffement.", ["full_body"], ["cardio"], ["bodyweight"], "animations/jumping-jacks.mp4"),
    ("montees-genoux", "Montées de genoux", "Course sur place genoux hauts.", ["full_body", "legs"], ["cardio"], ["bodyweight"], "animations/montees-genoux_960.mp4"),
    ("kettlebell-swing", "Kettlebell swing", "Balancier explosif des hanches.", ["full_body", "glutes"], ["posterior_chain"], ["kettlebell"], "animations/kettlebell-swing.mp4"),
    ("oiseau-chien", "Oiseau-chien", "Gainage quatre pattes bras et jambe opposés.", ["abs", "back"], ["core"], ["bodyweight"], "animations/oiseau-chien.mp4"),
    ("cobra", "Cobra", "Étirement doux de la chaîne antérieure.", ["abs", "back"], ["mobility"], ["bodyweight"], "animations/cobra_960.mp4"),
    ("posture-enfant", "Posture de l’enfant", "Relâchement lombaire et épaules.", ["back"], ["mobility"], ["bodyweight"], "animations/posture-enfant_960.mp4"),
]

WORKOUTS_DATA = [
    ("reprise-a", "Reprise A", "beginner", "full_body", 720, "programme1.jpg", [("jumping-jacks", None, 40, 20), ("pompes-genoux", 10, None, 30), ("squat", 12, None, 30), ("planche", None, 30, 25), ("cobra", None, 30, 0)]),
    ("reprise-b", "Reprise B", "beginner", "full_body", 780, "programme1.jpg", [("montees-genoux", None, 35, 20), ("pont-fessier", 15, None, 25), ("fentes-arriere", 10, None, 30), ("dead-bug", 12, None, 25), ("posture-enfant", None, 30, 0)]),
    ("full-a", "Full body A", "intermediate", "full_body", 1080, "programme2.jpg", [("jumping-jacks", None, 45, 15), ("pompes", 15, None, 30), ("squat", 18, None, 30), ("rowing-halteres", 12, None, 30), ("planche", None, 45, 20)]),
    ("full-b", "Full body B", "intermediate", "full_body", 1140, "programme2.jpg", [("burpees", 10, None, 30), ("fentes-avant", 14, None, 30), ("dips-banc", 12, None, 30), ("mountain-climbers", None, 40, 20), ("superman", 15, None, 20)]),
    ("full-c", "Full body C", "intermediate", "full_body", 1200, "programme2.jpg", [("kettlebell-swing", 15, None, 30), ("pompes-diamant", 12, None, 30), ("squat-goblet", 15, None, 30), ("hollow-hold", None, 35, 25)]),
    ("bas-a", "Bas du corps A", "intermediate", "legs", 1020, "programme3.jpg", [("squat", 20, None, 30), ("fentes-arriere", 14, None, 30), ("hip-thrust", 16, None, 30), ("mollets-debout", 20, None, 20)]),
    ("bas-b", "Bas du corps B", "intermediate", "glutes", 1080, "programme3.jpg", [("squat-sumo", 18, None, 30), ("souleve-terre-roumain", 12, None, 35), ("pont-fessier", 20, None, 25), ("squat-saute", 12, None, 30)]),
    ("base-live", "Séance type", "beginner", "full_body", 900, "defis/defis1.jpg", [("jumping-jacks", None, 40, 20), ("pompes-genoux", 12, None, 30), ("squat", 15, None, 30), ("crunch", 15, None, 25), ("planche", None, 35, 20)]),
    ("base-live-b", "Séance B", "beginner", "abs", 900, "defis/defis1.jpg", [("montees-genoux", None, 40, 20), ("dead-bug", 14, None, 25), ("pont-fessier", 16, None, 25), ("oiseau-chien", 12, None, 25), ("planche-laterale", None, 30, 20)]),
    ("releve-a", "Relève A", "advanced", "full_body", 1320, "defis/defis2.jpg", [("burpees", 14, None, 30), ("pompes", 18, None, 30), ("squat-saute", 15, None, 30), ("mountain-climbers", None, 45, 20), ("hollow-hold", None, 40, 20)]),
    ("releve-b", "Relève B", "advanced", "arms", 1320, "defis/defis2.jpg", [("pompes-diamant", 15, None, 30), ("dips-banc", 16, None, 30), ("curl-biceps", 14, None, 30), ("developpe-militaire", 12, None, 30), ("planche", None, 50, 20)]),
    ("cime-a", "Cime A", "advanced", "full_body", 1500, "defis/defis3.jpg", [("burpees", 18, None, 25), ("pompes-diamant", 16, None, 30), ("squat-goblet", 20, None, 30), ("kettlebell-swing", 20, None, 30), ("hollow-hold", None, 45, 20)]),
    ("cime-b", "Cime B", "advanced", "back", 1500, "defis/defis3.jpg", [("traction-assistee", 12, None, 35), ("rowing-halteres", 16, None, 30), ("face-pull", 16, None, 25), ("elevations-laterales", 15, None, 25), ("superman", 20, None, 20)]),
]

PROGRAMS_DATA = [
    ("solo-14-reprise", "Reprise 14 jours", "Remets le corps en mouvement avec des séances progressives sans matériel.", 14, "beginner", "bodyweight", "programme1.jpg", ["reprise-a", "reprise-b"]),
    ("solo-21-complet", "Corps complet 21 jours", "Équilibre haut et bas du corps sur 3 semaines.", 21, "intermediate", "mixed", "programme2.jpg", ["full-a", "full-b", "full-c"]),
    ("solo-28-bas", "Bas du corps 28 jours", "Renforce jambes et fessiers avec une progression sur 4 semaines.", 28, "intermediate", "mixed", "programme3.jpg", ["bas-a", "bas-b"]),
    ("challenge-base-21", "Palier Base", "Programme collectif accessible pour installer la régularité.", 21, "beginner", "bodyweight", "defis/defis1.jpg", ["base-live", "base-live-b"]),
    ("challenge-releve-21", "Palier Relève", "Intensité supérieure pour franchir un cap en 3 semaines.", 21, "advanced", "mixed", "defis/defis2.jpg", ["releve-a", "releve-b"]),
    ("challenge-cime-28", "Palier Cime", "4 semaines complètes pour les pratiquants réguliers.", 28, "advanced", "mixed", "defis/defis3.jpg", ["cime-a", "cime-b"]),
]

CHALLENGES_DATA = [
    ("saison-base-hiver-2026", "Base hiver", "21 jours pour reprendre le rythme avec le groupe.", "base", "challenge-base-21", "defis/defis1.jpg", date(2026, 12, 1), date(2026, 12, 21), 3),
    ("saison-releve-2027", "Relève nouvel an", "Passe au niveau supérieur dès janvier.", "releve", "challenge-releve-21", "defis/defis2.jpg", date(2027, 1, 4), date(2027, 1, 24), 3),
    ("saison-cime-2027", "Cime printemps", "Le défi complet sur 4 semaines.", "cime", "challenge-cime-28", "defis/defis3.jpg", date(2027, 3, 1), date(2027, 3, 28), 4),
]

WEEK_PATTERN = (True, False, True, False, True, True, False)


async def seed() -> None:
    async with async_session() as session:
        exercise_by_slug: dict[str, Exercise] = {}
        for slug, title, desc, body_parts, target_muscles, equipments, video_path in EXERCISES_DATA:
            res = await session.execute(select(Exercise).where(Exercise.title == title))
            ex = res.scalar_one_or_none()
            if ex is None:
                ex = Exercise(
                    title=title,
                    description=desc,
                    video_url=media_url(video_path),
                    body_parts=body_parts,
                    target_muscles=target_muscles,
                    equipments=equipments,
                )
                session.add(ex)
                await session.flush()
            else:
                ex.video_url = media_url(video_path)
            exercise_by_slug[slug] = ex

        workout_by_slug: dict[str, Workout] = {}
        for slug, title, difficulty, body_part, duration, thumb, items in WORKOUTS_DATA:
            res = await session.execute(select(Workout).where(Workout.slug == slug))
            w = res.scalar_one_or_none()
            if w is None:
                w = Workout(
                    slug=slug,
                    title=title,
                    difficulty=difficulty,
                    body_part=body_part,
                    total_duration=duration,
                    thumbnail_url=media_url(thumb),
                )
                session.add(w)
                await session.flush()
                for idx, (ex_slug, reps, dur, rest) in enumerate(items, start=1):
                    ex = exercise_by_slug[ex_slug]
                    session.add(
                        WorkoutExercise(
                            workout_id=w.id,
                            exercise_id=ex.id,
                            order=idx,
                            reps=reps,
                            duration=dur,
                            rest_time=rest,
                        )
                    )
            workout_by_slug[slug] = w

        for slug, title, desc, days, level, equipment, thumb, rotation in PROGRAMS_DATA:
            res = await session.execute(select(Program).where(Program.slug == slug))
            prog = res.scalar_one_or_none()
            if prog is None:
                prog = Program(
                    slug=slug,
                    title=title,
                    description=desc,
                    days=days,
                    level=level,
                    equipment=equipment,
                    thumbnail_url=media_url(thumb),
                )
                session.add(prog)
                await session.flush()

                workout_idx = 0
                for day in range(1, days + 1):
                    is_train = WEEK_PATTERN[(day - 1) % 7]
                    if not is_train:
                        session.add(ProgramSlot(program_id=prog.id, day_number=day, kind="rest"))
                        continue
                    w_slug = rotation[workout_idx % len(rotation)]
                    workout_idx += 1
                    session.add(
                        ProgramSlot(
                            program_id=prog.id,
                            day_number=day,
                            kind="workout",
                            workout_id=workout_by_slug[w_slug].id,
                        )
                    )

        for slug, title, desc, palier, program_id, thumb, starts_on, ends_on, weeks in CHALLENGES_DATA:
            res = await session.execute(select(Challenge).where(Challenge.slug == slug))
            ch = res.scalar_one_or_none()
            if ch is None:
                session.add(
                    Challenge(
                        slug=slug,
                        title=title,
                        description=desc,
                        palier=palier,
                        program_id=program_id,
                        thumbnail_url=media_url(thumb),
                        starts_on=starts_on,
                        ends_on=ends_on,
                        is_private=False,
                        period_weeks=weeks,
                    )
                )
            else:
                ch.thumbnail_url = media_url(thumb)

        test_email = "bramslevel129@gmail.com"
        user_res = await session.execute(select(User).where(User.email == test_email))
        test_user = user_res.scalar_one_or_none()
        if test_user is None:
            session.add(
                User(
                    email=test_email,
                    display_name="Level",
                    hashed_password=hash_password("levelvertos"),
                    auth_provider="email",
                )
            )
        else:
            test_user.hashed_password = hash_password("levelvertos")
            if not test_user.display_name:
                test_user.display_name = "Level"

        await session.commit()
    print(
        f"Seed terminé : {len(EXERCISES_DATA)} exercices, {len(WORKOUTS_DATA)} séances, "
        f"{len(PROGRAMS_DATA)} programmes, {len(CHALLENGES_DATA)} défis."
    )


if __name__ == "__main__":
    asyncio.run(seed())
