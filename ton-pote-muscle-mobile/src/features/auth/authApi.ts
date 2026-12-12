import { updateAccountPreferences, type WeightUnit } from '@/features/account/preferences';
import { saveSession } from '@/features/auth/session';
import { syncPushTokenWithApi } from '@/features/notifications/localNotifications';
import { syncProgramRunsFromApi } from '@/features/workout/data/programEnrollment';
import { syncWorkoutHistoryFromApi } from '@/features/workout/data/workoutHistory';
import { api, ApiError } from '@/lib/api';

export type ApiUser = {
    id: string;
    email: string;
    display_name: string | null;
    avatar_url: string | null;
    user_name: string | null;
    gender: string | null;
    weight: number | null;
    height_cm: number | null;
    activity_level: string | null;
    motivations: string[];
    main_goal: string | null;
    fitness_level: string | null;
    weight_unit: WeightUnit;
    reminders_enabled: boolean;
    auth_provider: 'email' | 'google';
    is_premium: boolean;
    created_at: string;
};

type TokenResponse = {
    access_token: string;
    token_type: string;
    expires_in_minutes: number;
    user: ApiUser;
};

export type UserProfilePatch = {
    display_name?: string | null;
    avatar_url?: string | null;
    gender?: string | null;
    weight?: number | null;
    height_cm?: number | null;
    activity_level?: string | null;
    motivations?: string[];
    main_goal?: string | null;
    fitness_level?: string | null;
    weight_unit?: WeightUnit;
    reminders_enabled?: boolean;
};

function syncPreferencesFromUser(user: ApiUser) {
    updateAccountPreferences({
        displayName: user.display_name ?? '',
        avatarUrl: user.avatar_url ?? '',
        weightUnit: user.weight_unit === 'lb' ? 'lb' : 'kg',
        reminders: user.reminders_enabled,
    });
}

async function applyAuthResponse(res: TokenResponse): Promise<ApiUser> {
    await saveSession({
        provider: res.user.auth_provider === 'google' ? 'google' : 'email',
        email: res.user.email,
        token: res.access_token,
        expiresInMinutes: res.expires_in_minutes,
    });
    syncPreferencesFromUser(res.user);
    void syncProgramRunsFromApi().catch(() => undefined);
    void syncWorkoutHistoryFromApi().catch(() => undefined);
    void syncPushTokenWithApi().catch(() => undefined);
    return res.user;
}

export function formatAuthError(error: unknown, fallback = 'Connexion impossible pour le moment.'): string {
    if (error instanceof ApiError) {
        return error.message;
    }
    if (error instanceof TypeError) {
        return 'Impossible de joindre le serveur.';
    }
    return fallback;
}

export async function loginWithEmail(email: string, password: string): Promise<ApiUser> {
    const res = await api.post<TokenResponse>(
        '/auth/login',
        { email: email.trim(), password },
        { auth: false },
    );
    return applyAuthResponse(res);
}

export async function registerWithEmail(
    displayName: string,
    email: string,
    password: string,
): Promise<ApiUser> {
    const res = await api.post<TokenResponse>(
        '/auth/register',
        {
            display_name: displayName.trim() || null,
            email: email.trim(),
            password,
        },
        { auth: false },
    );
    return applyAuthResponse(res);
}

export async function forgotPassword(email: string): Promise<void> {
    await api.post<{ message: string }>(
        '/auth/forgot-password',
        { email: email.trim() },
        { auth: false },
    );
}

export async function fetchMe(): Promise<ApiUser> {
    const user = await api.get<ApiUser>('/me');
    syncPreferencesFromUser(user);
    void syncProgramRunsFromApi().catch(() => undefined);
    void syncWorkoutHistoryFromApi().catch(() => undefined);
    void syncPushTokenWithApi().catch(() => undefined);
    return user;
}

export async function updateMe(patch: UserProfilePatch): Promise<ApiUser> {
    const user = await api.patch<ApiUser>('/me', patch);
    syncPreferencesFromUser(user);
    return user;
}
