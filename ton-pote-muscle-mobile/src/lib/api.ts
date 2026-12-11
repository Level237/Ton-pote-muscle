import { clearSession, readSession } from '@/features/auth/session';
import { router } from 'expo-router';

const RAW_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');

export class ApiError extends Error {
    status: number;
    payload: unknown;

    constructor(status: number, message: string, payload?: unknown) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.payload = payload;
    }
}

type RequestOptions = {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    headers?: Record<string, string>;
    auth?: boolean;
    signal?: AbortSignal;
};

function buildUrl(path: string): string {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    return `${API_BASE_URL}${normalized}`;
}

function extractErrorMessage(payload: unknown, status: number): string {
    if (payload && typeof payload === 'object' && 'detail' in payload) {
        const detail = (payload as { detail: unknown }).detail;
        if (typeof detail === 'string' && detail.trim().length > 0) {
            return detail;
        }
    }
    return `Erreur serveur (${status})`;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { method = 'GET', body, headers = {}, auth = true, signal } = options;

    const requestHeaders: Record<string, string> = {
        Accept: 'application/json',
        ...headers,
    };

    if (body !== undefined && !(body instanceof FormData)) {
        requestHeaders['Content-Type'] = 'application/json';
    }

    if (auth) {
        const session = await readSession();
        if (session?.token) {
            requestHeaders.Authorization = `Bearer ${session.token}`;
        }
    }

    const response = await fetch(buildUrl(path), {
        method,
        headers: requestHeaders,
        body:
            body === undefined
                ? undefined
                : body instanceof FormData
                  ? body
                  : JSON.stringify(body),
        signal,
    });

    const text = await response.text();
    let payload: unknown = null;
    if (text) {
        try {
            payload = JSON.parse(text);
        } catch {
            payload = text;
        }
    }

    if (response.status === 401 && auth) {
        await clearSession();
        router.replace('/(auth)');
    }

    if (!response.ok) {
        throw new ApiError(response.status, extractErrorMessage(payload, response.status), payload);
    }

    return payload as T;
}

export const api = {
    get: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
        apiRequest<T>(path, { ...options, method: 'GET' }),
    post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
        apiRequest<T>(path, { ...options, method: 'POST', body }),
    patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
        apiRequest<T>(path, { ...options, method: 'PATCH', body }),
    delete: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
        apiRequest<T>(path, { ...options, method: 'DELETE' }),
};

export type HealthResponse = {
    status: 'ok' | 'degraded';
    database: 'ok' | 'unavailable';
    environment: string;
};

export function checkApiHealth() {
    return api.get<HealthResponse>('/health', { auth: false });
}
