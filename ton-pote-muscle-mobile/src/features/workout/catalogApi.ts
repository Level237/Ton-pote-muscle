import { api } from '@/lib/api';

export type ApiExercise = {
    id: string;
    title: string;
    description: string | null;
    gif_url: string | null;
    video_url: string | null;
    body_parts: string[];
    target_muscles: string[];
    secondary_muscles: string[];
    equipments: string[];
    instructions: string[];
    is_premium: boolean;
};

export type ApiWorkout = {
    id: string;
    slug: string | null;
    title: string;
    difficulty: string;
    body_part: string | null;
    total_duration: number;
    is_premium: boolean;
    thumbnail_url: string | null;
};

export type ApiWorkoutDetail = ApiWorkout & {
    items: {
        id: string;
        order: number;
        reps: number | null;
        duration: number | null;
        rest_time: number;
        exercise_id: string;
        exercise_title: string | null;
        video_url: string | null;
    }[];
};

export type ApiProgram = {
    id: string;
    slug: string;
    title: string;
    description: string;
    days: number;
    level: string;
    equipment: string;
    thumbnail_url: string | null;
    is_premium: boolean;
    completed_count: number;
};

export type ApiProgramDetail = ApiProgram & {
    schedule: {
        day_number: number;
        kind: string;
        workout_id: string | null;
    }[];
};

export type ApiSearchResponse = {
    programs: ApiProgram[];
    workouts: ApiWorkout[];
    exercises: ApiExercise[];
};

export function fetchExercises(params?: {
    page?: number;
    pageSize?: number;
    bodyPart?: string;
    search?: string;
}) {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.pageSize) query.set('page_size', String(params.pageSize));
    if (params?.bodyPart) query.set('body_part', params.bodyPart);
    if (params?.search) query.set('search', params.search);
    const qs = query.toString();
    return api.get<{ items: ApiExercise[]; total: number }>(`/api/v1/exercises${qs ? `?${qs}` : ''}`, {
        auth: false,
    });
}

export function fetchWorkouts(params?: {
    bodyPart?: string;
    difficulty?: string;
    search?: string;
}) {
    const query = new URLSearchParams();
    if (params?.bodyPart) query.set('body_part', params.bodyPart);
    if (params?.difficulty) query.set('difficulty', params.difficulty);
    if (params?.search) query.set('search', params.search);
    const qs = query.toString();
    return api.get<ApiWorkout[]>(`/workouts${qs ? `?${qs}` : ''}`, { auth: false });
}

export function fetchWorkoutDetail(workoutId: string) {
    return api.get<ApiWorkoutDetail>(`/workouts/${workoutId}`, { auth: false });
}

export function fetchPrograms(params?: { level?: string; search?: string }) {
    const query = new URLSearchParams();
    if (params?.level) query.set('level', params.level);
    if (params?.search) query.set('search', params.search);
    const qs = query.toString();
    return api.get<ApiProgram[]>(`/programs${qs ? `?${qs}` : ''}`, { auth: false });
}

export function fetchProgramDetail(identifier: string) {
    return api.get<ApiProgramDetail>(`/programs/${identifier}`, { auth: false });
}

export function searchCatalog(q: string, signal?: AbortSignal) {
    const qs = new URLSearchParams({ q: q.trim() }).toString();
    return api.get<ApiSearchResponse>(`/search?${qs}`, { auth: false, signal });
}
