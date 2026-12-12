import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

const STORAGE_KEY = 'tpm.account.preferences';

export type WeightUnit = 'kg' | 'lb';

export type AccountPreferences = {
    displayName: string;
    avatarUrl: string;
    soundEffects: boolean;
    voiceCoach: boolean;
    haptics: boolean;
    reminders: boolean;
    weightUnit: WeightUnit;
};

const DEFAULT_PREFERENCES: AccountPreferences = {
    displayName: '',
    avatarUrl: '',
    soundEffects: true,
    voiceCoach: true,
    haptics: true,
    reminders: true,
    weightUnit: 'kg',
};

let currentPreferences: AccountPreferences = DEFAULT_PREFERENCES;
const listeners = new Set<() => void>();

function emit() {
    listeners.forEach((listener) => listener());
}

function parsePreferences(raw: string | null): AccountPreferences {
    if (!raw) {
        return DEFAULT_PREFERENCES;
    }
    try {
        const parsed = JSON.parse(raw) as Partial<AccountPreferences>;
        return {
            displayName: typeof parsed.displayName === 'string' ? parsed.displayName : '',
            avatarUrl: typeof parsed.avatarUrl === 'string' ? parsed.avatarUrl : '',
            soundEffects: typeof parsed.soundEffects === 'boolean' ? parsed.soundEffects : true,
            voiceCoach: typeof parsed.voiceCoach === 'boolean' ? parsed.voiceCoach : true,
            haptics: typeof parsed.haptics === 'boolean' ? parsed.haptics : true,
            reminders: typeof parsed.reminders === 'boolean' ? parsed.reminders : true,
            weightUnit: parsed.weightUnit === 'lb' ? 'lb' : 'kg',
        };
    } catch {
        return DEFAULT_PREFERENCES;
    }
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
    void writeRaw(JSON.stringify(currentPreferences));
}

void readRaw().then((raw) => {
    const stored = parsePreferences(raw);
    currentPreferences = stored;
    emit();
});

export function subscribeAccountPreferences(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function getAccountPreferences(): AccountPreferences {
    return currentPreferences;
}

export function updateAccountPreferences(patch: Partial<AccountPreferences>) {
    currentPreferences = {
        ...currentPreferences,
        ...patch,
    };
    persist();
    emit();
}

export function useAccountPreferences(): AccountPreferences {
    return useSyncExternalStore(
        subscribeAccountPreferences,
        getAccountPreferences,
        getAccountPreferences
    );
}
