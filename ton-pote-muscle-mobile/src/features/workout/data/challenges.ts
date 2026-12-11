import { defis } from '@/features/workout/constants/images';
import { winterChallengeMembers } from '@/features/workout/data/challengeMembers';
import { programSessionMinutes, programWorkoutCount, programsById } from '@/features/workout/data/programs';

export type Palier = 'base' | 'releve' | 'cime';

export type ChallengeSeason = {
    id: string;
    title: string;
    description: string;
    palier: Palier;
    programId: string;
    startsOn: string;
    endsOn: string;
    image: (typeof defis)['defis1'];
    joinedCount: number;
    /** Ouvert à l’inscription. Relève / Cime : mock fermé tant que pas éligible. */
    open: boolean;
};

export const challengeSeasons: ChallengeSeason[] = [
    {
        id: 'saison-base-hiver-2026',
        title: 'Base hiver',
        description: 'Octobre → décembre. Ligues hebdo. Seuls les lives valides paient. Sans séance, tu glisses vers le bas.',
        palier: 'base',
        programId: 'challenge-base-21',
        startsOn: '2026-10-01',
        endsOn: '2026-12-31',
        image: defis.defis1,
        joinedCount: winterChallengeMembers.length,
        open: true,
    },
    {
        id: 'saison-releve-2027',
        title: 'Relève nouvel an',
        description: 'Janvier → mars. Top 5 éligibles de Base hiver. Programme plus dur.',
        palier: 'releve',
        programId: 'challenge-releve-21',
        startsOn: '2027-01-01',
        endsOn: '2027-03-31',
        image: defis.defis2,
        joinedCount: 5,
        open: false,
    },
    {
        id: 'saison-cime-2027',
        title: 'Cime printemps',
        description: 'Avril → juin. Accès après une Relève validée. Volume et intensité au-dessus.',
        palier: 'cime',
        programId: 'challenge-cime-28',
        startsOn: '2027-04-01',
        endsOn: '2027-06-30',
        image: defis.defis3,
        joinedCount: 12,
        open: false,
    },
];

export const challengeById = Object.fromEntries(
    challengeSeasons.map((season) => [season.id, season]),
) as Record<string, ChallengeSeason>;

function monthSpanLabel(startsOn: string, endsOn: string): string {
    const start = new Date(`${startsOn}T00:00:00`);
    const end = new Date(`${endsOn}T00:00:00`);
    const months = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 30.44));
    return `${Math.max(1, months)} mois`;
}

export function challengeDurationLabel(season: ChallengeSeason): string {
    return monthSpanLabel(season.startsOn, season.endsOn);
}

export function challengeMeta(season: ChallengeSeason): string {
    const program = programsById[season.programId];
    return `${challengeDurationLabel(season)} · ${programWorkoutCount(program)} séances · ~${programSessionMinutes(program)} min`;
}

export function challengeWeekIndex(season: ChallengeSeason, now = new Date()): number {
    const start = new Date(`${season.startsOn}T00:00:00`);
    const end = new Date(`${season.endsOn}T00:00:00`);
    const clamped = Math.min(Math.max(now.getTime(), start.getTime()), end.getTime());
    return Math.floor((clamped - start.getTime()) / (7 * 24 * 60 * 60 * 1000)) + 1;
}

export function challengeWeekCount(season: ChallengeSeason): number {
    const start = new Date(`${season.startsOn}T00:00:00`);
    const end = new Date(`${season.endsOn}T00:00:00`);
    return Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (7 * 24 * 60 * 60 * 1000)));
}
