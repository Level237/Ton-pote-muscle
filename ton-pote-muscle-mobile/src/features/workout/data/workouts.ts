import type { ExerciseSlug } from '@/features/workout/constants/animations';
import { targetedWorkoutList } from '@/features/workout/data/targetedWorkouts';

export type WorkoutItem = {
    exerciseSlug: ExerciseSlug;
    sets: number;
    reps?: number;
    durationSeconds?: number;
    restSeconds: number;
};

export type Workout = {
    id: string;
    title: string;
    items: WorkoutItem[];
};

function item(exerciseSlug: ExerciseSlug, sets: number, work: { reps: number } | { seconds: number }, restSeconds = 30): WorkoutItem {
    if ('reps' in work) {
        return { exerciseSlug, sets, reps: work.reps, restSeconds };
    }

    return { exerciseSlug, sets, durationSeconds: work.seconds, restSeconds };
}

/** Durée prescrite (travail + repos) pour le live valide. */
export function workoutPrescribedSeconds(workout: Workout): number {
    return workout.items.reduce((total, entry) => {
        const work = entry.durationSeconds ?? Math.round((entry.reps ?? 10) * 2.5);
        return total + entry.sets * (work + entry.restSeconds);
    }, 0);
}

export function formatWorkoutClock(totalSeconds: number): string {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':');
}

export function workoutEstimatedKcal(workout: Workout): number {
    return Math.round((workoutPrescribedSeconds(workout) / 60) * 8);
}

