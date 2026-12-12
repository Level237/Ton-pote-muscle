import {
    fallbackCharacterForId,
    parseCharacterAvatar,
} from '@/features/account/avatars';
import { fetchChallengeBoard } from '@/features/workout/challengesApi';
import { boardForChallenge, CURRENT_USER_ID } from '@/features/workout/data/challengeMembers';
import type { ChallengeSeason } from '@/features/workout/data/challenges';
import { buildPrivateInviteShareMessage } from '@/features/workout/data/inviteLinks';
import type { LeagueDivision, LeagueMember } from '@/features/workout/data/leagues';
import type { PrivateChallenge } from '@/features/workout/data/privateChallenges';
import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useState } from 'react';
import { Share } from 'react-native';

export const MIN_RANKING_MEMBERS = 6;
export const MIN_PRIVATE_RANKING_MEMBERS = 2;
export const MIN_SESSION_MEMBERS = 2;

export function minRankingMembersFor(season: ChallengeSeason): number {
    return season.isPrivate ? MIN_PRIVATE_RANKING_MEMBERS : MIN_RANKING_MEMBERS;
}

export function shareChallengeSeason(season: ChallengeSeason) {
    void Haptics.selectionAsync();
    const priv = season as Partial<PrivateChallenge>;
    const message =
        priv.isPrivate && priv.inviteCode
            ? buildPrivateInviteShareMessage({
                  title: season.title,
                  inviteCode: priv.inviteCode,
              })
            : `Rejoins le défi « ${season.title} » sur Ton Pote Musclé !`;
    void Share.share({ message }).catch(() => undefined);
}

export function useChallengeBoard(season: ChallengeSeason) {
    const fallbackBoard = useMemo(() => boardForChallenge(season.id), [season.id]);
    const [remoteBoard, setRemoteBoard] = useState<LeagueDivision[] | null>(null);
    const [myMeta, setMyMeta] = useState<{
        tier: string | null;
        rank: number | null;
        points: number;
        divisionSize: number;
    }>({ tier: null, rank: null, points: 0, divisionSize: 0 });

    useEffect(() => {
        let active = true;
        setRemoteBoard(null);
        setMyMeta({ tier: null, rank: null, points: 0, divisionSize: 0 });
        void fetchChallengeBoard(season.id)
            .then((res) => {
                if (!active) {
                    return;
                }
                setMyMeta({
                    tier: res.my_league_tier ?? null,
                    rank: res.my_rank ?? null,
                    points: res.my_points ?? 0,
                    divisionSize: res.my_division_size ?? 0,
                });
                const mapMember = (m: (typeof res.members)[number]): LeagueMember => {
                    const parsedAvatar =
                        parseCharacterAvatar(m.avatar_url) ?? fallbackCharacterForId(m.user_id);
                    return {
                        id: m.is_current_user ? CURRENT_USER_ID : m.user_id,
                        displayName: m.display_name,
                        avatarEmoji: parsedAvatar.emoji,
                        avatarBg: parsedAvatar.bg,
                        isCurrentUser: m.is_current_user,
                        seasonPoints: m.points,
                        weekPoints: m.points,
                        weekLives: m.sessions_done,
                        inactive: m.inactive ?? m.sessions_done === 0,
                    };
                };

                if (res.divisions && res.divisions.length > 0) {
                    setRemoteBoard(
                        res.divisions.map((div) => ({
                            division: div.division,
                            label: div.label,
                            members: div.members.map(mapMember),
                        })),
                    );
                    return;
                }

                if (!res.members || res.members.length === 0) {
                    return;
                }
                setRemoteBoard([
                    {
                        division: 1,
                        label: res.division_label,
                        members: res.members.map(mapMember),
                    },
                ]);
            })
            .catch(() => undefined);
        return () => {
            active = false;
        };
    }, [season.id]);

    const board = remoteBoard ?? fallbackBoard;
    const totalMembers = board.reduce((sum, league) => sum + league.members.length, 0);

    return {
        board,
        totalMembers,
        isRemote: remoteBoard !== null,
        myLeagueTier: myMeta.tier,
        myRank: myMeta.rank,
        myPoints: myMeta.points,
        myDivisionSize: myMeta.divisionSize,
    };
}

