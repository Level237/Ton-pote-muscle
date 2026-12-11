import { getAccountPreferences } from '@/features/account/preferences';
import * as Speech from 'expo-speech';

type SpeakOptions = {
    interrupt?: boolean;
    rate?: number;
    pitch?: number;
    delayMs?: number;
};

let speakSequence = 0;
let pendingTimer: ReturnType<typeof setTimeout> | null = null;

function clearPendingTimer() {
    if (pendingTimer !== null) {
        clearTimeout(pendingTimer);
        pendingTimer = null;
    }
}

export function stopCoach(): void {
    speakSequence += 1;
    clearPendingTimer();
    try {
        void Speech.stop();
    } catch {
        // Ignorer si le moteur TTS est indisponible
    }
}

/**
 * Libère la file TTS 1 seconde avant le 3-2-1 pour qu'aucune phrase
 * précédente ne retarde ou n'avale le décompte.
 */
export function flushCoachForCountdown(): void {
    speakSequence += 1;
    clearPendingTimer();
    try {
        void Speech.isSpeakingAsync().then((speaking) => {
            if (speaking) {
                void Speech.stop();
            }
        });
    } catch {
        // Ignorer si le moteur TTS est indisponible
    }
}

export function speakCountdownDigit(digit: number): void {
    if (!getAccountPreferences().voiceCoach || digit <= 0) {
        return;
    }
    try {
        Speech.speak(String(digit), {
            language: 'fr-FR',
            pitch: 1.06,
            rate: 1.24,
        });
    } catch {
        // Ignorer si le moteur TTS est indisponible
    }
}

export function speakCoach(text: string, options: SpeakOptions = {}): void {
    const clean = text.trim();
    if (!clean || !getAccountPreferences().voiceCoach) {
        return;
    }

    const { interrupt = false, rate = 1.02, pitch = 1.0, delayMs = 0 } = options;
    const seq = ++speakSequence;
    clearPendingTimer();

    const runSpeak = () => {
        if (seq !== speakSequence || !getAccountPreferences().voiceCoach) {
            return;
        }
        try {
            Speech.speak(clean, {
                language: 'fr-FR',
                pitch,
                rate,
            });
        } catch {
            // Ignorer si le moteur TTS est indisponible
        }
    };

    const scheduleSpeak = () => {
        if (delayMs > 0) {
            pendingTimer = setTimeout(() => {
                pendingTimer = null;
                runSpeak();
            }, delayMs);
            return;
        }
        runSpeak();
    };

    if (!interrupt) {
        scheduleSpeak();
        return;
    }

    try {
        void Speech.stop()
            .then(scheduleSpeak)
            .catch(scheduleSpeak);
    } catch {
        scheduleSpeak();
    }
}
