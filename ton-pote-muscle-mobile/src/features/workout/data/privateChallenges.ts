import {
    createPrivateChallengeRemote,
    deletePrivateChallengeRemote,
    joinPrivateChallengeByCodeRemote,
    type ApiChallenge,
} from '@/features/workout/challengesApi';
import { defis } from '@/features/workout/constants/images';
import {
    getActiveChallengeId,
    joinChallenge,
    leaveChallenge,
    setActiveChallengeId,
} from '@/features/workout/data/challengeEnrollment';
import {
    challengeById,
    challengeSeasons,
    type ChallengeSeason,
} from '@/features/workout/data/challenges';
import { programsById } from '@/features/workout/data/programs';
import { ApiError } from '@/lib/api';
import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

const LEGACY_STORAGE_KEY = 'tpm.private.challenges';
const STORAGE_KEY = 'tpm.private.challenges.v2';

export type PrivateChallenge = ChallengeSeason & {
    isPrivate: true;
    inviteCode: string;
    periodWeeks: number;
    createdByMe?: boolean;
};

let privateList: PrivateChallenge[] = [];
const listeners = new Set<() => void>();

function emit() {
    listeners.forEach((listener) => listener());
}

export function subscribePrivateChallenges(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function getPrivateChallenges(): PrivateChallenge[] {
    return privateList;
}

export function usePrivateChallenges(): PrivateChallenge[] {
    return useSyncExternalStore(
        subscribePrivateChallenges,
        getPrivateChallenges,
        getPrivateChallenges,
    );
}

export function usePrivateChallengeForProgram(programId?: string): PrivateChallenge | undefined {
    const list = usePrivateChallenges();
    if (!programId) {
        return undefined;
    }
    return list.find((item) => item.programId === programId);
}

function pad(n: number): string {
    return String(n).padStart(2, '0');
}

export function formatIsoDate(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function nextMondayDate(from = new Date()): Date {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    const day = d.getDay();
    const add = day === 0 ? 1 : 8 - day;
    d.setDate(d.getDate() + add);
    return d;
}

function addDaysIso(iso: string, days: number): string {
    const d = new Date(`${iso}T00:00:00`);
    d.setDate(d.getDate() + days);
    return formatIsoDate(d);
}

function generateCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'TPM-';
    for (let i = 0; i < 4; i += 1) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
}

function registerSeason(item: PrivateChallenge) {
    challengeById[item.id] = item;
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
    void writeRaw(JSON.stringify(privateList));
}

void (async () => {
    if (Platform.OS === 'web') {
        globalThis.localStorage?.removeItem(LEGACY_STORAGE_KEY);
    } else {
        await SecureStore.deleteItemAsync(LEGACY_STORAGE_KEY).catch(() => undefined);
    }
    const raw = await readRaw();
    if (!raw) {
        return;
    }
    try {
        const parsed = JSON.parse(raw) as PrivateChallenge[];
        if (!Array.isArray(parsed)) {
            return;
        }
        privateList = parsed.filter((c) => c && typeof c.id === 'string' && typeof c.programId === 'string');
        for (const item of privateList) {
            registerSeason(item);
            joinChallenge(item.id);
        }
        emit();
    } catch {
        // Ignorer si corrompu
    }
})();

export function clearPrivateChallenges() {
    for (const item of privateList) {
        delete challengeById[item.id];
    }
    privateList = [];
    if (Platform.OS === 'web') {
        globalThis.localStorage?.removeItem(STORAGE_KEY);
        globalThis.localStorage?.removeItem(LEGACY_STORAGE_KEY);
    } else {
        void SecureStore.deleteItemAsync(STORAGE_KEY).catch(() => undefined);
        void SecureStore.deleteItemAsync(LEGACY_STORAGE_KEY).catch(() => undefined);
    }
    emit();
}

export function isCreatedPrivateChallenge(season: ChallengeSeason): season is PrivateChallenge {
    return 'isPrivate' in season && (season as PrivateChallenge).isPrivate === true && (season as PrivateChallenge).createdByMe === true;
}

export function deletePrivateChallenge(id: string): boolean {
    const existing = privateList.find((c) => c.id === id);
    if (!existing) {
        return false;
    }
    privateList = privateList.filter((c) => c.id !== id);
    delete challengeById[id];
    leaveChallenge(id);
    if (getActiveChallengeId() === id && challengeSeasons[0]) {
        setActiveChallengeId(challengeSeasons[0].id);
    }
    persist();
    emit();
    if (!id.startsWith('priv-')) {
        void deletePrivateChallengeRemote(id).catch(() => undefined);
    }
    return true;
}

function mapApiToPrivateChallenge(
    remote: ApiChallenge,
    createdByMeFallback: boolean,
): PrivateChallenge {
    const program = programsById[remote.program_id];
    const inviteCode = remote.invite_code ?? generateCode();
    return {
        id: remote.id,
        title: remote.title,
        description: remote.description,
        palier: (remote.palier as ChallengeSeason['palier']) || 'base',
        programId: remote.program_id,
        startsOn: remote.starts_on,
        endsOn: remote.ends_on,
        image: program?.image ?? defis.defis1,
        joinedCount: remote.joined_count || 1,
        open: true,
        isPrivate: true,
        inviteCode,
        periodWeeks: remote.period_weeks,
        createdByMe: remote.created_by_me ?? createdByMeFallback,
    };
}

function savePrivateChallenge(item: PrivateChallenge): PrivateChallenge {
    privateList = [
        item,
        ...privateList.filter(
            (existing) => existing.id !== item.id && existing.inviteCode !== item.inviteCode,
        ),
    ];
    registerSeason(item);
    joinChallenge(item.id);
    setActiveChallengeId(item.id);
    persist();
    emit();
    return item;
}

export async function createPrivateChallengeAsync(input: {
    programId: string;
    startsOn: string;
    title?: string;
}): Promise<PrivateChallenge> {
    const program = programsById[input.programId];
    const days = program?.days ?? 28;
    const customTitle = input.title?.trim();
    const resolvedTitle =
        customTitle && customTitle.length > 0
            ? customTitle
            : `${program?.title ?? 'Défi privé'} · Amis`;

    try {
        const remote = await createPrivateChallengeRemote({
            programId: input.programId,
            startsOn: input.startsOn,
            days,
            title: resolvedTitle,
        });
        return savePrivateChallenge(mapApiToPrivateChallenge(remote, true));
    } catch {
        return createPrivateChallenge(input);
    }
}

export function createPrivateChallenge(input: {
    programId: string;
    startsOn: string;
    title?: string;
}): PrivateChallenge {
    const program = programsById[input.programId];
    const days = program?.days ?? 28;
    const weeks = Math.max(1, Math.round(days / 7));
    const inviteCode = generateCode();
    const id = `priv-${inviteCode.toLowerCase()}`;
    const endsOn = addDaysIso(input.startsOn, days - 1);
    const customTitle = input.title?.trim();

    const created: PrivateChallenge = {
        id,
        title: customTitle && customTitle.length > 0 ? customTitle : `${program?.title ?? 'Défi privé'} · Amis`,
        description: `Défi privé entre amis sur ${days} jours (${weeks} semaines). Code : ${inviteCode}.`,
        palier: 'base',
        programId: input.programId,
        startsOn: input.startsOn,
        endsOn,
        image: program?.image ?? defis.defis1,
        joinedCount: 1,
        open: true,
        isPrivate: true,
        inviteCode,
        periodWeeks: weeks,
        createdByMe: true,
    };

    return savePrivateChallenge(created);
}

export async function joinPrivateChallengeByCodeAsync(
    rawCode: string,
): Promise<PrivateChallenge | null> {
    const clean = rawCode.trim().toUpperCase();
    if (clean.length < 4) {
        return null;
    }
    const normalized = clean.startsWith('TPM-') ? clean : `TPM-${clean}`;

    try {
        const remote = await joinPrivateChallengeByCodeRemote(normalized);
        return savePrivateChallenge(mapApiToPrivateChallenge(remote, false));
    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }
        return joinPrivateChallengeByCode(normalized);
    }
}

