import { useProgramRuns } from '@/features/workout/data/programEnrollment';
import { programsById } from '@/features/workout/data/programs';
import { completeWorkoutRemote, fetchMyHistory } from '@/features/workout/trainingApi';
import {
    workoutEstimatedKcal,
    workoutPrescribedSeconds,
    workoutsById,
} from '@/features/workout/data/workouts';
import * as SecureStore from 'expo-secure-store';
import { useMemo, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

const STORAGE_KEY = 'tpm.history';
const DAY_MS = 24 * 60 * 60 * 1000;

export type WorkoutHistoryEntry = {
    id: string;
    completedAt: number;
    workoutId: string;
    workoutTitle: string;
    programId?: string;
    programTitle?: string;
    dayNumber?: number;
    durationSeconds: number;
    exercisesCount: number;
    kcal: number;
};

export type TracedSession = WorkoutHistoryEntry & {
    recordedExact: boolean;
};

type HistoryState = readonly WorkoutHistoryEntry[];

let entries: HistoryState = [];
const listeners = new Set<() => void>();

function emit() {
    listeners.forEach((listener) => listener());
}

function parseEntries(raw: string | null): WorkoutHistoryEntry[] {
    if (!raw) {
        return [];
    }
    try {
        const value = JSON.parse(raw) as WorkoutHistoryEntry[];
        if (!Array.isArray(value)) {
            return [];
        }
        return value.filter(
            (item) =>
                item &&
                typeof item.id === 'string' &&
                typeof item.completedAt === 'number' &&
                typeof item.workoutId === 'string' &&
                typeof item.workoutTitle === 'string',
        );
    } catch {
        return [];
    }
}

async function readRaw(): Promise<string | null> {
    if (Platform.OS === 'web') {
        return globalThis.localStorage?.getItem(STORAGE_KEY) ?? null;
    }
    return SecureStore.getItemAsync(STORAGE_KEY);
}

async function writeRaw(value: string): Promise<void> {
    if (Platform.OS === 'web') {
        globalThis.localStorage?.setItem(STORAGE_KEY, value);
        return;
    }
    await SecureStore.setItemAsync(STORAGE_KEY, value, {
        keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    });
}

function persist() {
    void writeRaw(JSON.stringify(entries));
}

void readRaw().then((raw) => {
    const stored = parseEntries(raw);
    if (stored.length === 0) {
        return;
    }
    entries = stored.sort((a, b) => b.completedAt - a.completedAt);
    emit();
});

export function subscribeWorkoutHistory(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function getWorkoutHistory(): HistoryState {
    return entries;
}

export function recordWorkoutHistory(
    input: Omit<WorkoutHistoryEntry, 'id' | 'completedAt'> & { completedAt?: number },
) {
    const completedAt = input.completedAt ?? Date.now();
    const nextEntry: WorkoutHistoryEntry = {
        ...input,
        completedAt,
        id: `${completedAt}-${Math.random().toString(36).slice(2, 8)}`,
    };
    entries = [nextEntry, ...entries].slice(0, 200);
    persist();
    emit();

    void completeWorkoutRemote({
        workout_id: input.workoutId,
        workout_title: input.workoutTitle,
        program_id: input.programId,
        day_number: input.dayNumber,
        actual_duration: Math.max(0, Math.round(input.durationSeconds)),
        calories_burned: Math.max(0, Math.round(input.kcal)),
        exercises_count: Math.max(0, input.exercisesCount),
    }).catch(() => undefined);
}

export async function syncWorkoutHistoryFromApi(): Promise<void> {
    const remote = await fetchMyHistory(100, 0);
    if (!Array.isArray(remote) || remote.length === 0) {
        return;
    }
    const mapped: WorkoutHistoryEntry[] = remote.map((item) => ({
        id: item.id,
        completedAt: Date.parse(item.completed_at) || Date.now(),
        workoutId: item.workout_id,
        workoutTitle: item.workout_title,
        programId: item.program_id ?? undefined,
        programTitle: item.program_id ? programsById[item.program_id]?.title : undefined,
        dayNumber: item.day_number ?? undefined,
        durationSeconds: item.actual_duration,
        exercisesCount: item.exercises_count,
        kcal: item.calories_burned ?? 0,
    }));

    const existingIds = new Set(mapped.map((m) => m.id));
    const localOnly = entries.filter((e) => !existingIds.has(e.id));
    entries = [...mapped, ...localOnly]
        .sort((a, b) => b.completedAt - a.completedAt)
        .slice(0, 200);
    persist();
    emit();
}

export function useWorkoutHistory(): HistoryState {
    return useSyncExternalStore(subscribeWorkoutHistory, getWorkoutHistory, getWorkoutHistory);
}

export function dayKeyFromDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function useAllTracedSessions(): TracedSession[] {
    const recordedHistory = useWorkoutHistory();
    const programRuns = useProgramRuns();

    return useMemo(() => {
        const now = new Date();
        const todayMidday = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate(),
            12,
            0,
            0,
        ).getTime();

        const merged: TracedSession[] = recordedHistory.map((entry) => ({
            ...entry,
            recordedExact: true,
        }));

        const seenProgramDays = new Set<string>();
        for (const entry of recordedHistory) {
            if (entry.programId && entry.dayNumber !== undefined) {
                seenProgramDays.add(`${entry.programId}:${entry.dayNumber}`);
            }
        }

        for (const run of programRuns) {
            if (run.completedSessions <= 0) {
                continue;
            }
            const program = programsById[run.programId];
            if (!program) {
                continue;
            }
            const slots = program.schedule.filter(
                (slot) => slot.kind === 'workout' && slot.workoutId,
            );
            const completedCount = Math.min(run.completedSessions, slots.length);

            for (let idx = 0; idx < completedCount; idx += 1) {
                const slot = slots[idx];
                if (!slot?.workoutId) {
                    continue;
                }
                const key = `${program.id}:${slot.day}`;
                if (seenProgramDays.has(key)) {
                    continue;
                }
                const workout = workoutsById[slot.workoutId];
                if (!workout) {
                    continue;
                }
                const daysAgo = completedCount - 1 - idx;
                merged.push({
                    id: `program-run-${program.id}-${slot.day}`,
                    completedAt: todayMidday - daysAgo * DAY_MS,
                    workoutId: workout.id,
                    workoutTitle: workout.title,
                    programId: program.id,
                    programTitle: program.title,
                    dayNumber: slot.day,
                    durationSeconds: workoutPrescribedSeconds(workout),
                    exercisesCount: workout.items.length,
                    kcal: workoutEstimatedKcal(workout),
                    recordedExact: false,
                });
            }
        }

        return merged.sort((a, b) => b.completedAt - a.completedAt);
    }, [programRuns, recordedHistory]);
}

export function computeStreaks(sessions: readonly TracedSession[]): {
    currentStreak: number;
    bestStreak: number;
    activeDays: Set<string>;
} {
    const activeDays = new Set<string>();
    for (const s of sessions) {
        activeDays.add(dayKeyFromDate(new Date(s.completedAt)));
    }
    if (activeDays.size === 0) {
        return { currentStreak: 0, bestStreak: 0, activeDays };
    }

    const sortedTimestamps = Array.from(activeDays)
        .map((key) => {
            const [y, m, d] = key.split('-').map(Number);
            return new Date(y, m - 1, d).getTime();
        })
        .sort((a, b) => a - b);

    let bestStreak = 1;
    let run = 1;
    for (let i = 1; i < sortedTimestamps.length; i += 1) {
        if (Math.round((sortedTimestamps[i] - sortedTimestamps[i - 1]) / DAY_MS) === 1) {
            run += 1;
            if (run > bestStreak) {
                bestStreak = run;
            }
        } else {
            run = 1;
        }
    }

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterdayStart = todayStart - DAY_MS;

    let cursor = activeDays.has(dayKeyFromDate(new Date(todayStart)))
        ? todayStart
        : activeDays.has(dayKeyFromDate(new Date(yesterdayStart)))
          ? yesterdayStart
          : -1;

    let currentStreak = 0;
    while (cursor > 0 && activeDays.has(dayKeyFromDate(new Date(cursor)))) {
        currentStreak += 1;
        cursor -= DAY_MS;
    }

    return { currentStreak, bestStreak, activeDays };
}
