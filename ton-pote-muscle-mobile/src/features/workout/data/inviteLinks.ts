const DEFAULT_INVITE_BASE = 'tonpotemuscle://join';

export function normalizeInviteCode(raw: string): string {
    const clean = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (!clean) {
        return '';
    }
    return clean.startsWith('TPM-') ? clean : `TPM-${clean}`;
}

export function buildPrivateInviteUrl(inviteCode: string): string {
    const base = (process.env.EXPO_PUBLIC_INVITE_BASE_URL || DEFAULT_INVITE_BASE)
        .trim()
        .replace(/\/+$/, '');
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
