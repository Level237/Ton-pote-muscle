import { api } from '@/lib/api';

export type ApiProgramRun = {
    program_id: string;
    completed_sessions: number;
    total_sessions?: number;
    progress_percent?: number;
    enrolled_at: string;
};

export type ApiWorkoutLog = {
    id: string;
    workout_id: string;
    workout_title: string;
    program_id: string | null;
    day_number: number | null;
    completed_at: string;
    actual_duration: number;
    calories_burned: number | null;
    exercises_count: number;
    difficulty_feedback: number;
};

export type ApiReportSummary = {
    total_sessions: number;
    total_minutes: number;
    total_kcal: number;
    streak_days: number;
};

export type WorkoutCompletePayload = {
    workout_id: string;
    workout_title?: string;
    program_id?: string;
    day_number?: number;
    actual_duration: number;
    calories_burned?: number;
    exercises_count?: number;
    difficulty_feedback?: number;
    user_notes?: string;
};

export function joinProgramRemote(programId: string) {
    return api.post<ApiProgramRun>(`/programs/${encodeURIComponent(programId)}/join`);
}

export function fetchMyPrograms() {
    return api.get<ApiProgramRun[]>('/me/programs');
}

export function completeWorkoutRemote(payload: WorkoutCompletePayload) {
    return api.post<ApiWorkoutLog>('/workouts/complete', payload);
}

export function fetchMyHistory(limit = 50, offset = 0) {
    return api.get<ApiWorkoutLog[]>(`/me/history?limit=${limit}&offset=${offset}`);
}

export function fetchMyReport() {
    return api.get<ApiReportSummary>('/me/report');
}
