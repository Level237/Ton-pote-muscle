import { api } from '@/lib/api';

export type ApiChallenge = {
    id: string;
    slug: string | null;
    title: string;
    description: string;
    palier: string;
    program_id: string;
    thumbnail_url?: string | null;
    starts_on: string;
    ends_on: string;
    is_private: boolean;
    invite_code: string | null;
    period_weeks: number;
    created_by_me: boolean;
    joined_count: number;
    done_count?: number;
    total_sessions?: number;
    progress_percent?: number;
};

export type ApiBoardMember = {
    user_id: string;
    display_name: string;
    avatar_url?: string | null;
    points: number;
    sessions_done: number;
    rank: number;
    inactive?: boolean;
    is_current_user: boolean;
};

export type ApiBoardDivision = {
    division: number;
    tier_key?: string;
    label: string;
    members: ApiBoardMember[];
};

export type ApiChallengeBoard = {
    challenge_id: string;
    is_private: boolean;
    division_label: string;
    my_league_tier?: string | null;
    my_rank?: number | null;
    my_points?: number;
    my_division_size?: number;
    divisions?: ApiBoardDivision[];
    members: ApiBoardMember[];
};

export function fetchChallenges() {
    return api.get<ApiChallenge[]>('/challenges');
}

export function fetchMyChallenges() {
    return api.get<ApiChallenge[]>('/me/challenges');
}

export function joinChallengeRemote(identifier: string) {
    return api.post<ApiChallenge>(`/challenges/${encodeURIComponent(identifier)}/join`);
}

export function leaveChallengeRemote(identifier: string) {
    return api.delete<void>(`/challenges/${encodeURIComponent(identifier)}/leave`);
}

export function createPrivateChallengeRemote(input: {
    programId: string;
    startsOn: string;
    days: number;
    title?: string;
}) {
    return api.post<ApiChallenge>('/private-challenges', {
        program_id: input.programId,
        starts_on: input.startsOn,
        days: input.days,
        title: input.title,
    });
}

export function joinPrivateChallengeByCodeRemote(code: string) {
    return api.post<ApiChallenge>('/private-challenges/join', { code: code.trim() });
}

export function deletePrivateChallengeRemote(challengeId: string) {
    return api.delete<void>(`/private-challenges/${encodeURIComponent(challengeId)}`);
}

export function fetchChallengeBoard(identifier: string) {
    return api.get<ApiChallengeBoard>(`/challenges/${encodeURIComponent(identifier)}/board`);
}

export type ApiJourneyDay = {
    day_number: number;
    date: string;
    kind: string;
    workout_id: string | null;
    status: 'done' | 'today' | 'missed' | 'upcoming' | 'rest';
};

export type ApiChallengeJourney = {
    challenge_id: string;
    done_count: number;
    total_sessions: number;
    progress_percent?: number;
    current_day: number;
    days: ApiJourneyDay[];
};

export function fetchChallengeJourney(identifier: string) {
    return api.get<ApiChallengeJourney>(`/challenges/${encodeURIComponent(identifier)}/journey`);
}
