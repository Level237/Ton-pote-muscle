import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const SESSION_KEY = 'tpm.session';
const ONBOARDED_KEY = 'tpm.onboarded';
const DAY_MS = 24 * 60 * 60 * 1000;

export type SessionProvider = 'email' | 'google';

export type LocalSession = {
    token: string;
    provider: SessionProvider;
    email: string | null;
    issuedAt: number;
    expiresAt: number;
};

export type BootTarget = 'dashboard' | 'auth' | 'intro';

let cachedSession: LocalSession | null | undefined;
let cachedOnboarded: boolean | undefined;
let bootTarget: BootTarget | undefined;
let loading: Promise<BootTarget> | null = null;

function createToken(): string {
    const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
    const bytes = new Uint8Array(32);
    if (globalThis.crypto?.getRandomValues) {
        globalThis.crypto.getRandomValues(bytes);
    } else {
        for (let i = 0; i < bytes.length; i += 1) {
            bytes[i] = Math.floor(Math.random() * 256);
        }
    }
    let token = '';
    for (let i = 0; i < bytes.length; i += 1) {
        token += alphabet[bytes[i] % alphabet.length];
    }
    return token;
}

async function readRaw(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
        return globalThis.localStorage?.getItem(key) ?? null;
    }
    return SecureStore.getItemAsync(key);
}

async function writeRaw(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
        globalThis.localStorage?.setItem(key, value);
        return;
    }
    await SecureStore.setItemAsync(key, value, {
        keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    });
}

async function deleteRaw(key: string): Promise<void> {
    if (Platform.OS === 'web') {
        globalThis.localStorage?.removeItem(key);
        return;
    }
    await SecureStore.deleteItemAsync(key);
}

function parseSession(raw: string | null): LocalSession | null {
    if (!raw) {
        return null;
    }
    try {
        const value = JSON.parse(raw) as LocalSession;
        if (!value?.token || typeof value.expiresAt !== 'number') {
            return null;
        }
        if (value.expiresAt <= Date.now()) {
            return null;
        }
        return value;
    } catch {
        return null;
    }
}

export async function readSession(): Promise<LocalSession | null> {
    if (cachedSession !== undefined) {
        if (cachedSession && cachedSession.expiresAt <= Date.now()) {
            cachedSession = null;
            bootTarget = 'auth';
            await deleteRaw(SESSION_KEY);
        }
        return cachedSession;
    }
    const parsed = parseSession(await readRaw(SESSION_KEY));
    if (!parsed) {
        await deleteRaw(SESSION_KEY);
    }
    cachedSession = parsed;
    return parsed;
}

export async function saveSession(input: {
    provider: SessionProvider;
    email?: string | null;
    token?: string;
    expiresInMinutes?: number;
}): Promise<LocalSession> {
    const issuedAt = Date.now();
    const ttlMs = input.expiresInMinutes ? input.expiresInMinutes * 60 * 1000 : DAY_MS;
    const session: LocalSession = {
        token: input.token ?? createToken(),
        provider: input.provider,
        email: input.email?.trim().toLowerCase() || null,
        issuedAt,
        expiresAt: issuedAt + ttlMs,
    };
    await writeRaw(SESSION_KEY, JSON.stringify(session));
    await writeRaw(ONBOARDED_KEY, '1');
    cachedSession = session;
    cachedOnboarded = true;
    bootTarget = 'dashboard';
    return session;
}

export async function clearSession(): Promise<void> {
    await deleteRaw(SESSION_KEY);
    cachedSession = null;
    bootTarget = cachedOnboarded ? 'auth' : 'intro';
}

export async function markOnboarded(): Promise<void> {
    await writeRaw(ONBOARDED_KEY, '1');
    cachedOnboarded = true;
    if (bootTarget === 'intro') {
        bootTarget = 'auth';
    }
}

export function peekBootTarget(): BootTarget | undefined {
    return bootTarget;
}

export function resolveBootTarget(): Promise<BootTarget> {
    if (!loading) {
        loading = (async () => {
            const session = await readSession();
            if (session) {
                bootTarget = 'dashboard';
                return bootTarget;
            }
            if (cachedOnboarded === undefined) {
                cachedOnboarded = (await readRaw(ONBOARDED_KEY)) === '1';
            }
            bootTarget = cachedOnboarded ? 'auth' : 'intro';
            return bootTarget;
        })();
    }
    return loading;
}
