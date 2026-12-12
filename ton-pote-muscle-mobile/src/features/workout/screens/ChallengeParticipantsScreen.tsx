import { COLORS } from '@/constants/colors';
import LeagueEmblem from '@/features/workout/components/LeagueEmblem';
import type { ChallengeSeason } from '@/features/workout/data/challenges';
import {
    leagueTier,
    type LeagueMember,
    type LeagueTierMeta,
} from '@/features/workout/data/leagues';
import {
    minRankingMembersFor,
    useChallengeBoard,
} from '@/features/workout/data/useChallengeBoard';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { startTransition, useEffect, useMemo, useState } from 'react';
import {
    FlatList,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ChallengeParticipantsScreenProps = {
    season: ChallengeSeason;
};

type ParticipantRow = {
    member: LeagueMember;
    divisionLabel: string;
    tier: LeagueTierMeta;
};

const INITIAL_LOAD_MS = 480;
const FILTER_LOAD_MS = 200;
const SKELETON_ROWS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

const ParticipantsSkeleton = React.memo(function ParticipantsSkeleton({
    includeControls = false,
}: {
    includeControls?: boolean;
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
            {includeControls ? (
                <>
                    <View style={styles.skelSearch} />
                    <View style={styles.skelChipsRow}>
                        {[72, 92, 92, 84].map((w, idx) => (
                            <View key={idx} style={[styles.skelChip, { width: w }]} />
                        ))}
                    </View>
                </>
            ) : null}

            {SKELETON_ROWS.map((idx) => (
                <View key={idx} style={styles.skelRow}>
                    <View style={styles.skelAvatar} />
                    <View style={styles.skelCopy}>
                        <View
                            style={[
                                styles.skelBar,
                                { width: idx % 2 === 0 ? '52%' : '40%', height: 14 },
                            ]}
                        />
                        <View style={[styles.skelBar, { width: '36%', height: 11, marginTop: 6 }]} />
                    </View>
                    <View style={styles.skelEmblem} />
                    <View style={[styles.skelBar, { width: 32, height: 14 }]} />
                </View>
            ))}
        </Animated.View>
    );
});

export default function ChallengeParticipantsScreen({ season }: ChallengeParticipantsScreenProps) {
    const insets = useSafeAreaInsets();
    const { board, totalMembers } = useChallengeBoard(season);
    const rankingReady = totalMembers >= minRankingMembersFor(season);
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState<'all' | 'inactive' | string>('all');
    const [initialLoading, setInitialLoading] = useState(true);
    const [filtering, setFiltering] = useState(false);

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

    useEffect(() => {
        if (!filtering) {
            return;
        }
        const timer = setTimeout(() => {
            startTransition(() => {
                setFiltering(false);
            });
            contentOpacity.value = withTiming(1, {
                duration: 180,
                easing: Easing.out(Easing.cubic),
            });
        }, FILTER_LOAD_MS);

        return () => clearTimeout(timer);
    }, [contentOpacity, filtering]);

    const contentFadeStyle = useAnimatedStyle(() => ({
        opacity: contentOpacity.value,
    }));

    const allRows: ParticipantRow[] = useMemo(
        () =>
            board.flatMap((league) => {
                const tier = leagueTier(league.division, board.length);
                return league.members.map((member) => ({
                    member,
                    divisionLabel: league.label,
                    tier,
                }));
            }),
        [board],
    );

    const filtered = useMemo(() => {
        const clean = query.trim().toLowerCase();
        return allRows.filter((row) => {
            if (filter === 'inactive' && !row.member.inactive) {
                return false;
            }
            if (filter !== 'all' && filter !== 'inactive' && row.divisionLabel !== filter) {
                return false;
            }
            if (clean && !row.member.displayName.toLowerCase().includes(clean)) {
                return false;
            }
            return true;
        });
    }, [allRows, filter, query]);

    const filters = useMemo(
        () => [
            { id: 'all', label: `Tous · ${allRows.length}`, tier: undefined as LeagueTierMeta | undefined },
            ...board.map((league) => {
                const tier = leagueTier(league.division, board.length);
                return {
                    id: league.label,
                    label: `${tier.name} · ${league.members.length}`,
                    tier,
                };
            }),
            {
                id: 'inactive',
                label: `Inactifs · ${allRows.filter((r) => r.member.inactive).length}`,
                tier: undefined as LeagueTierMeta | undefined,
            },
        ],
        [allRows, board],
    );

    const handleSelectFilter = (nextFilter: string) => {
        if (nextFilter === filter || initialLoading) {
            return;
        }
        void Haptics.selectionAsync();
        setFilter(nextFilter);
        setFiltering(true);
        contentOpacity.value = 0;
    };

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <View style={styles.headerCopy}>
                    <Text style={styles.headerTitle}>Participants</Text>
                    <Text style={styles.headerSub}>
                        {allRows.length} membres · {season.title}
                    </Text>
                </View>
            </View>

            {initialLoading ? (
                <ParticipantsSkeleton includeControls />
            ) : (
                <>
                    <View style={styles.searchWrap}>
                        <MaterialCommunityIcons name="magnify" size={18} color="#71717A" />
                        <TextInput
                            value={query}
                            onChangeText={setQuery}
                            placeholder="Rechercher un membre"
                            placeholderTextColor="#71717A"
                            style={styles.searchInput}
                        />
                        {query.length > 0 ? (
                            <Pressable onPress={() => setQuery('')} hitSlop={8}>
                                <MaterialCommunityIcons name="close" size={16} color="#71717A" />
                            </Pressable>
                        ) : null}
                    </View>

                    <View style={styles.filtersWrap}>
                        {rankingReady ? (
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.filtersRow}
                            >
                                {filters.map((item) => {
                                    const active = filter === item.id;
                                    return (
                                        <Pressable
                                            key={item.id}
                                            onPress={() => handleSelectFilter(item.id)}
                                            style={[styles.chip, active && styles.chipActive]}
                                        >
                                            {item.tier ? (
                                                <LeagueEmblem
                                                    tier={item.tier}
                                                    size="2xs"
                                                    active={active}
                                                />
                                            ) : null}
                                            <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>
                                                {item.label}
                                            </Text>
                                        </Pressable>
                                    );
                                })}
                            </ScrollView>
                        ) : null}
                    </View>

                    {filtering ? (
                        <ParticipantsSkeleton />
                    ) : (
                        <Animated.View style={[styles.listWrap, contentFadeStyle]}>
                            <FlatList
                                data={filtered}
                                keyExtractor={(item) => item.member.id}
                                showsVerticalScrollIndicator={false}
                                contentContainerStyle={styles.list}
                                renderItem={({ item }) => (
                                    <Pressable
                                        onPress={() =>
                                            router.push({
                                                pathname: '/(workout)/member-profile',
                                                params: { memberId: item.member.id },
                                            })
                                        }
                                        style={({ pressed }) => [
                                            styles.row,
                                            item.member.isCurrentUser && styles.rowMine,
                                            pressed && styles.pressed,
                                        ]}
                                    >
                                        <View
                                            style={[
                                                styles.avatar,
                                                { backgroundColor: item.member.avatarBg ?? '#222226' },
                                                item.member.isCurrentUser && styles.avatarMine,
                                            ]}
                                        >
                                            <Text style={styles.avatarEmoji}>
                                                {item.member.avatarEmoji ?? '⚡'}
                                            </Text>
                                        </View>
                                        <View style={styles.copy}>
                                            <Text style={styles.name} numberOfLines={1}>
                                                {item.member.displayName}
                                            </Text>
                                            <Text style={styles.meta}>
                                                {item.member.inactive
                                                    ? 'Inactif cette semaine'
                                                    : `${item.member.weekLives} lives · ${item.member.weekPoints} pts`}
                                            </Text>
                                        </View>
                                        {rankingReady ? (
                                            <LeagueEmblem tier={item.tier} size="2xs" />
                                        ) : null}
                                        <Text
                                            style={[
                                                styles.points,
                                                item.member.isCurrentUser && styles.pointsMine,
                                            ]}
                                        >
                                            {item.member.seasonPoints}
                                        </Text>
                                    </Pressable>
                                )}
                            />
                        </Animated.View>
                    )}
                </>
            )}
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
    headerCopy: {
        flex: 1,
    },
    headerTitle: {
        color: '#FAFAFA',
        fontSize: 20,
        fontWeight: '800',
        letterSpacing: -0.4,
    },
    headerSub: {
        marginTop: 2,
        color: '#71717A',
        fontSize: 12,
        fontWeight: '500',
    },
    searchWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginHorizontal: 16,
        paddingHorizontal: 14,
        height: 44,
        borderRadius: 12,
        backgroundColor: '#161618',
    },
    searchInput: {
        flex: 1,
        color: '#F4F4F5',
        fontSize: 14,
    },
    filtersWrap: {
        marginTop: 12,
        marginBottom: 8,
    },
    filtersRow: {
        paddingHorizontal: 16,
        gap: 8,
    },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 10,
        backgroundColor: '#161618',
    },
    chipActive: {
        backgroundColor: '#27272A',
    },
    chipLabel: {
        color: '#71717A',
        fontSize: 12,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    chipLabelActive: {
        color: '#FAFAFA',
    },
    listWrap: {
        flex: 1,
    },
    list: {
        paddingBottom: 24,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 20,
        gap: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.06)',
    },
    rowMine: {
        backgroundColor: '#18181B',
    },
    avatar: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#222226',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarMine: {
        borderWidth: 1.5,
        borderColor: COLORS.primary,
    },
    avatarEmoji: {
        fontSize: 18,
    },
    copy: {
        flex: 1,
    },
    name: {
        color: '#F4F4F5',
        fontSize: 15,
        fontWeight: '600',
    },
    meta: {
        marginTop: 2,
        color: '#71717A',
        fontSize: 12,
        fontWeight: '500',
    },
    points: {
        color: '#E4E4E7',
        fontSize: 15,
        fontWeight: '700',
        minWidth: 36,
        textAlign: 'right',
        fontVariant: ['tabular-nums'],
    },
    pointsMine: {
        color: COLORS.primary,
    },
    pressed: {
        opacity: 0.72,
    },
    skelRoot: {
        flex: 1,
    },
    skelSearch: {
        marginHorizontal: 16,
        height: 44,
        borderRadius: 12,
        backgroundColor: '#1A1A1E',
    },
    skelChipsRow: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        gap: 8,
        marginTop: 12,
        marginBottom: 8,
    },
    skelChip: {
        height: 32,
        borderRadius: 10,
        backgroundColor: '#1A1A1E',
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
    skelAvatar: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#1E1E22',
    },
    skelCopy: {
        flex: 1,
    },
    skelEmblem: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: '#1E1E22',
    },
    skelBar: {
        borderRadius: 6,
        backgroundColor: '#1E1E22',
    },
});
