export type CharacterAvatar = {
    emoji: string;
    bg: string;
    label: string;
};

export const CHARACTER_AVATARS: readonly CharacterAvatar[] = [
    { emoji: '🦁', bg: '#2B2E12', label: 'Lion' },
    { emoji: '🐺', bg: '#1C2838', label: 'Loup' },
    { emoji: '🦊', bg: '#2A223B', label: 'Renard' },
    { emoji: '🦅', bg: '#1D2F2A', label: 'Aigle' },
    { emoji: '🐻', bg: '#33241B', label: 'Ours' },
    { emoji: '🐯', bg: '#352614', label: 'Tigre' },
    { emoji: '🦍', bg: '#25252B', label: 'Gorille' },
    { emoji: '🦈', bg: '#162A36', label: 'Requin' },
    { emoji: '🐆', bg: '#322A16', label: 'Panthère' },
    { emoji: '🦬', bg: '#2E1F27', label: 'Bison' },
] as const;

export function encodeCharacterAvatar(avatar: Pick<CharacterAvatar, 'emoji' | 'bg'>): string {
    return `avatar:${avatar.emoji}:${avatar.bg}`;
}

export function parseCharacterAvatar(
    value: string | null | undefined,
): { emoji: string; bg: string } | null {
    if (!value || !value.startsWith('avatar:')) {
        return null;
    }
    const parts = value.split(':');
    if (parts.length < 3 || !parts[1]) {
        return null;
    }
    return {
        emoji: parts[1],
        bg: parts[2] || '#1E1E22',
    };
}

export function fallbackCharacterForId(seed: string): { emoji: string; bg: string } {
    let hash = 0;
    for (let i = 0; i < seed.length; i += 1) {
        hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }
    const chosen = CHARACTER_AVATARS[hash % CHARACTER_AVATARS.length];
    return { emoji: chosen.emoji, bg: chosen.bg };
}
