import type { ChallengeSeason } from '@/features/workout/data/challenges';
import { programsById } from '@/features/workout/data/programs';
import { workoutsById } from '@/features/workout/data/workouts';

export type NodeStatus = 'done' | 'missed' | 'catchup' | 'today' | 'locked';

export type JourneyNode = {
    id: string;
    dayNumber: number;
    weekIndex: number;
    date: Date;
    dateLabel: string;
    weekdayShort: string;
    kind: 'session' | 'rest';
    workoutId: string;
    workoutTitle: string;
    status: NodeStatus;
};

export type JourneyWeek = {
    weekIndex: number;
    rangeLabel: string;
    state: 'past' | 'current' | 'future';
    doneCount: number;
    missedCount: number;
    nodes: JourneyNode[];
};

export type ChallengeJourney = {
    weeks: JourneyWeek[];
    currentWeekIndex: number;
    totalSessions: number;
    doneCount: number;
    missedCount: number;
    remainingCount: number;
};

const TRAINING_OFFSETS = [0, 2, 4, 5] as const; // Lun, Mer, Ven, Sam
const MONTHS_SHORT = ['jan.', 'fév.', 'mar.', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sep.', 'oct.', 'nov.', 'déc.'];
const WEEKDAYS_SHORT = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

function startOfDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number): Date {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
}

function shortDate(date: Date): string {
    return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
}

function mondayOf(date: Date): Date {
    const d = startOfDay(date);
    const day = d.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    return addDays(d, diff);
}

/**
 * Construit le parcours complet d'une saison, un repère par jour.
 * Lun, Mer, Ven, Sam sont des séances. Les autres jours sont des repos.
 * Règle : passé hors semaine = figé (fait ou manqué), semaine en cours = rattrapable, futur = verrouillé.
 */
export function buildChallengeJourney(
    season: ChallengeSeason,
    now = new Date(),
): ChallengeJourney {
    const today = startOfDay(now);
    const currentMonday = mondayOf(today);
    const currentSunday = addDays(currentMonday, 6);

    const start = startOfDay(new Date(`${season.startsOn}T00:00:00`));
    const end = startOfDay(new Date(`${season.endsOn}T00:00:00`));

    const program = programsById[season.programId];
    const rotation =
        program?.schedule
            .filter((s) => s.kind === 'workout' && s.workoutId)
            .map((s) => s.workoutId as string) ?? ['base-live', 'base-live-b', 'full-a'];

    const weeks: JourneyWeek[] = [];
    let weekStart = mondayOf(start);
    let weekIndex = 1;
    let sessionCursor = 0;
    let currentWeekIndex = 1;

    let totalSessions = 0;
    let doneCount = 0;
    let missedCount = 0;
    let remainingCount = 0;

    while (weekStart <= end) {
        const weekEnd = addDays(weekStart, 6);
        const state: JourneyWeek['state'] =
            weekEnd < currentMonday ? 'past' : weekStart > currentSunday ? 'future' : 'current';

        if (state === 'current') {
            currentWeekIndex = weekIndex;
        }

        const nodes: JourneyNode[] = [];
        let weekDone = 0;
        let weekMissed = 0;

        for (let offset = 0; offset < 7; offset += 1) {
            const date = addDays(weekStart, offset);
            if (date < start || date > end) {
                continue;
            }

            const dayNumber = Math.floor((date.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) + 1;
            const isTraining = (TRAINING_OFFSETS as readonly number[]).includes(offset);

            if (!isTraining) {
                const status: NodeStatus =
                    date.getTime() === today.getTime() ? 'today' : date > today ? 'locked' : 'done';

                nodes.push({
                    id: `${season.id}-w${weekIndex}-d${dayNumber}`,
                    dayNumber,
                    weekIndex,
                    date,
                    dateLabel: shortDate(date),
                    weekdayShort: WEEKDAYS_SHORT[date.getDay()],
                    kind: 'rest',
                    workoutId: '',
                    workoutTitle: 'Repos',
                    status,
                });
                continue;
            }

            const workoutId = rotation[sessionCursor % rotation.length];
            const workoutTitle = workoutsById[workoutId]?.title ?? 'Séance';

            let status: NodeStatus;

            if (date.getTime() === today.getTime()) {
                status = 'today';
            } else if (date > today) {
                status = 'locked';
            } else if (state === 'current') {
                status = offset === 2 ? 'catchup' : 'done';
            } else {
                const isMissed = (weekIndex * 7 + offset * 3) % 11 === 0;
                status = isMissed ? 'missed' : 'done';
            }

            if (status === 'done') {
                doneCount += 1;
                weekDone += 1;
            } else if (status === 'missed') {
                missedCount += 1;
                weekMissed += 1;
            } else {
                remainingCount += 1;
            }

            totalSessions += 1;
            sessionCursor += 1;

            nodes.push({
                id: `${season.id}-w${weekIndex}-d${dayNumber}`,
                dayNumber,
                weekIndex,
                date,
                dateLabel: shortDate(date),
                weekdayShort: WEEKDAYS_SHORT[date.getDay()],
                kind: 'session',
                workoutId,
                workoutTitle,
                status,
            });
        }

        if (nodes.length > 0) {
            const first = nodes[0].date;
            const last = nodes[nodes.length - 1].date;
            weeks.push({
                weekIndex,
                rangeLabel: `${shortDate(first)} – ${shortDate(last)}`,
                state,
                doneCount: weekDone,
                missedCount: weekMissed,
                nodes,
            });
            weekIndex += 1;
        }

        weekStart = addDays(weekStart, 7);
    }

    // Si aujourd'hui est un jour de repos dans la semaine courante, on marque la prochaine séance ouverte ou le rattrapage
    const activeWeek = weeks.find((w) => w.state === 'current');
    if (activeWeek && !activeWeek.nodes.some((n) => n.status === 'today')) {
        const nextUpcoming = activeWeek.nodes.find((n) => n.status === 'locked');
        if (nextUpcoming && nextUpcoming.date <= addDays(today, 1)) {
            // garde locked : on ne joue jamais le futur
        }
    }

    return {
        weeks,
        currentWeekIndex,
        totalSessions,
        doneCount,
        missedCount,
        remainingCount,
    };
}
