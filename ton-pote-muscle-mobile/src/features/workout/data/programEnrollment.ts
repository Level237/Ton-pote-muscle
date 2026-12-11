import { fetchMyPrograms, joinProgramRemote } from '@/features/workout/trainingApi';
import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

const STORAGE_KEY = 'tpm.programs';

export type ProgramRun = {
    programId: string;
    completedSessions: number;
};

type EnrollmentState = readonly ProgramRun[];

let runs: EnrollmentState = [];
const listeners = new Set<() => void>();

function emit() {
    listeners.forEach((listener) => listener());
}

function parseRuns(raw: string | null): ProgramRun[] {
    if (!raw) {
        return [];
    }
    try {
        const value = JSON.parse(raw) as ProgramRun[];
        if (!Array.isArray(value)) {
            return [];
        }
        return value.filter((run) => run && typeof run.programId === 'string' && typeof run.completedSessions === 'number');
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
    void writeRaw(JSON.stringify(runs));
}

void readRaw().then((raw) => {
    const stored = parseRuns(raw);
    if (stored.length === 0) {
        return;
    }
    runs = stored;
    emit();
});

export function subscribeProgramEnrollment(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function getProgramRuns(): EnrollmentState {
    return runs;
}

export function joinProgram(programId: string) {
    if (!programId || runs.some((run) => run.programId === programId)) {
        return;
    }
    runs = [...runs, { programId, completedSessions: 0 }];
    persist();
    emit();
    void joinProgramRemote(programId).catch(() => undefined);
}

export async function syncProgramRunsFromApi(): Promise<void> {
    const remote = await fetchMyPrograms();
    if (!Array.isArray(remote) || remote.length === 0) {
        return;
    }
    const merged = new Map<string, number>();
    for (const run of runs) {
        merged.set(run.programId, run.completedSessions);
    }
    for (const item of remote) {
        const localCount = merged.get(item.program_id) ?? 0;
        merged.set(item.program_id, Math.max(localCount, item.completed_sessions));
    }
    runs = Array.from(merged.entries()).map(([programId, completedSessions]) => ({
        programId,
        completedSessions,
    }));
    persist();
    emit();
}

export function completeProgramSession(programId: string, totalSessions: number) {
    const index = runs.findIndex((run) => run.programId === programId);
    if (index < 0) {
        return;
    }
    const current = runs[index];
    if (current.completedSessions >= totalSessions) {
        return;
    }
    const next = runs.slice();
    next[index] = { ...current, completedSessions: current.completedSessions + 1 };
    runs = next;
    persist();
    emit();
}

export function useIsProgramJoined(programId: string | undefined): boolean {
    const current = useProgramRuns();
    return Boolean(programId && current.some((run) => run.programId === programId));
}

export function useProgramRuns(): EnrollmentState {
    return useSyncExternalStore(subscribeProgramEnrollment, getProgramRuns, getProgramRuns);
}
