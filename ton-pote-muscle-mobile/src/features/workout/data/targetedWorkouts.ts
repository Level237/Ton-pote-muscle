import type { ExerciseSlug } from '@/features/workout/constants/animations';
import { defis, images, programmes } from '@/features/workout/constants/images';

export type TargetedLevel = 1 | 2 | 3;

export type TargetedCategoryId =
    | 'abdos'
    | 'bras'
    | 'avant-bras'
    | 'poitrine'
    | 'jambes'
    | 'fessier'
    | 'epaules'
    | 'dos';

export type TargetedWorkoutItem = {
    exerciseSlug: ExerciseSlug;
    sets: number;
    reps?: number;
    durationSeconds?: number;
    restSeconds: number;
};

export type TargetedWorkout = {
    id: string;
    categoryId: TargetedCategoryId;
    title: string;
    level: TargetedLevel;
    image: number;
    items: TargetedWorkoutItem[];
};

export type TargetedCategory = {
    id: TargetedCategoryId;
    label: string;
    workouts: TargetedWorkout[];
};

function ex(
    exerciseSlug: ExerciseSlug,
    sets: number,
    work: { reps: number } | { seconds: number },
    restSeconds = 25,
): TargetedWorkoutItem {
    if ('reps' in work) {
        return { exerciseSlug, sets, reps: work.reps, restSeconds };
    }
    return { exerciseSlug, sets, durationSeconds: work.seconds, restSeconds };
}

