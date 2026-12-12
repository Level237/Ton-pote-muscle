import { assignLeagues, type LeagueMember } from './leagues';

export const CURRENT_USER_ID = 'me';

const FIRST_NAMES = [
    'Awa', 'Karim', 'Léa', 'Moussa', 'Nina', 'Ibrahim', 'Chloé', 'Omar', 'Sarah', 'Yann',
    'Fatou', 'Hugo', 'Amina', 'Louis', 'Nadia', 'Mehdi', 'Inès', 'David', 'Salma', 'Jules',
    'Khadija', 'Noah', 'Rania', 'Paul', 'Maya', 'Adam', 'Lina', 'Ethan', 'Sofia', 'Yanis',
    'Camille', 'Malik', 'Emma', 'Sami', 'Jade', 'Rayan', 'Clara', 'Bilal', 'Eva', 'Anis',
    'Lucie', 'Tariq', 'Zoé', 'Ismaël', 'Manon', 'Nabil', 'Alice', 'Idriss', 'Louise', 'Farid',
    'Inaya', 'Thomas', 'Aïcha', 'Maxime', 'Hana', 'Antoine', 'Yasmine', 'Nathan', 'Salimata', 'Léo',
    'Mariam', 'Gabriel', 'Dina', 'Alexandre', 'Kenza', 'Raphaël', 'Binta', 'Mathis', 'Selma', 'Eliott',
] as const;

const CHARACTER_EMOJIS = [
    '🦊', '🐻', '🐯', '🐺', '🦅', '🦍', '🐼', '🐨', '🦄', '🐉',
    '🦖', '🦈', '🦉', '🐝', '🐙', '🦬', '🐆', '🦩', '🦝', '🐸',
    '🐧', '🦌', '🐊', '🦏', '🦘', '🦜', '🦔', '🦦', '🦥', '🦫',
] as const;

const AVATAR_TONES = [
    '#2A223B', '#1D2F2A', '#33241B', '#1C2838', '#331F2B', '#282B1B',
] as const;

function fakeMember(index: number): LeagueMember {
    const inactive = index >= 48;
    const band = index < 18 ? 2 : index < 48 ? 1 : 0;
    const jitter = (index * 17) % 11;

    const seasonPoints = inactive
        ? 8 + (index % 6)
        : band === 2
          ? 180 - index * 3 + jitter
          : 110 - (index - 18) * 2 + jitter;
    const weekPoints = inactive ? 0 : band === 2 ? 36 - (index % 8) : 18 - (index % 9);
    const weekLives = inactive ? 0 : band === 2 ? 4 - (index % 2) : 2 - (index % 2);

    return {
        id: `fake-${index + 1}`,
        displayName: FIRST_NAMES[index] ?? `Athlète ${index + 1}`,
        isCurrentUser: false,
        seasonPoints: Math.max(0, seasonPoints),
        weekPoints: Math.max(0, weekPoints),
        weekLives: Math.max(0, weekLives),
        inactive,
        avatarEmoji: CHARACTER_EMOJIS[index % CHARACTER_EMOJIS.length],
        avatarBg: AVATAR_TONES[index % AVATAR_TONES.length],
    };
}

const currentUser: LeagueMember = {
    id: CURRENT_USER_ID,
    displayName: 'Toi',
    isCurrentUser: true,
    seasonPoints: 172,
    weekPoints: 34,
    weekLives: 4,
    inactive: false,
    avatarEmoji: '🦁',
    avatarBg: '#2B2E12',
};

export const winterChallengeMembers: LeagueMember[] = [
    currentUser,
    ...FIRST_NAMES.map((_, index) => fakeMember(index)),
];

export const winterLeagueBoard = assignLeagues(winterChallengeMembers);

const privateFriendMembers: LeagueMember[] = [
    currentUser,
    {
        id: 'friend-karim',
        displayName: 'Karim',
        isCurrentUser: false,
        seasonPoints: 184,
        weekPoints: 36,
        weekLives: 4,
        inactive: false,
        avatarEmoji: '🐺',
        avatarBg: '#1C2838',
    },
    {
        id: 'friend-awa',
        displayName: 'Awa',
        isCurrentUser: false,
        seasonPoints: 162,
        weekPoints: 28,
        weekLives: 3,
        inactive: false,
        avatarEmoji: '🦊',
        avatarBg: '#2A223B',
    },
    {
        id: 'friend-lea',
        displayName: 'Léa',
        isCurrentUser: false,
        seasonPoints: 140,
        weekPoints: 22,
        weekLives: 2,
        inactive: false,
        avatarEmoji: '🦅',
        avatarBg: '#1D2F2A',
    },
    {
        id: 'friend-moussa',
        displayName: 'Moussa',
        isCurrentUser: false,
        seasonPoints: 96,
        weekPoints: 0,
        weekLives: 0,
        inactive: true,
        avatarEmoji: '🐻',
        avatarBg: '#33241B',
    },
];

export function boardForChallenge(seasonId: string) {
    if (seasonId === 'saison-base-hiver-2026') {
        return winterLeagueBoard;
    }
    if (seasonId.startsWith('priv-')) {
        return [
            {
                division: 1,
                label: 'Ligue Unique',
                members: [currentUser],
            },
        ];
    }

    return [] as typeof winterLeagueBoard;
}