export const workouts: Workout[] = [
    {
        id: 'reprise-a',
        title: 'Reprise A',
        items: [
            item('jumping-jacks', 1, { seconds: 30 }, 20),
            item('squat', 3, { reps: 10 }),
            item('pompes-genoux', 3, { reps: 8 }),
            item('pont-fessier', 3, { reps: 12 }),
            item('planche', 2, { seconds: 20 }, 20),
            item('posture-enfant', 1, { seconds: 40 }, 0),
        ],
    },
    {
        id: 'reprise-b',
        title: 'Reprise B',
        items: [
            item('montees-genoux', 1, { seconds: 30 }, 20),
            item('fentes-arriere', 3, { reps: 8 }),
            item('oiseau-chien', 3, { reps: 8 }),
            item('crunch', 3, { reps: 12 }),
            item('cobra', 1, { seconds: 30 }, 10),
            item('posture-enfant', 1, { seconds: 40 }, 0),
        ],
    },
    {
        id: 'full-a',
        title: 'Full body A',
        items: [
            item('jumping-jacks', 1, { seconds: 40 }, 20),
            item('squat', 3, { reps: 12 }),
            item('pompes', 3, { reps: 8 }),
            item('fentes-avant', 3, { reps: 10 }),
            item('planche', 3, { seconds: 30 }, 20),
            item('dead-bug', 3, { reps: 8 }),
        ],
    },
    {
        id: 'full-b',
        title: 'Full body B',
        items: [
            item('mountain-climbers', 2, { seconds: 30 }, 20),
            item('squat-sumo', 3, { reps: 12 }),
            item('pompes-diamant', 3, { reps: 6 }),
            item('pont-fessier', 3, { reps: 15 }),
            item('planche-laterale', 2, { seconds: 25 }, 20),
            item('crunch', 3, { reps: 15 }),
        ],
    },
    {
        id: 'full-c',
        title: 'Full body C',
        items: [
            item('montees-genoux', 2, { seconds: 30 }, 20),
            item('fentes-laterales-droite', 3, { reps: 8 }),
            item('fentes-laterales-gauche', 3, { reps: 8 }),
            item('pompes', 3, { reps: 10 }),
            item('oiseau-chien', 3, { reps: 8 }),
            item('hollow-hold', 3, { seconds: 20 }, 20),
        ],
    },
    {
        id: 'bas-a',
        title: 'Bas du corps A',
        items: [
            item('squat-sumo', 4, { reps: 12 }),
            item('fentes-avant', 3, { reps: 10 }),
            item('pont-fessier', 4, { reps: 15 }),
            item('mollets-debout', 3, { reps: 15 }, 20),
            item('planche', 2, { seconds: 30 }, 20),
        ],
    },
    {
        id: 'bas-b',
        title: 'Bas du corps B',
        items: [
            item('squat', 4, { reps: 15 }),
            item('fentes-arriere', 3, { reps: 10 }),
            item('hip-thrust', 4, { reps: 12 }),
            item('souleve-terre-roumain', 3, { reps: 10 }),
            item('hollow-hold', 2, { seconds: 25 }, 20),
        ],
    },
    {
        id: 'base-live',
        title: 'Séance type',
        items: [
            item('jumping-jacks', 1, { seconds: 40 }, 20),
            item('squat', 3, { reps: 12 }),
            item('pompes', 3, { reps: 8 }),
            item('fentes-arriere', 3, { reps: 8 }),
            item('rowing-halteres', 3, { reps: 10 }),
            item('planche', 3, { seconds: 30 }, 20),
            item('crunch', 3, { reps: 12 }),
        ],
    },
    {
        id: 'base-live-b',
        title: 'Séance B',
        items: [
            item('montees-genoux', 1, { seconds: 40 }, 20),
            item('squat-sumo', 3, { reps: 12 }),
            item('pompes-genoux', 3, { reps: 10 }),
            item('pont-fessier', 3, { reps: 15 }),
            item('oiseau-chien', 3, { reps: 8 }),
            item('planche-laterale', 2, { seconds: 25 }, 20),
            item('cobra', 1, { seconds: 30 }, 0),
        ],
    },
    {
        id: 'releve-a',
        title: 'Relève A',
        items: [
            item('mountain-climbers', 3, { seconds: 30 }, 15),
            item('squat-saute', 4, { reps: 10 }, 40),
            item('pompes', 4, { reps: 12 }),
            item('fentes-avant', 3, { reps: 12 }),
            item('developpe-militaire', 3, { reps: 10 }),
            item('hollow-hold', 3, { seconds: 30 }, 20),
            item('burpees', 3, { reps: 8 }, 40),
        ],
    },
    {
        id: 'releve-b',
        title: 'Relève B',
        items: [
            item('jumping-jacks', 2, { seconds: 40 }, 15),
            item('squat-goblet', 4, { reps: 12 }),
            item('pompes-diamant', 4, { reps: 8 }),
            item('hip-thrust', 4, { reps: 12 }),
            item('face-pull', 3, { reps: 12 }),
            item('planche', 3, { seconds: 45 }, 20),
            item('dead-bug', 3, { reps: 10 }),
        ],
    },
    {
        id: 'cime-a',
        title: 'Cime A',
        items: [
            item('burpees', 4, { reps: 10 }, 30),
            item('squat-saute', 4, { reps: 12 }, 30),
            item('pompes', 4, { reps: 15 }),
            item('fentes-laterales-droite', 3, { reps: 10 }),
            item('fentes-laterales-gauche', 3, { reps: 10 }),
            item('traction-assistee', 4, { reps: 8 }),
            item('hollow-hold', 4, { seconds: 35 }, 20),
        ],
    },
    {
        id: 'cime-b',
        title: 'Cime B',
        items: [
            item('mountain-climbers', 4, { seconds: 40 }, 15),
            item('kettlebell-swing', 4, { reps: 15 }, 30),
            item('dips-banc', 4, { reps: 12 }),
            item('souleve-terre-roumain', 4, { reps: 10 }),
            item('elevations-laterales', 3, { reps: 12 }),
            item('planche', 3, { seconds: 50 }, 20),
            item('superman', 3, { seconds: 25 }, 15),
        ],
    },
];

export const workoutsById = Object.fromEntries(
    [...workouts, ...targetedWorkoutList].map((workout) => [workout.id, workout]),
) as Record<string, Workout>;
