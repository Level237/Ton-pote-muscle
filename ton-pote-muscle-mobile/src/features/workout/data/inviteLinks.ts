import { API_BASE_URL } from '@/lib/api';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const DEFAULT_QR_SCHEME_BASE = 'tonpotemuscle://join';
const PENDING_INVITE_KEY = 'tpm.pending.invite.code';

let memoryPendingCode: string | null = null;

export function normalizeInviteCode(raw: string): string {
    const clean = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (!clean) {
        return '';
    }
    return clean.startsWith('TPM-') ? clean : `TPM-${clean}`;
}

export async function setPendingInviteCode(rawCode: string): Promise<void> {
    const normalized = normalizeInviteCode(rawCode);
    memoryPendingCode = normalized || null;
    if (!normalized) {
        return;
    }
    if (Platform.OS === 'web') {
        globalThis.localStorage?.setItem(PENDING_INVITE_KEY, normalized);
        return;
    }
    await SecureStore.setItemAsync(PENDING_INVITE_KEY, normalized, {
        keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    }).catch(() => undefined);
}

export async function consumePendingInviteCode(): Promise<string | null> {
    let code = memoryPendingCode;
    memoryPendingCode = null;

    if (Platform.OS === 'web') {
        if (!code) {
            code = globalThis.localStorage?.getItem(PENDING_INVITE_KEY) ?? null;
        }
        globalThis.localStorage?.removeItem(PENDING_INVITE_KEY);
        return code;
    }

    if (!code) {
        code = await SecureStore.getItemAsync(PENDING_INVITE_KEY).catch(() => null);
    }
    await SecureStore.deleteItemAsync(PENDING_INVITE_KEY).catch(() => undefined);
    return code;
}

export function buildPrivateQrUrl(inviteCode: string): string {
    const normalized = normalizeInviteCode(inviteCode) || inviteCode.trim().toUpperCase();
    return `${DEFAULT_QR_SCHEME_BASE}/${encodeURIComponent(normalized)}`;
}

export function buildPrivateInviteUrl(inviteCode: string): string {
    const configured = process.env.EXPO_PUBLIC_INVITE_BASE_URL?.trim();
    const base = (configured || `${API_BASE_URL}/join`).replace(/\/+$/, '');
    const normalized = normalizeInviteCode(inviteCode) || inviteCode.trim().toUpperCase();
    return `${base}/${encodeURIComponent(normalized)}`;
}

export function buildPrivateInviteShareMessage(input: {
    title: string;
    inviteCode: string;
    days?: number;
}): string {
    const url = buildPrivateInviteUrl(input.inviteCode);
    const duration = input.days ? ` (${input.days} jours)` : '';
    return `Rejoins mon défi "${input.title}" sur Ton Pote Musclé${duration}.\nCode : ${input.inviteCode}\nLien direct : ${url}`;
}
