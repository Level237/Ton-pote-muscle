import { COLORS } from '@/constants/colors';
import ChallengeShareModal, {
    hasPrivateInvite,
} from '@/features/workout/components/ChallengeShareModal';
import LeagueEmblem from '@/features/workout/components/LeagueEmblem';
import LeagueRankRow from '@/features/workout/components/LeagueRankRow';
import { CURRENT_USER_ID } from '@/features/workout/data/challengeMembers';
import {
    challengeWeekCount,
    challengeWeekIndex,
    type ChallengeSeason,
} from '@/features/workout/data/challenges';
import {
    findMemberLeague,
    leagueTier,
    memberZone,
    promotionCount,
    type LeagueDivision,
    type LeagueMember,
} from '@/features/workout/data/leagues';
import { checkAndRecordLeagueUpgrade } from '@/features/workout/data/leagueProgress';
import {
    minRankingMembersFor,
    shareChallengeSeason,
    useChallengeBoard,
} from '@/features/workout/data/useChallengeBoard';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { startTransition, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ChallengeRankingScreenProps = {
    season: ChallengeSeason;
};

type BoardRow =
    | { kind: 'member'; rank: number; member: LeagueMember }
    | { kind: 'divider'; id: string; tone: 'up' | 'down'; label: string };

const PodiumEntry = ({
    member,
    place,
    onPress,
}: {
    member: LeagueMember;
    place: 1 | 2 | 3;
    onPress: () => void;
}) => {
    const isFirst = place === 1;
    const badgeBg = place === 1 ? '#F5C451' : place === 2 ? '#CBD5E1' : '#CD855C';

    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [styles.podiumCol, !isFirst && styles.podiumColSide, pressed && styles.pressed]}
        >
            <View style={styles.podiumAvatarWrap}>
                <View
                    style={[
                        styles.podiumAvatar,
                        { backgroundColor: member.avatarBg ?? '#1E1E22' },
                        isFirst && styles.podiumAvatarFirst,
                    ]}
                >
                    <Text style={isFirst ? styles.podiumEmojiFirst : styles.podiumEmoji}>
                        {member.avatarEmoji ?? '⚡'}
                    </Text>
                </View>
                <View style={[styles.rankBadge, { backgroundColor: badgeBg }]}>
                    <Text style={styles.rankBadgeText}>{place}</Text>
                </View>
            </View>

            <Text
                style={[styles.podiumName, member.isCurrentUser && styles.podiumNameMine]}
                numberOfLines={1}
            >
                {member.displayName}
            </Text>
            <Text style={styles.podiumPts}>{member.seasonPoints} pts</Text>
        </Pressable>
    );
};

const INITIAL_LOAD_MS = 500;
const SWITCH_LOAD_MS = 240;
const SKELETON_ROWS = [0, 1, 2, 3, 4, 5] as const;

const RankingSkeleton = React.memo(function RankingSkeleton({
    includeDivisions = false,
}: {
    includeDivisions?: boolean;
}) {
    const pulse = useSharedValue(0.42);

    useEffect(() => {
        pulse.value = withRepeat(
            withTiming(0.88, {
                duration: 800,
                easing: Easing.inOut(Easing.ease),
            }),
            -1,
            true,
        );
    }, [pulse]);

    const pulseStyle = useAnimatedStyle(() => ({
        opacity: pulse.value,
    }));

    return (
        <Animated.View style={[styles.skelRoot, pulseStyle]}>
            {includeDivisions ? (
                <View style={styles.divisionRow}>
                    {[0, 1, 2].map((idx) => (
                        <View key={idx} style={styles.divisionItem}>
                            <View style={styles.skelDivisionEmblem} />
                            <View style={[styles.skelBar, { width: 58, height: 12, marginTop: 8 }]} />
                            <View style={[styles.skelBar, { width: 32, height: 10, marginTop: 4 }]} />
                        </View>
                    ))}
                </View>
            ) : null}

            <View style={styles.stageHeader}>
                <View style={styles.leagueIntro}>
                    <View style={[styles.skelBar, { width: 152, height: 20 }]} />
                    <View style={[styles.skelBar, { width: 196, height: 13, marginTop: 6 }]} />
                </View>

                <View style={styles.podium}>
                    <View style={[styles.podiumCol, styles.podiumColSide]}>
                        <View style={styles.skelPodiumAvatar} />
                        <View style={[styles.skelBar, { width: 64, height: 13, marginTop: 12 }]} />
                        <View style={[styles.skelBar, { width: 42, height: 11, marginTop: 4 }]} />
                    </View>
                    <View style={styles.podiumCol}>
                        <View style={[styles.skelPodiumAvatar, styles.skelPodiumAvatarFirst]} />
                        <View style={[styles.skelBar, { width: 72, height: 14, marginTop: 12 }]} />
                        <View style={[styles.skelBar, { width: 48, height: 11, marginTop: 4 }]} />
                    </View>
                    <View style={[styles.podiumCol, styles.podiumColSide]}>
                        <View style={styles.skelPodiumAvatar} />
                        <View style={[styles.skelBar, { width: 64, height: 13, marginTop: 12 }]} />
                        <View style={[styles.skelBar, { width: 42, height: 11, marginTop: 4 }]} />
                    </View>
                </View>

                <View style={styles.listDivider} />
            </View>

            {SKELETON_ROWS.map((idx) => (
                <View key={idx} style={styles.skelRow}>
                    <View style={[styles.skelBar, { width: 18, height: 13 }]} />
                    <View style={styles.skelRowAvatar} />
                    <View style={styles.skelRowCopy}>
                        <View style={[styles.skelBar, { width: idx % 2 === 0 ? '54%' : '42%', height: 14 }]} />
                        <View style={[styles.skelBar, { width: '36%', height: 11, marginTop: 6 }]} />
                    </View>
                    <View style={[styles.skelBar, { width: 32, height: 14 }]} />
                </View>
            ))}
        </Animated.View>
    );
});

