import { leagueTier, type LeagueTierMeta } from '@/features/workout/data/leagues';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export type LeagueTierKey = 'bronze' | 'argent' | 'or' | 'obsidienne' | 'unique';

const STORAGE_KEY = 'tpm.league.seen.v1';

const TIER_RANK: Record<LeagueTierKey, number> = {
    unique: 0,
    bronze: 1,
    argent: 2,
    or: 3,
    obsidienne: 4,
};

let cache: Record<string, LeagueTierKey> | null = null;

export function normalizeTierKey(raw: string | null | undefined): LeagueTierKey | null {
    if (!raw) {
        return null;
    }
    const clean = raw.trim().toLowerCase();
    if (
        clean === 'bronze' ||
        clean === 'argent' ||
        clean === 'or' ||
        clean === 'obsidienne' ||
        clean === 'unique'
    ) {
        return clean;
    }
    return null;
}

export function leagueTierFromKey(key: LeagueTierKey): LeagueTierMeta {
    switch (key) {
        case 'obsidienne':
            return leagueTier(1, 4);
        case 'or':
            return leagueTier(2, 4);
        case 'argent':
            return leagueTier(3, 4);
        case 'bronze':
            return leagueTier(4, 4);
        case 'unique':
        default:
            return leagueTier(1, 1);
    }
}

async function readMap(): Promise<Record<string, LeagueTierKey>> {
    if (cache) {
        return cache;
    }
    try {
        const raw =
            Platform.OS === 'web'
                ? (globalThis.localStorage?.getItem(STORAGE_KEY) ?? null)
                : await SecureStore.getItemAsync(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw) as Record<string, LeagueTierKey>;
            if (parsed && typeof parsed === 'object') {
                cache = parsed;
                return cache;
            }
        }
    } catch {
        // ignore storage errors
    }
    cache = {};
    return cache;
}

async function writeMap(next: Record<string, LeagueTierKey>): Promise<void> {
    cache = next;
    const raw = JSON.stringify(next);
    try {
        if (Platform.OS === 'web') {
            globalThis.localStorage?.setItem(STORAGE_KEY, raw);
            return;
        }
        await SecureStore.setItemAsync(STORAGE_KEY, raw, {
            keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
        });
    } catch {
        // ignore storage errors
    }
}

export type LeagueTransitionEvent =
    | { kind: 'welcome'; toTier: 'bronze' }
    | { kind: 'upgrade'; fromTier: LeagueTierKey; toTier: LeagueTierKey }
    | { kind: 'demotion'; fromTier: LeagueTierKey; toTier: LeagueTierKey };

export async function checkAndRecordLeagueUpgrade(
    challengeId: string,
    rawTier: string | null | undefined,
): Promise<LeagueTransitionEvent | null> {
    const current = normalizeTierKey(rawTier);
    if (!current || current === 'unique') {
        return null;
    }

    const seen = await readMap();
    const previous = seen[challengeId];

    if (!previous) {
        await writeMap({ ...seen, [challengeId]: current });
        if (current === 'bronze') {
            return { kind: 'welcome', toTier: 'bronze' };
        }
        return { kind: 'upgrade', fromTier: 'bronze', toTier: current };
    }

    if (TIER_RANK[current] > TIER_RANK[previous]) {
        await writeMap({ ...seen, [challengeId]: current });
        return { kind: 'upgrade', fromTier: previous, toTier: current };
    }

    if (TIER_RANK[current] < TIER_RANK[previous]) {
        await writeMap({ ...seen, [challengeId]: current });
        return { kind: 'demotion', fromTier: previous, toTier: current };
    }

    return null;
}