export const targetedCategories: TargetedCategory[] = [
    {
        id: 'abdos',
        label: 'Abdos',
        workouts: [
            {
                id: 'target-abdos-1',
                categoryId: 'abdos',
                title: 'Abdos Débutant',
                level: 1,
                image: images.abdos,
                items: [
                    ex('crunch', 3, { reps: 12 }),
                    ex('dead-bug', 3, { reps: 10 }),
                    ex('planche', 2, { seconds: 25 }, 20),
                    ex('posture-enfant', 1, { seconds: 30 }, 0),
                ],
            },
            {
                id: 'target-abdos-2',
                categoryId: 'abdos',
                title: 'Abdos Intermédiaire',
                level: 2,
                image: programmes.programme1,
                items: [
                    ex('crunch', 4, { reps: 16 }),
                    ex('mountain-climbers', 3, { seconds: 30 }, 20),
                    ex('planche-laterale', 3, { seconds: 25 }, 20),
                    ex('hollow-hold', 3, { seconds: 25 }, 20),
                    ex('planche', 3, { seconds: 40 }, 20),
                ],
            },
            {
                id: 'target-abdos-3',
                categoryId: 'abdos',
                title: 'Abdos Avancé',
                level: 3,
                image: defis.defis1,
                items: [
                    ex('hollow-hold', 4, { seconds: 35 }, 20),
                    ex('mountain-climbers', 4, { seconds: 40 }, 15),
                    ex('planche-laterale', 4, { seconds: 35 }, 15),
                    ex('burpees', 3, { reps: 10 }, 25),
                    ex('planche', 3, { seconds: 55 }, 20),
                ],
            },
        ],
    },
    {
        id: 'bras',
        label: 'Bras',
        workouts: [
            {
                id: 'target-bras-1',
                categoryId: 'bras',
                title: 'Bras Débutant',
                level: 1,
                image: images.bras,
                items: [
                    ex('curl-biceps', 3, { reps: 12 }),
                    ex('dips-banc', 3, { reps: 10 }),
                    ex('pompes-genoux', 3, { reps: 8 }),
                    ex('extension-triceps', 3, { reps: 12 }),
                ],
            },
            {
                id: 'target-bras-2',
                categoryId: 'bras',
                title: 'Bras Intermédiaire',
                level: 2,
                image: programmes.program2,
                items: [
                    ex('curl-biceps', 4, { reps: 12 }),
                    ex('extension-triceps', 4, { reps: 12 }),
                    ex('dips-banc', 4, { reps: 12 }),
                    ex('pompes-diamant', 3, { reps: 8 }),
                ],
            },
            {
                id: 'target-bras-3',
                categoryId: 'bras',
                title: 'Bras Avancé',
                level: 3,
                image: defis.defis2,
                items: [
                    ex('pompes-diamant', 4, { reps: 12 }),
                    ex('curl-biceps', 4, { reps: 15 }),
                    ex('extension-triceps', 4, { reps: 15 }),
                    ex('dips-banc', 4, { reps: 15 }),
                    ex('pompes', 3, { reps: 15 }),
                ],
            },
        ],
    },
    {
        id: 'avant-bras',
        label: 'Avant-bras',
        workouts: [
            {
                id: 'target-avant-bras-1',
                categoryId: 'avant-bras',
                title: 'Avant-bras Débutant',
                level: 1,
                image: programmes.programme2,
                items: [
                    ex('curl-biceps', 3, { reps: 12 }),
                    ex('planche', 3, { seconds: 25 }, 20),
                    ex('rowing-halteres', 3, { reps: 10 }),
                ],
            },
            {
                id: 'target-avant-bras-2',
                categoryId: 'avant-bras',
                title: 'Avant-bras Intermédiaire',
                level: 2,
                image: programmes.program1,
                items: [
                    ex('rowing-halteres', 4, { reps: 12 }),
                    ex('curl-biceps', 4, { reps: 14 }),
                    ex('kettlebell-swing', 3, { reps: 15 }),
                    ex('planche-laterale', 3, { seconds: 30 }, 20),
                ],
            },
            {
                id: 'target-avant-bras-3',
                categoryId: 'avant-bras',
                title: 'Avant-bras Avancé',
                level: 3,
                image: defis.defis3,
                items: [
                    ex('traction-assistee', 4, { reps: 10 }),
                    ex('kettlebell-swing', 4, { reps: 18 }),
                    ex('rowing-halteres', 4, { reps: 15 }),
                    ex('planche', 3, { seconds: 50 }, 20),
                ],
            },
        ],
    },
    {
        id: 'poitrine',
        label: 'Poitrine',
        workouts: [
            {
                id: 'target-poitrine-1',
                categoryId: 'poitrine',
                title: 'Poitrine Débutant',
                level: 1,
                image: images.poitrine,
                items: [
                    ex('pompes-genoux', 3, { reps: 10 }),
                    ex('dips-banc', 3, { reps: 8 }),
                    ex('planche', 2, { seconds: 25 }, 20),
                    ex('cobra', 1, { seconds: 30 }, 0),
                ],
            },
            {
                id: 'target-poitrine-2',
                categoryId: 'poitrine',
                title: 'Poitrine Intermédiaire',
                level: 2,
                image: programmes.programme3,
                items: [
                    ex('pompes', 4, { reps: 12 }),
                    ex('pompes-diamant', 3, { reps: 8 }),
                    ex('dips-banc', 3, { reps: 12 }),
                    ex('cobra', 1, { seconds: 30 }, 0),
                ],
            },
            {
                id: 'target-poitrine-3',
                categoryId: 'poitrine',
                title: 'Poitrine Avancé',
                level: 3,
                image: programmes.program3,
                items: [
                    ex('pompes', 4, { reps: 16 }),
                    ex('pompes-diamant', 4, { reps: 12 }),
                    ex('dips-banc', 4, { reps: 15 }),
                    ex('burpees', 3, { reps: 10 }, 25),
                ],
            },
        ],
    },
    {
        id: 'jambes',
        label: 'Jambes',
        workouts: [
            {
                id: 'target-jambes-1',
                categoryId: 'jambes',
                title: 'Jambes Débutant',
                level: 1,
                image: programmes.program1,
                items: [
                    ex('squat', 3, { reps: 12 }),
                    ex('fentes-avant', 3, { reps: 10 }),
                    ex('mollets-debout', 3, { reps: 15 }),
                ],
            },
            {
                id: 'target-jambes-2',
                categoryId: 'jambes',
                title: 'Jambes Intermédiaire',
                level: 2,
                image: programmes.programme1,
                items: [
                    ex('squat-goblet', 4, { reps: 12 }),
                    ex('fentes-arriere', 3, { reps: 12 }),
                    ex('squat-sumo', 3, { reps: 14 }),
                    ex('mollets-debout', 3, { reps: 18 }),
                ],
            },
            {
                id: 'target-jambes-3',
                categoryId: 'jambes',
                title: 'Jambes Avancé',
                level: 3,
                image: defis.defis1,
                items: [
                    ex('squat-saute', 4, { reps: 12 }),
                    ex('squat-goblet', 4, { reps: 15 }),
                    ex('fentes-laterales-droite', 3, { reps: 12 }),
                    ex('fentes-laterales-gauche', 3, { reps: 12 }),
                    ex('souleve-terre-roumain', 4, { reps: 12 }),
                ],
            },
        ],
    },
    {
        id: 'fessier',
        label: 'Fessier',
        workouts: [
            {
                id: 'target-fessier-1',
                categoryId: 'fessier',
                title: 'Fessier Débutant',
                level: 1,
                image: images.fessier,
                items: [
                    ex('pont-fessier', 3, { reps: 15 }),
                    ex('squat-sumo', 3, { reps: 12 }),
                    ex('fentes-arriere', 3, { reps: 10 }),
                ],
            },
            {
                id: 'target-fessier-2',
                categoryId: 'fessier',
                title: 'Fessier Intermédiaire',
                level: 2,
                image: programmes.program2,
                items: [
                    ex('hip-thrust', 4, { reps: 12 }),
                    ex('squat-sumo', 4, { reps: 14 }),
                    ex('fentes-laterales-droite', 3, { reps: 10 }),
                    ex('fentes-laterales-gauche', 3, { reps: 10 }),
                ],
            },
            {
                id: 'target-fessier-3',
                categoryId: 'fessier',
                title: 'Fessier Avancé',
                level: 3,
                image: defis.defis2,
                items: [
                    ex('hip-thrust', 4, { reps: 15 }),
                    ex('kettlebell-swing', 4, { reps: 15 }),
                    ex('souleve-terre-roumain', 4, { reps: 12 }),
                    ex('squat-saute', 3, { reps: 12 }),
                ],
            },
        ],
    },
    {
        id: 'epaules',
        label: 'Épaules',
        workouts: [
            {
                id: 'target-epaules-1',
                categoryId: 'epaules',
                title: 'Épaules Débutant',
                level: 1,
                image: programmes.programme3,
                items: [
                    ex('developpe-militaire', 3, { reps: 10 }),
                    ex('elevations-laterales', 3, { reps: 12 }),
                    ex('face-pull', 3, { reps: 12 }),
                ],
            },
            {
                id: 'target-epaules-2',
                categoryId: 'epaules',
                title: 'Épaules Intermédiaire',
                level: 2,
                image: programmes.program3,
                items: [
                    ex('developpe-militaire', 4, { reps: 12 }),
                    ex('elevations-laterales', 4, { reps: 14 }),
                    ex('face-pull', 3, { reps: 15 }),
                    ex('pompes', 3, { reps: 12 }),
                ],
            },
            {
                id: 'target-epaules-3',
                categoryId: 'epaules',
                title: 'Épaules Avancé',
                level: 3,
                image: defis.defis3,
                items: [
                    ex('developpe-militaire', 4, { reps: 14 }),
                    ex('elevations-laterales', 4, { reps: 15 }),
                    ex('face-pull', 4, { reps: 15 }),
                    ex('pompes-diamant', 3, { reps: 12 }),
                    ex('planche', 3, { seconds: 45 }, 20),
                ],
            },
        ],
    },
    {
        id: 'dos',
        label: 'Dos',
        workouts: [
            {
                id: 'target-dos-1',
                categoryId: 'dos',
                title: 'Dos Débutant',
                level: 1,
                image: images.corpscomplet,
                items: [
                    ex('oiseau-chien', 3, { reps: 10 }),
                    ex('superman', 3, { seconds: 20 }, 20),
                    ex('rowing-halteres', 3, { reps: 10 }),
                    ex('posture-enfant', 1, { seconds: 30 }, 0),
                ],
            },
            {
                id: 'target-dos-2',
                categoryId: 'dos',
                title: 'Dos Intermédiaire',
                level: 2,
                image: programmes.programme2,
                items: [
                    ex('rowing-halteres', 4, { reps: 12 }),
                    ex('face-pull', 4, { reps: 14 }),
                    ex('superman', 3, { seconds: 25 }, 20),
                    ex('souleve-terre-roumain', 3, { reps: 10 }),
                ],
            },
            {
                id: 'target-dos-3',
                categoryId: 'dos',
                title: 'Dos Avancé',
                level: 3,
                image: programmes.program1,
                items: [
                    ex('traction-assistee', 4, { reps: 10 }),
                    ex('rowing-halteres', 4, { reps: 14 }),
                    ex('souleve-terre-roumain', 4, { reps: 12 }),
                    ex('face-pull', 4, { reps: 15 }),
                    ex('superman', 3, { seconds: 30 }, 15),
                ],
            },
        ],
    },
];

export const targetedWorkoutList: TargetedWorkout[] = targetedCategories.flatMap(
    (cat) => cat.workouts,
);
