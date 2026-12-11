import { programmes } from '@/features/workout/constants/images';
import { workoutsById, workoutPrescribedSeconds } from '@/features/workout/data/workouts';

export type ProgramLevel = 'beginner' | 'intermediate' | 'advanced';

export type ProgramSlot = {
    day: number;
    kind: 'workout' | 'rest';
    workoutId?: string;
};

export type Program = {
    id: string;
    title: string;
    description: string;
    days: 14 | 21 | 28;
    level: ProgramLevel;
    equipment: 'bodyweight' | 'mixed';
    image?: (typeof programmes)['program1'];
    completedCount?: number;
    /** Solo : séances à enchaîner. Défi : calendrier avec repos. */
    schedule: ProgramSlot[];
};

const WEEK = [true, false, true, false, true, true, false] as const;

/** Séances libres, sans jour de repos : on les enchaîne quand on veut. */
function sessionPlan(count: number, rotation: string[]): ProgramSlot[] {
    return Array.from({ length: count }, (_, index) => ({
        day: index + 1,
        kind: 'workout' as const,
        workoutId: rotation[index % rotation.length],
    }));
}

function schedule(days: 14 | 21 | 28, rotation: string[]): ProgramSlot[] {
    const slots: ProgramSlot[] = [];
    let workoutIndex = 0;

    for (let day = 1; day <= days; day += 1) {
        const train = WEEK[(day - 1) % 7];
        if (!train) {
            slots.push({ day, kind: 'rest' });
            continue;
        }

        slots.push({
            day,
            kind: 'workout',
            workoutId: rotation[workoutIndex % rotation.length],
        });
        workoutIndex += 1;
    }

    return slots;
}

export const programs: Program[] = [
    {
        id: 'solo-14-reprise',
        title: 'Reprise 14 jours',
        description: 'Poids du corps. Tu enchaînes les séances quand tu veux.',
        days: 14,
        level: 'beginner',
        equipment: 'bodyweight',
        image: programmes.program1,
        completedCount: 186,
        schedule: sessionPlan(8, ['reprise-a', 'reprise-b']),
    },
    {
        id: 'solo-21-complet',
        title: 'Corps complet 21 jours',
        description: 'Full body, un cran au-dessus. Tu poses l’habitude à ton rythme.',
        days: 21,
        level: 'intermediate',
        equipment: 'bodyweight',
        image: programmes.program2,
        completedCount: 94,
        schedule: sessionPlan(12, ['full-a', 'full-b', 'full-c']),
    },
    {
        id: 'solo-28-bas',
        title: 'Bas du corps 28 jours',
        description: 'Jambes et fessiers. Haltères utiles, pas obligatoires partout.',
        days: 28,
        level: 'intermediate',
        equipment: 'mixed',
        image: programmes.program3,
        completedCount: 41,
        schedule: sessionPlan(16, ['bas-a', 'bas-b', 'full-c', 'bas-a']),
    },
    {
        id: 'challenge-base-21',
        title: 'Palier Base',
        description: 'Même calendrier pour toute la cohorte. Lives valides pour le classement.',
        days: 21,
        level: 'beginner',
        equipment: 'mixed',
        schedule: schedule('21', ['base-live', 'base-live-b', 'full-a']),
    },
    {
        id: 'challenge-releve-21',
        title: 'Palier Relève',
        description: 'Plus de volume, sauts et holds plus longs. Réservé au top 5 éligible Base.',
        days: 21,
        level: 'advanced',
        equipment: 'mixed',
        schedule: schedule('21', ['releve-a', 'releve-b']),
    },
    {
        id: 'challenge-cime-28',
        title: 'Palier Cime',
        description: 'Quatre semaines denses. Le programme change : ce n’est plus une ligue cosmétique.',
        days: 28,
        level: 'advanced',
        equipment: 'mixed',
        schedule: schedule('28', ['cime-a', 'cime-b', 'releve-a']),
    },
];

export const programsById = Object.fromEntries(programs.map((program) => [program.id, program])) as Record<
    string,
    Program
>;

export const soloPrograms = programs.filter((program) => program.id.startsWith('solo-'));
export const challengePrograms = programs.filter((program) => program.id.startsWith('challenge-'));

export function programWorkoutCount(program: Program): number {
    return program.schedule.filter((slot) => slot.kind === 'workout').length;
}

export function firstWorkoutSlot(program: Program): ProgramSlot | undefined {
    return program.schedule.find((slot) => slot.kind === 'workout' && Boolean(slot.workoutId));
}

export function programSessionMinutes(program: Program): number {
    const sessions = program.schedule
        .map((slot) => (slot.workoutId ? workoutsById[slot.workoutId] : undefined))
        .filter(Boolean);

    if (sessions.length === 0) {
        return 0;
    }

    const avg = sessions.reduce((sum, workout) => sum + workoutPrescribedSeconds(workout!), 0) / sessions.length;
    return Math.round(avg / 60);
}