export default function ChallengeRankingScreen({ season }: ChallengeRankingScreenProps) {
    const insets = useSafeAreaInsets();
    const {
        board,
        totalMembers,
        isRemote,
        myLeagueTier,
        myRank,
        myPoints,
        myDivisionSize,
    } = useChallengeBoard(season);
    const mine = findMemberLeague(board, CURRENT_USER_ID);
    const [selectedDivision, setSelectedDivision] = useState(mine?.league.division ?? 1);
    const [initialLoading, setInitialLoading] = useState(true);
    const [switching, setSwitching] = useState(false);
    const [shareOpen, setShareOpen] = useState(false);
    const minRankingMembers = minRankingMembersFor(season);
    const rankingLocked = totalMembers < minRankingMembers;

    useEffect(() => {
        if (!isRemote || rankingLocked || !myLeagueTier) {
            return;
        }
        let active = true;
        void checkAndRecordLeagueUpgrade(season.id, myLeagueTier).then((event) => {
            if (!active || !event) {
                return;
            }
            if (event.kind === 'welcome') {
                router.push({
                    pathname: '/(workout)/league-upgrade',
                    params: { toTier: event.toTier },
                });
                return;
            }
            const rankStr =
                myRank && myDivisionSize
                    ? `${myRank}${myRank === 1 ? 'er' : 'e'} / ${myDivisionSize}`
                    : undefined;
            const pointsStr = myPoints > 0 ? `${myPoints} pts` : undefined;
            router.push({
                pathname: '/(workout)/league-upgrade',
                params: {
                    direction: event.kind === 'demotion' ? 'down' : 'up',
                    fromTier: event.fromTier,
                    toTier: event.toTier,
                    ...(rankStr ? { rank: rankStr } : {}),
                    ...(pointsStr ? { points: pointsStr } : {}),
                },
            });
        });
        return () => {
            active = false;
        };
    }, [isRemote, myDivisionSize, myLeagueTier, myPoints, myRank, rankingLocked, season.id]);

    const contentOpacity = useSharedValue(0);

    useEffect(() => {
        setInitialLoading(true);
        contentOpacity.value = 0;

        const timer = setTimeout(() => {
            startTransition(() => {
                setInitialLoading(false);
            });
            contentOpacity.value = withTiming(1, {
                duration: 200,
                easing: Easing.out(Easing.cubic),
            });
        }, INITIAL_LOAD_MS);

        return () => clearTimeout(timer);
    }, [contentOpacity, season.id]);

    const handleSelectDivision = (division: number) => {
        if (division === selectedDivision || initialLoading) {
            return;
        }
        void Haptics.selectionAsync();
        setSelectedDivision(division);
        setSwitching(true);
        contentOpacity.value = 0;
    };

    useEffect(() => {
        if (!switching) {
            return;
        }
        const timer = setTimeout(() => {
            startTransition(() => {
                setSwitching(false);
            });
            contentOpacity.value = withTiming(1, {
                duration: 180,
                easing: Easing.out(Easing.cubic),
            });
        }, SWITCH_LOAD_MS);

        return () => clearTimeout(timer);
    }, [contentOpacity, switching]);

    const contentFadeStyle = useAnimatedStyle(() => ({
        opacity: contentOpacity.value,
    }));

    const league: LeagueDivision | undefined = useMemo(
        () => board.find((item) => item.division === selectedDivision) ?? board[0],
        [board, selectedDivision],
    );

    const activeTier = league ? leagueTier(league.division, board.length) : undefined;
    const week = challengeWeekIndex(season);
    const weeks = challengeWeekCount(season);
    const topThree = league && league.members.length >= 3 ? league.members.slice(0, 3) : [];

    const rows: BoardRow[] = useMemo(() => {
        if (!league) {
            return [];
        }
        const total = league.members.length;
        const k = board.length > 1 ? promotionCount(total) : 0;
        const hasPromotion = board.length > 1 && league.division > 1 && k > 0;
        const hasRelegation = board.length > 1 && league.division < board.length && k > 0;
        const upperTier = hasPromotion ? leagueTier(league.division - 1, board.length) : null;
        const lowerTier = hasRelegation ? leagueTier(league.division + 1, board.length) : null;

        const startIdx = topThree.length === 3 ? 3 : 0;
        const result: BoardRow[] = [];

        if (hasPromotion && k <= 3 && topThree.length === 3 && upperTier) {
            result.push({
                kind: 'divider',
                id: 'zone-up-top',
                tone: 'up',
                label: `Montée · ${upperTier.name} ${upperTier.code}`,
            });
        }

        for (let i = startIdx; i < total; i += 1) {
            const rank = i + 1;

            if (hasRelegation && rank === total - k + 1 && lowerTier) {
                result.push({
                    kind: 'divider',
                    id: 'zone-down',
                    tone: 'down',
                    label: `Relégation · ${lowerTier.name} ${lowerTier.code}`,
                });
            }

            result.push({
                kind: 'member',
                rank,
                member: league.members[i],
            });

            if (hasPromotion && rank === k && k > 3 && upperTier) {
                result.push({
                    kind: 'divider',
                    id: 'zone-up',
                    tone: 'up',
                    label: `Montée · ${upperTier.name} ${upperTier.code}`,
                });
            }
        }

        return result;
    }, [board.length, league, topThree.length]);

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <View style={styles.headerCopy}>
                    <Text style={styles.headerTitle}>Classements</Text>
                    <Text style={styles.headerSub}>
                        {season.title} · Sem. {week}/{weeks}
                    </Text>
                </View>
                <Text style={styles.deadline}>Dim. 23h59</Text>
            </View>

            {rankingLocked ? (
                <View style={styles.lockedWrap}>
                    <View style={styles.lockedIconBox}>
                        <MaterialCommunityIcons name="lock-outline" size={26} color="#A1A1AA" />
                    </View>
                    <Text style={styles.lockedTitle}>Classement non disponible</Text>
                    <Text style={styles.lockedSub}>
                        {season.isPrivate
                            ? 'Invite au moins un ami pour ouvrir le classement de ce défi privé.'
                            : 'Il faut plus de 5 participants pour ouvrir le classement de ce défi.'}
                    </Text>

                    {!season.isPrivate ? (
                        <View style={styles.lockedProgressWrap}>
                            <View style={styles.lockedProgressTrack}>
                                <View
                                    style={[
                                        styles.lockedProgressFill,
                                        {
                                            width: `${Math.min(100, Math.round((totalMembers / minRankingMembers) * 100))}%`,
                                        },
                                    ]}
                                />
                            </View>
                            <Text style={styles.lockedCount}>
                                {totalMembers} / {minRankingMembers} participants
                            </Text>
                        </View>
                    ) : null}

                    <Pressable
                        onPress={() => {
                            if (hasPrivateInvite(season)) {
                                void Haptics.selectionAsync();
                                setShareOpen(true);
                                return;
                            }
                            shareChallengeSeason(season);
                        }}
                        style={({ pressed }) => [styles.shareBtn, pressed && styles.pressed]}
                    >
                        <MaterialCommunityIcons name="share-variant-outline" size={18} color="#111111" />
                        <Text style={styles.shareBtnLabel}>Partager le défi</Text>
                    </Pressable>
                </View>
            ) : initialLoading ? (
                <RankingSkeleton includeDivisions />
            ) : (
                <>
                    {/* Clean Division Picker */}
                    <View style={styles.divisionRow}>
                        {board.map((item) => {
                            const tier = leagueTier(item.division, board.length);
                            const active = item.division === league?.division;
                            const isMine = mine?.league.division === item.division;

                            return (
                                <Pressable
                                    key={item.label}
                                    onPress={() => handleSelectDivision(item.division)}
                                    style={({ pressed }) => [
                                        styles.divisionItem,
                                        active && styles.divisionItemActive,
                                        pressed && styles.pressed,
                                    ]}
                                >
                                    <LeagueEmblem tier={tier} size="md" active={active} />
                                    <Text
                                        style={[
                                            styles.divisionName,
                                            active && styles.divisionNameActive,
                                        ]}
                                        numberOfLines={1}
                                    >
                                        {tier.name}
                                    </Text>
                                    <Text style={[styles.divisionCode, isMine && styles.divisionCodeMine]}>
                                        {tier.code}
                                        {isMine ? ' · Toi' : ''}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>

                    {switching ? (
                        <RankingSkeleton />
                    ) : league && activeTier ? (
                        <Animated.View style={[styles.listWrap, contentFadeStyle]}>
                            <FlatList
                                data={rows}
                                keyExtractor={(item) => (item.kind === 'member' ? item.member.id : item.id)}
                                showsVerticalScrollIndicator={false}
                                contentContainerStyle={styles.list}
                                ListHeaderComponent={
                                    <View style={styles.stageHeader}>
                                        <View style={styles.leagueIntro}>
                                            <Text style={styles.leagueTitle}>{activeTier.fullName}</Text>
                                            <Text style={styles.leagueSubtitle}>
                                                {league.members.length} participants ·{' '}
                                                {league.division === 1
                                                    ? 'Sommet de la saison'
                                                    : `Top ${promotionCount(league.members.length)} montent lundi`}
                                            </Text>
                                        </View>

                                        {topThree.length === 3 ? (
                                            <View style={styles.podium}>
                                                <PodiumEntry
                                                    member={topThree[1]}
                                                    place={2}
                                                    onPress={() =>
                                                        router.push({
                                                            pathname: '/(workout)/member-profile',
                                                            params: { memberId: topThree[1].id },
                                                        })
                                                    }
                                                />
                                                <PodiumEntry
                                                    member={topThree[0]}
                                                    place={1}
                                                    onPress={() =>
                                                        router.push({
                                                            pathname: '/(workout)/member-profile',
                                                            params: { memberId: topThree[0].id },
                                                        })
                                                    }
                                                />
                                                <PodiumEntry
                                                    member={topThree[2]}
                                                    place={3}
                                                    onPress={() =>
                                                        router.push({
                                                            pathname: '/(workout)/member-profile',
                                                            params: { memberId: topThree[2].id },
                                                        })
                                                    }
                                                />
                                            </View>
                                        ) : null}

                                        <View style={styles.listDivider} />
                                    </View>
                                }
                                renderItem={({ item }) => {
                                    if (item.kind === 'divider') {
                                        const isUp = item.tone === 'up';
                                        return (
                                            <View style={styles.zoneDivider}>
                                                <View style={styles.zoneLine} />
                                                <Text
                                                    style={[
                                                        styles.zoneText,
                                                        { color: isUp ? '#4ADE80' : '#F87171' },
                                                    ]}
                                                >
                                                    {item.label}
                                                </Text>
                                                <View style={styles.zoneLine} />
                                            </View>
                                        );
                                    }

                                    return (
                                        <LeagueRankRow
                                            rank={item.rank}
                                            member={item.member}
                                            zone={memberZone(item.rank, league, board.length)}
                                            onPress={() =>
                                                router.push({
                                                    pathname: '/(workout)/member-profile',
                                                    params: { memberId: item.member.id },
                                                })
                                            }
                                        />
                                    );
                                }}
                            />
                        </Animated.View>
                    ) : (
                        <View style={styles.empty}>
                            <Text style={styles.emptyCopy}>Aucune ligue active sur ce défi.</Text>
                        </View>
                    )}
                </>
            )}

            <ChallengeShareModal
                visible={shareOpen}
                season={season}
                onClose={() => setShareOpen(false)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#0D0D0E',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 14,
        gap: 12,
    },
    backBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#18181B',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerCopy: {
        flex: 1,
    },
    headerTitle: {
        color: '#FAFAFA',
        fontSize: 20,
        fontWeight: '800',
        letterSpacing: -0.4,
    },
    lockedWrap: {
        flex: 1,
        paddingHorizontal: 28,
        alignItems: 'center',
        justifyContent: 'center',
        paddingBottom: 60,
    },
    lockedIconBox: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#161618',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    lockedTitle: {
        color: '#FAFAFA',
        fontSize: 19,
        fontWeight: '700',
        letterSpacing: -0.3,
        textAlign: 'center',
    },
    lockedSub: {
        marginTop: 8,
        color: '#8E8E93',
        fontSize: 14,
        lineHeight: 20,
        textAlign: 'center',
    },
    lockedProgressWrap: {
        width: '100%',
        maxWidth: 240,
        marginTop: 20,
        gap: 8,
        alignItems: 'center',
    },
    lockedProgressTrack: {
        width: '100%',
        height: 4,
        borderRadius: 2,
        backgroundColor: '#27272A',
        overflow: 'hidden',
    },
    lockedProgressFill: {
        height: '100%',
        borderRadius: 2,
        backgroundColor: COLORS.primary,
    },
    lockedCount: {
        color: '#A1A1AA',
        fontSize: 12,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    shareBtn: {
        marginTop: 24,
        minHeight: 50,
        paddingHorizontal: 24,
        borderRadius: 25,
        backgroundColor: COLORS.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    shareBtnLabel: {
        color: '#111111',
        fontSize: 15,
        fontWeight: '800',
    },
    headerSub: {
        marginTop: 2,
        color: '#71717A',
        fontSize: 12,
        fontWeight: '500',
    },
    deadline: {
        color: '#71717A',
        fontSize: 12,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    divisionRow: {
        flexDirection: 'row',
        paddingHorizontal: 12,
        gap: 6,
        paddingBottom: 18,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.08)',
    },
    divisionItem: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 4,
        borderRadius: 14,
        backgroundColor: 'transparent',
    },
    divisionItemActive: {
        backgroundColor: '#161619',
    },
    divisionName: {
        marginTop: 8,
        color: '#71717A',
        fontSize: 12,
        fontWeight: '600',
    },
    divisionNameActive: {
        color: '#FAFAFA',
        fontWeight: '700',
    },
    divisionCode: {
        marginTop: 2,
        color: '#52525B',
        fontSize: 11,
        fontWeight: '600',
    },
    divisionCodeMine: {
        color: COLORS.primary,
    },
    stageHeader: {
        paddingTop: 20,
    },
    leagueIntro: {
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    leagueTitle: {
        color: '#FAFAFA',
        fontSize: 21,
        fontWeight: '800',
        letterSpacing: -0.4,
    },
    leagueSubtitle: {
        marginTop: 4,
        color: '#71717A',
        fontSize: 13,
        fontWeight: '500',
    },
    podium: {
        marginTop: 24,
        marginBottom: 20,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'center',
        gap: 12,
    },
    podiumCol: {
        flex: 1,
        alignItems: 'center',
    },
    podiumColSide: {
        marginTop: 20,
    },
    podiumAvatarWrap: {
        alignItems: 'center',
        marginBottom: 12,
    },
    podiumAvatar: {
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
    },
    podiumAvatarFirst: {
        width: 70,
        height: 70,
        borderRadius: 35,
    },
    podiumEmoji: {
        fontSize: 27,
    },
    podiumEmojiFirst: {
        fontSize: 34,
    },
    rankBadge: {
        position: 'absolute',
        bottom: -7,
        minWidth: 22,
        height: 22,
        borderRadius: 11,
        paddingHorizontal: 6,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: '#0D0D0E',
    },
    rankBadgeText: {
        color: '#111111',
        fontSize: 11,
        fontWeight: '900',
        fontVariant: ['tabular-nums'],
    },
    podiumName: {
        color: '#F4F4F5',
        fontSize: 14,
        fontWeight: '700',
        maxWidth: 96,
    },
    podiumNameMine: {
        color: COLORS.primary,
    },
    podiumPts: {
        marginTop: 2,
        color: '#71717A',
        fontSize: 12,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    listDivider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(255,255,255,0.08)',
    },
    zoneDivider: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 11,
        gap: 12,
        backgroundColor: '#111113',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.06)',
    },
    zoneLine: {
        flex: 1,
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    zoneText: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.4,
        textTransform: 'uppercase',
    },
    listWrap: {
        flex: 1,
    },
    list: {
        paddingBottom: 28,
    },
    skelRoot: {
        flex: 1,
    },
    skelBar: {
        borderRadius: 6,
        backgroundColor: '#1E1E22',
    },
    skelDivisionEmblem: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#1E1E22',
    },
    skelPodiumAvatar: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#1E1E22',
    },
    skelPodiumAvatarFirst: {
        width: 70,
        height: 70,
        borderRadius: 35,
    },
    skelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 20,
        gap: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.06)',
    },
    skelRowAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#1E1E22',
    },
    skelRowCopy: {
        flex: 1,
    },
    empty: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    emptyCopy: {
        color: '#71717A',
        fontSize: 14,
    },
    pressed: {
        opacity: 0.78,
    },
});