export function joinPrivateChallengeByCode(rawCode: string): PrivateChallenge | null {
    const clean = rawCode.trim().toUpperCase();
    if (clean.length < 4) {
        return null;
    }
    const normalized = clean.startsWith('TPM-') ? clean : `TPM-${clean}`;

    const existing = privateList.find((c) => c.inviteCode === normalized);
    if (existing) {
        registerSeason(existing);
        joinChallenge(existing.id);
        setActiveChallengeId(existing.id);
        return existing;
    }

    const startsOn = formatIsoDate(new Date());
    const endsOn = addDaysIso(startsOn, 4 * 7 - 1);
    const id = `priv-${normalized.toLowerCase()}`;

    const joined: PrivateChallenge = {
        id,
        title: 'Corps complet · Amis',
        description: `Défi privé entre amis rejoint avec le code ${normalized}.`,
        palier: 'base',
        programId: 'full-body',
        startsOn,
        endsOn,
        image: programsById['full-body']?.image ?? defis.defis2,
        joinedCount: 5,
        open: true,
        isPrivate: true,
        inviteCode: normalized,
        periodWeeks: 4,
        createdByMe: false,
    };

    privateList = [joined, ...privateList];
    registerSeason(joined);
    joinChallenge(joined.id);
    setActiveChallengeId(joined.id);
    persist();
    emit();
    return joined;
}
