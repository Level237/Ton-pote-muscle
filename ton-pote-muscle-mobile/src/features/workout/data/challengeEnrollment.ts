import { joinChallengeRemote, leaveChallengeRemote } from '@/features/workout/challengesApi';
import { useSyncExternalStore } from 'react';

type EnrollmentState = ReadonlySet<string>;

const DEFAULT_CHALLENGE_ID = 'saison-base-hiver-2026';

let joined: EnrollmentState = new Set();
let activeChallengeId = DEFAULT_CHALLENGE_ID;
const listeners = new Set<() => void>();

function emit() {
    listeners.forEach((listener) => listener());
}

export function subscribeChallengeEnrollment(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function getJoinedChallenges(): EnrollmentState {
    return joined;
}

export function getActiveChallengeId(): string {
    return activeChallengeId;
}

export function setActiveChallengeId(id: string) {
    if (!id || activeChallengeId === id) {
        return;
    }
    activeChallengeId = id;
    emit();
}

export function isChallengeJoined(id: string): boolean {
    return joined.has(id);
}

export function joinChallenge(id: string) {
    activeChallengeId = id;
    if (!joined.has(id)) {
        joined = new Set(joined);
        joined.add(id);
    }
    emit();
    if (!id.startsWith('priv-')) {
        void joinChallengeRemote(id).catch(() => undefined);
    }
}

export function leaveChallenge(id: string) {
    if (!joined.has(id)) {
        return;
    }
    joined = new Set(joined);
    joined.delete(id);
    emit();
    if (!id.startsWith('priv-')) {
        void leaveChallengeRemote(id).catch(() => undefined);
    }
}

export function useJoinedChallenges(): EnrollmentState {
    return useSyncExternalStore(subscribeChallengeEnrollment, getJoinedChallenges, getJoinedChallenges);
}

export function useIsChallengeJoined(id: string): boolean {
    return useJoinedChallenges().has(id);
}

export function useActiveChallengeId(): string {
    return useSyncExternalStore(subscribeChallengeEnrollment, getActiveChallengeId, getActiveChallengeId);
}
