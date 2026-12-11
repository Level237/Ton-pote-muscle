export const LEAGUE_MAX = 30;

export type LeagueMember = {
    id: string;
    displayName: string;
    isCurrentUser: boolean;
    seasonPoints: number;
    weekPoints: number;
    weekLives: number;
    /** Aucun live cette semaine → poussé vers le bas au découpage. */
    inactive: boolean;
    avatarEmoji?: string;
    avatarBg?: string;
};

export type LeagueTierMeta = {
    name: string;
    code: string;
    fullName: string;
    accent: string;
    surface: string;
    bevel: string;
    icon: 'diamond-stone' | 'crown' | 'shield-star' | 'medal' | 'shield';
};

export function leagueTier(division: number, totalDivisions: number): LeagueTierMeta {
    if (totalDivisions <= 1) {
        return {
            name: 'Ligue Unique',
            code: 'U1',
            fullName: 'Ligue Unique',
            accent: '#A78BFA',
            surface: '#241B3A',
            bevel: '#150F24',
            icon: 'diamond-stone',
        };
    }

    const tiers: Omit<LeagueTierMeta, 'code' | 'fullName'>[] = [
        {
            name: 'Obsidienne',
            accent: '#A78BFA',
            surface: '#241B3A',
            bevel: '#150F24',
            icon: 'diamond-stone',
        },
        {
            name: 'Or',
            accent: '#FBBF24',
            surface: '#332710',
            bevel: '#1F1708',
            icon: 'crown',
        },
        {
            name: 'Bronze',
            accent: '#E08A5E',
            surface: '#301E15',
            bevel: '#1D110C',
            icon: 'medal',
        },
        {
            name: 'Argent',
            accent: '#94A3B8',
            surface: '#1E2530',
            bevel: '#12171E',
            icon: 'shield-star',
        },
    ];

    const picked = tiers[Math.min(Math.max(division - 1, 0), tiers.length - 1)];
    const code = `D${division}`;

    return {
        ...picked,
        code,
        fullName: `Ligue ${picked.name} ${code}`,
    };
}

export type LeagueDivision = {
    division: number;
    label: string;
    members: LeagueMember[];
};

export function leagueCount(memberCount: number): number {
    if (memberCount <= LEAGUE_MAX) {
        return 1;
    }

    return Math.ceil(memberCount / LEAGUE_MAX);
}

export function leagueSizes(memberCount: number): number[] {
    const count = leagueCount(memberCount);
    const base = Math.floor(memberCount / count);
    const remainder = memberCount % count;

    return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0));
}

export function leagueLabel(division: number, totalDivisions: number): string {
    if (totalDivisions === 1) {
        return 'Ligue unique';
    }

    return `D${division}`;
}

export function promotionCount(leagueSize: number): number {
    if (leagueSize >= 25) {
        return 5;
    }
    if (leagueSize >= 15) {
        return 3;
    }
    return 2;
}

export function compareLeagueStrength(a: LeagueMember, b: LeagueMember): number {
    // Sans live cette semaine → fin de liste → ligue la plus basse (D3 s’il y en a 3).
    if (a.inactive !== b.inactive) {
        return a.inactive ? 1 : -1;
    }
    if (b.seasonPoints !== a.seasonPoints) {
        return b.seasonPoints - a.seasonPoints;
    }
    if (b.weekPoints !== a.weekPoints) {
        return b.weekPoints - a.weekPoints;
    }
    if (b.weekLives !== a.weekLives) {
        return b.weekLives - a.weekLives;
    }
    return a.id.localeCompare(b.id);
}

export function assignLeagues(members: LeagueMember[]): LeagueDivision[] {
    const sorted = [...members].sort(compareLeagueStrength);
    const sizes = leagueSizes(sorted.length);
    const divisions: LeagueDivision[] = [];
    let offset = 0;

    sizes.forEach((size, index) => {
        const division = index + 1;
        divisions.push({
            division,
            label: leagueLabel(division, sizes.length),
            members: sorted.slice(offset, offset + size),
        });
        offset += size;
    });

    return divisions;
}

export function applyWeeklyMovement(divisions: LeagueDivision[]): LeagueDivision[] {
    if (divisions.length <= 1) {
        return divisions;
    }

    const next = divisions.map((league) => ({
        ...league,
        members: [...league.members],
    }));

    for (let index = 0; index < next.length - 1; index += 1) {
        const upper = next[index];
        const lower = next[index + 1];
        const k = Math.min(
            promotionCount(upper.members.length),
            promotionCount(lower.members.length),
            Math.floor(upper.members.length / 3),
            Math.floor(lower.members.length / 3),
        );

        if (k <= 0) {
            continue;
        }

        const descending = upper.members.slice(-k);
        const ascending = lower.members.slice(0, k);
        upper.members = [...upper.members.slice(0, -k), ...ascending].sort(compareLeagueStrength);
        lower.members = [...descending, ...lower.members.slice(k)].sort(compareLeagueStrength);
    }

    return next;
}

function flatten(divisions: LeagueDivision[]): LeagueMember[] {
    return divisions.flatMap((league) => league.members);
}

function relabel(divisions: LeagueDivision[]): LeagueDivision[] {
    return divisions.map((league, index) => ({
        ...league,
        division: index + 1,
        label: leagueLabel(index + 1, divisions.length),
    }));
}

/** Fusion si N ≤ 30, nouveau découpage si le nombre de poules doit changer. */
export function rebalanceIfNeeded(divisions: LeagueDivision[]): LeagueDivision[] {
    const all = flatten(divisions);
    const needed = leagueCount(all.length);

    if (all.length <= LEAGUE_MAX || needed !== divisions.length) {
        return assignLeagues(all);
    }

    const overflow = divisions.some((league) => league.members.length > LEAGUE_MAX + 5);
    if (overflow) {
        return assignLeagues(all);
    }

    return relabel(divisions);
}

export function admitReserved(divisions: LeagueDivision[], reserved: LeagueMember[]): LeagueDivision[] {
    if (reserved.length === 0) {
        return rebalanceIfNeeded(divisions);
    }

    if (divisions.length === 0) {
        return assignLeagues(reserved);
    }

    const next = divisions.map((league) => ({
        ...league,
        members: [...league.members],
    }));
    const lowest = next[next.length - 1];
    lowest.members = [...lowest.members, ...reserved].sort(compareLeagueStrength);

    return rebalanceIfNeeded(next);
}

export function runMondayJob(
    divisions: LeagueDivision[],
    reserved: LeagueMember[] = [],
): LeagueDivision[] {
    return admitReserved(applyWeeklyMovement(divisions), reserved);
}

export function findMemberLeague(divisions: LeagueDivision[], memberId: string) {
    const league = divisions.find((item) => item.members.some((member) => member.id === memberId));
    if (!league) {
        return null;
    }

    return {
        league,
        rank: league.members.findIndex((member) => member.id === memberId) + 1,
    };
}

export type LeagueZone = 'up' | 'down' | 'none';

export function memberZone(rank: number, league: LeagueDivision, totalDivisions: number): LeagueZone {
    if (totalDivisions <= 1) {
        return 'none';
    }

    const k = promotionCount(league.members.length);
    if (rank <= k && league.division > 1) {
        return 'up';
    }
    if (rank > league.members.length - k && league.division < totalDivisions) {
        return 'down';
    }

    return 'none';
}
