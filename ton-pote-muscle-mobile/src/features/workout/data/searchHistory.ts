import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

const STORAGE_KEY = 'tpm.search.history';
const MAX_ITEMS = 8;

type SearchHistoryState = readonly string[];

let items: SearchHistoryState = [];
const listeners = new Set<() => void>();

function emit() {
    listeners.forEach((listener) => listener());
}

function parseHistory(raw: string | null): string[] {
    if (!raw) {
        return [];
    }
    try {
        const value = JSON.parse(raw) as unknown;
        if (!Array.isArray(value)) {
            return [];
        }
        return value.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
    } catch {
        return [];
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
    void writeRaw(JSON.stringify(items));
}

void readRaw().then((raw) => {
    const stored = parseHistory(raw);
    if (stored.length === 0) {
        return;
    }
    items = stored.slice(0, MAX_ITEMS);
    emit();
});

export function subscribeSearchHistory(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function getSearchHistory(): SearchHistoryState {
    return items;
}

export function recordSearchQuery(query: string) {
    const clean = query.trim();
    if (clean.length < 2) {
        return;
    }
    const lower = clean.toLowerCase();
    items = [clean, ...items.filter((entry) => entry.toLowerCase() !== lower)].slice(
        0,
        MAX_ITEMS,
    );
    persist();
    emit();
}

export function removeSearchQuery(query: string) {
    items = items.filter((entry) => entry !== query);
    persist();
    emit();
}

export function clearSearchHistory() {
    items = [];
    persist();
    emit();
}

export function useSearchHistory(): SearchHistoryState {
    return useSyncExternalStore(subscribeSearchHistory, getSearchHistory, getSearchHistory);
}
