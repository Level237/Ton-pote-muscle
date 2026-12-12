import { fetchChallengeBoard } from '@/features/workout/challengesApi';
import { boardForChallenge, CURRENT_USER_ID } from '@/features/workout/data/challengeMembers';
import type { ChallengeSeason } from '@/features/workout/data/challenges';
import type { LeagueDivision, LeagueMember } from '@/features/workout/data/leagues';
import type { PrivateChallenge } from '@/features/workout/data/privateChallenges';
import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useState } from 'react';
import { Share } from 'react-native';

export const MIN_RANKING_MEMBERS = 6;
export const MIN_SESSION_MEMBERS = 2;

export function shareChallengeSeason(season: ChallengeSeason) {
    void Haptics.selectionAsync();
    const priv = season as Partial<PrivateChallenge>;
    const message =
        priv.isPrivate && priv.inviteCode
            ? `Rejoins mon défi « ${season.title} » sur Ton Pote Musclé avec le code : ${priv.inviteCode}`
            : `Rejoins le défi « ${season.title} » sur Ton Pote Musclé !`;
    void Share.share({ message }).catch(() => undefined);
}

export function useChallengeBoard(season: ChallengeSeason) {
    const fallbackBoard = useMemo(() => boardForChallenge(season.id), [season.id]);
    const [remoteBoard, setRemoteBoard] = useState<LeagueDivision[] | null>(null);

    useEffect(() => {
        let active = true;
        setRemoteBoard(null);
        void fetchChallengeBoard(season.id)
            .then((res) => {
                if (!active) {
                    return;
                }
                const mapMember = (m: (typeof res.members)[number]): LeagueMember => ({
                    id: m.is_current_user ? CURRENT_USER_ID : m.user_id,
                    displayName: m.display_name,
                    isCurrentUser: m.is_current_user,
                    seasonPoints: m.points,
                    weekPoints: m.points,
                    weekLives: m.sessions_done,
                    inactive: m.inactive ?? m.sessions_done === 0,
                });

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
    };
}

