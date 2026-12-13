import { COLORS } from '@/constants/colors';
import ChallengeShareModal, {
    hasPrivateInvite,
} from '@/features/workout/components/ChallengeShareModal';
import GradientScrim from '@/features/workout/components/GradientScrim';
import LeagueEmblem from '@/features/workout/components/LeagueEmblem';
import { defis } from '@/features/workout/constants/images';
import { CURRENT_USER_ID } from '@/features/workout/data/challengeMembers';
import {
    challengeDurationLabel,
    challengeWeekCount,
    challengeWeekIndex,
    type ChallengeSeason,
} from '@/features/workout/data/challenges';
import { findMemberLeague, leagueTier } from '@/features/workout/data/leagues';
import { checkAndRecordLeagueUpgrade } from '@/features/workout/data/leagueProgress';
import {
    firstWorkoutSlot,
    programSessionMinutes,
    programsById,
} from '@/features/workout/data/programs';
import {
    minRankingMembersFor,
    MIN_SESSION_MEMBERS,
    shareChallengeSeason,
    useChallengeBoard,
} from '@/features/workout/data/useChallengeBoard';
import { workoutsById } from '@/features/workout/data/workouts';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    Dimensions,
    Image,
    ImageBackground,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import Animated, {
    Extrapolation,
    interpolate,
    useAnimatedScrollHandler,
    useAnimatedStyle,
    useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { height: SCREEN_H } = Dimensions.get('window');
const COVER_H = Math.round(SCREEN_H * 0.46);
const HEADER_BAR_H = 52;
const AVATARS = [defis.defis1, defis.defis2, defis.defis3] as const;

type ChallengeHomeScreenProps = {
    season: ChallengeSeason;
};

function formatShortDate(iso: string): string {
    const date = new Date(`${iso}T00:00:00`);
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

export default function ChallengeHomeScreen({ season }: ChallengeHomeScreenProps) {
    const insets = useSafeAreaInsets();
    const [shareOpen, setShareOpen] = useState(false);
    const scrollY = useSharedValue(0);
    const {
        board,
        totalMembers: boardCount,
        isRemote,
        myLeagueTier,
        myRank,
        myPoints,
        myDivisionSize,
    } = useChallengeBoard(season);
    const mine = findMemberLeague(board, CURRENT_USER_ID);
    const totalMembers = boardCount || season.joinedCount || 1;
    const canStartSession = totalMembers >= MIN_SESSION_MEMBERS;
    const minRankingMembers = minRankingMembersFor(season);
    const rankingReady = totalMembers >= minRankingMembers;

    useEffect(() => {
        if (!isRemote || !rankingReady || !myLeagueTier) {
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
    }, [isRemote, myDivisionSize, myLeagueTier, myPoints, myRank, rankingReady, season.id]);

    const handleShare = () => {
        if (hasPrivateInvite(season)) {
            void Haptics.selectionAsync();
            setShareOpen(true);
            return;
        }
        shareChallengeSeason(season);
    };
    const inactiveCount = board.reduce(
        (sum, league) => sum + league.members.filter((m) => m.inactive).length,
        0,
    );
    const activeCount = Math.max(0, totalMembers - inactiveCount);
    const week = challengeWeekIndex(season);
    const weeks = challengeWeekCount(season);
    const duration = challengeDurationLabel(season);
    const program = programsById[season.programId];
    const firstSlot = program ? firstWorkoutSlot(program) : undefined;
    const todayWorkout = firstSlot?.workoutId ? workoutsById[firstSlot.workoutId] : undefined;
    const sessionMins = program ? programSessionMinutes(program) : 0;
    const me = mine?.league.members.find((member) => member.isCurrentUser);
    const visibleAvatars = AVATARS.slice(0, Math.min(AVATARS.length, totalMembers));
    const extraMembers = Math.max(0, totalMembers - visibleAvatars.length);

    const onScroll = useAnimatedScrollHandler({
        onScroll: (event) => {
            scrollY.value = event.contentOffset.y;
        },
    });

    const stickyBgStyle = useAnimatedStyle(() => {
        const threshold = COVER_H - (insets.top + HEADER_BAR_H) - 24;
        const opacity = interpolate(
            scrollY.value,
            [threshold - 28, threshold + 16],
            [0, 1],
            Extrapolation.CLAMP,
        );
        return { opacity };
    });

    const stickyTitleStyle = useAnimatedStyle(() => {
        const threshold = COVER_H - (insets.top + HEADER_BAR_H) - 10;
        const opacity = interpolate(
            scrollY.value,
            [threshold - 18, threshold + 20],
            [0, 1],
            Extrapolation.CLAMP,
        );
        return { opacity };
    });

    const startSession = () => {
        if (!canStartSession || !program || !firstSlot?.workoutId) {
            return;
        }
        router.push({
            pathname: '/(workout)/session-detail',
            params: {
                programId: program.id,
                workoutId: firstSlot.workoutId,
                day: String(firstSlot.day),
                challengeId: season.id,
            },
        });
    };

    return (
        <View style={styles.root}>
            <View style={[styles.stickyHeader, { paddingTop: insets.top }]}>
                <Animated.View style={[styles.stickyBg, stickyBgStyle]} pointerEvents="none" />
                <View style={styles.topBar}>
                    <Pressable
                        onPress={() => router.replace('/(home)')}
                        hitSlop={12}
                        accessibilityRole="button"
                        accessibilityLabel="Retour"
                        style={({ pressed }) => [styles.headerBtn, pressed && styles.pressed]}
                    >
                        <MaterialCommunityIcons name="arrow-left" size={20} color="#F4F4F5" />
                    </Pressable>

                    <Animated.Text
                        style={[styles.stickyTitle, stickyTitleStyle]}
                        numberOfLines={1}
                    >
                        {season.title}
                    </Animated.Text>

                    <Pressable
                        onPress={handleShare}
                        hitSlop={12}
                        accessibilityRole="button"
                        accessibilityLabel="Partager le défi"
                        style={({ pressed }) => [styles.headerBtn, pressed && styles.pressed]}
                    >
                        <MaterialCommunityIcons name="share-variant-outline" size={20} color="#F4F4F5" />
                    </Pressable>
                </View>
            </View>

            <Animated.ScrollView
                onScroll={onScroll}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scroll}
            >
                <View style={[styles.coverWrap, { height: COVER_H }]}>
                    <ImageBackground
                        source={season.image}
                        style={styles.cover}
                        imageStyle={styles.coverImg}
                        resizeMode="cover"
                    >
                        <GradientScrim rgb="13,13,14" direction="top" heightPercent="32%" maxAlpha={0.55} />
                        <GradientScrim rgb="13,13,14" heightPercent="58%" />

                        <View style={[styles.coverTopRow, { paddingTop: insets.top + HEADER_BAR_H + 6 }]}>
                            <View style={styles.weekPill}>
                                <Text style={styles.weekText}>
                                    Sem. {week} / {weeks}
                                </Text>
                            </View>
                        </View>

                        <View style={styles.coverCopy}>
                            <Text style={styles.kicker}>
                                PALIER {season.palier.toUpperCase()} · {duration.toUpperCase()}
                            </Text>
                            <Text style={styles.title}>{season.title}</Text>
                            <Text style={styles.dates}>
                                {formatShortDate(season.startsOn)} – {formatShortDate(season.endsOn)}
                            </Text>
                        </View>
                    </ImageBackground>
                </View>

                <View style={styles.content}>
                    {mine ? (
                        <Pressable
                            onPress={() => router.push('/(workout)/challenge/ranking')}
                            style={({ pressed }) => [styles.metricsStrip, pressed && styles.pressed]}
                        >
                            {rankingReady ? (
                                <>
                                    <View style={styles.metricCol}>
                                        <LeagueEmblem
                                            tier={leagueTier(mine.league.division, board.length)}
                                            size="xs"
                                        />
                                        <Text style={styles.metricLabel}>
                                            {board.length <= 1 ? 'Ligue Unique' : 'Ligue'}
                                        </Text>
                                    </View>
                                    <View style={styles.vDivider} />
                                </>
                            ) : null}
                            <View style={styles.metricCol}>
                                <Text style={styles.metricValue}>
                                    {rankingReady ? mine.rank : '—'}
                                    {rankingReady ? (
                                        <Text style={styles.metricSub}>/{mine.league.members.length}</Text>
                                    ) : null}
                                </Text>
                                <Text style={styles.metricLabel}>
                                    {rankingReady ? 'Classement' : `${totalMembers}/${minRankingMembers}`}
                                </Text>
                            </View>
                            <View style={styles.vDivider} />
                            <View style={styles.metricCol}>
                                <Text style={styles.metricValue}>{me?.seasonPoints ?? 0}</Text>
                                <Text style={styles.metricLabel}>Points</Text>
                            </View>
                        </Pressable>
                    ) : null}

                    {canStartSession ? (
                        <Pressable
                            onPress={startSession}
                            style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
                        >
                            <View style={styles.ctaTextWrap}>
                                <Text style={styles.ctaTitle}>Séance du jour</Text>
                                {todayWorkout ? (
                                    <Text style={styles.ctaSub} numberOfLines={1}>
                                        {todayWorkout.title}
                                        {sessionMins > 0 ? ` · ${sessionMins} min` : ''}
                                    </Text>
                                ) : null}
                            </View>
                            <MaterialCommunityIcons name="arrow-right" size={20} color="#111111" />
                        </Pressable>
                    ) : (
                        <Pressable
                            onPress={handleShare}
                            style={({ pressed }) => [styles.lockedCta, pressed && styles.pressed]}
                        >
                            <View style={styles.lockedIcon}>
                                <MaterialCommunityIcons name="lock-outline" size={18} color="#A1A1AA" />
                            </View>
                            <View style={styles.ctaTextWrap}>
                                <Text style={styles.lockedTitle}>En attente de participants</Text>
                                <Text style={styles.lockedSub} numberOfLines={1}>
                                    Invite au moins un ami pour débloquer la séance
                                </Text>
                            </View>
                            <Text style={styles.lockedAction}>Partager</Text>
                        </Pressable>
                    )}

                    <View style={styles.hDivider} />

                    <Pressable
                        onPress={() => router.push('/(workout)/challenge/participants')}
                        style={({ pressed }) => [styles.peopleRow, pressed && styles.pressed]}
                    >
                        <View style={styles.avatarStack}>
                            {visibleAvatars.map((source, index) => (
                                <Image
                                    key={index}
                                    source={source}
                                    style={[
                                        styles.avatar,
                                        { marginLeft: index === 0 ? 0 : -10, zIndex: visibleAvatars.length - index },
                                    ]}
                                    resizeMode="cover"
                                />
                            ))}
                            {extraMembers > 0 ? (
                                <View style={[styles.avatar, styles.avatarMore, { marginLeft: -10 }]}>
                                    <Text style={styles.avatarMoreText}>+{extraMembers}</Text>
                                </View>
                            ) : null}
                        </View>
                        <View style={styles.peopleCopy}>
                            <Text style={styles.peopleCount}>
                                {totalMembers} participant{totalMembers > 1 ? 's' : ''} inscrit{totalMembers > 1 ? 's' : ''}
                            </Text>
                            <Text style={styles.peopleMeta}>
                                {activeCount} actif{activeCount > 1 ? 's' : ''} cette semaine
                                {rankingReady
                                    ? ` · ${board.length} ${board.length > 1 ? 'divisions' : 'ligue'}`
                                    : ''}
                            </Text>
                        </View>
                        <MaterialCommunityIcons name="chevron-right" size={20} color="#52525B" />
                    </Pressable>

                    <View style={styles.hDivider} />

                    <View style={styles.section}>
                        <Text style={styles.sectionHeading}>À propos</Text>
                        <Text style={styles.description}>{season.description}</Text>
                    </View>

                    <View style={styles.specList}>
                        <View style={styles.specRow}>
                            <Text style={styles.specKey}>Cette semaine</Text>
                            <Text style={styles.specVal}>
                                {me?.weekLives ?? 0} lives · {me?.weekPoints ?? 0} pts
                            </Text>
                        </View>
                        <View style={styles.specRow}>
                            <Text style={styles.specKey}>Validation</Text>
                            <Text style={styles.specVal}>Lives valides uniquement</Text>
                        </View>
                        <View style={styles.specRow}>
                            <Text style={styles.specKey}>Mouvements</Text>
                            <Text style={styles.specVal}>Chaque lundi à 00:00</Text>
                        </View>
                        <View style={styles.specRow}>
                            <Text style={styles.specKey}>Inactivité</Text>
                            <Text style={styles.specVal}>
                                Descente en D{Math.max(1, board.length)}
                            </Text>
                        </View>
                        <View style={[styles.specRow, styles.specRowLast]}>
                            <Text style={styles.specKey}>Fin de saison</Text>
                            <Text style={styles.specVal}>Top 5 éligibles → Relève</Text>
                        </View>
                    </View>
                </View>
            </Animated.ScrollView>

            <Pressable
                onPress={() => {
                    if (!canStartSession) {
                        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                        return;
                    }
                    void Haptics.selectionAsync();
                    router.push('/(workout)/challenge-map');
                }}
                style={({ pressed }) => [
                    styles.mapBar,
                    !canStartSession && styles.mapBarLocked,
                    pressed && canStartSession && styles.pressed,
                ]}
            >
                <View style={styles.mapBarCopy}>
                    <Text style={styles.mapBarTitle}>Parcours</Text>
                    <Text style={styles.mapBarSub}>
                        {canStartSession
                            ? `Semaine ${week} / ${weeks}`
                            : 'En attente d’un autre participant'}
                    </Text>
                </View>
                <MaterialCommunityIcons
                    name={canStartSession ? 'chevron-up' : 'lock-outline'}
                    size={20}
                    color={canStartSession ? '#A1A1AA' : '#71717A'}
                />
            </Pressable>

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
    scroll: {
        paddingBottom: 88,
    },
    coverWrap: {
        width: '100%',
        backgroundColor: '#161618',
    },
    cover: {
        width: '100%',
        height: '100%',
        justifyContent: 'space-between',
    },
    coverImg: {
        width: '100%',
        height: '100%',
    },
    stickyHeader: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 20,
    },
    stickyBg: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: '#0D0D0E',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.08)',
    },
    topBar: {
        height: HEADER_BAR_H,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        gap: 10,
    },
    headerBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: 'rgba(13,13,14,0.48)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    stickyTitle: {
        flex: 1,
        color: '#FAFAFA',
        fontSize: 16,
        fontWeight: '700',
        textAlign: 'center',
        letterSpacing: -0.2,
    },
    coverTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        paddingHorizontal: 20,
        zIndex: 4,
    },
    lockedCta: {
        minHeight: 62,
        borderRadius: 14,
        backgroundColor: '#141416',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
        paddingHorizontal: 16,
        paddingVertical: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    lockedIcon: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: '#1C1C20',
        alignItems: 'center',
        justifyContent: 'center',
    },
    lockedTitle: {
        color: '#E4E4E7',
        fontSize: 14,
        fontWeight: '700',
    },
    lockedSub: {
        marginTop: 2,
        color: '#8E8E93',
        fontSize: 12,
        fontWeight: '500',
    },
    lockedAction: {
        color: COLORS.primary,
        fontSize: 13,
        fontWeight: '700',
    },
    weekPill: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 12,
        backgroundColor: 'rgba(13,13,14,0.48)',
    },
    weekText: {
        color: '#F4F4F5',
        fontSize: 12,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    coverCopy: {
        paddingHorizontal: 20,
        paddingBottom: 20,
        zIndex: 4,
    },
    kicker: {
        color: '#A1A1AA',
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 1,
        marginBottom: 6,
    },
    title: {
        color: '#FAFAFA',
        fontSize: 32,
        lineHeight: 36,
        fontWeight: '800',
        letterSpacing: -0.7,
    },
    dates: {
        marginTop: 6,
        color: '#A1A1AA',
        fontSize: 13,
        fontWeight: '500',
    },
    content: {
        paddingHorizontal: 20,
        paddingTop: 22,
    },
    metricsStrip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        backgroundColor: '#141416',
        borderRadius: 14,
        marginBottom: 16,
    },
    metricCol: {
        flex: 1,
        alignItems: 'center',
        gap: 3,
    },
    metricValue: {
        color: '#FAFAFA',
        fontSize: 22,
        fontWeight: '800',
        fontVariant: ['tabular-nums'],
        letterSpacing: -0.4,
    },
    metricSub: {
        color: '#71717A',
        fontSize: 14,
        fontWeight: '600',
    },
    metricLabel: {
        color: '#71717A',
        fontSize: 11,
        fontWeight: '500',
    },
    vDivider: {
        width: StyleSheet.hairlineWidth,
        height: 40,
        backgroundColor: 'rgba(255,255,255,0.09)',
    },
    cta: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: COLORS.primary,
        borderRadius: 14,
        paddingVertical: 15,
        paddingHorizontal: 18,
    },
    ctaPressed: {
        opacity: 0.9,
        transform: [{ scale: 0.99 }],
    },
    ctaTextWrap: {
        flex: 1,
        paddingRight: 12,
    },
    ctaTitle: {
        color: '#111111',
        fontSize: 16,
        fontWeight: '800',
    },
    ctaSub: {
        marginTop: 2,
        color: '#3F420B',
        fontSize: 12,
        fontWeight: '600',
    },
    hDivider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(255,255,255,0.08)',
        marginVertical: 20,
    },
    peopleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    avatarStack: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        borderWidth: 2,
        borderColor: '#0D0D0E',
    },
    avatarMore: {
        backgroundColor: '#27272A',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarMoreText: {
        color: '#E4E4E7',
        fontSize: 10,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
    },
    peopleCopy: {
        flex: 1,
    },
    peopleCount: {
        color: '#F4F4F5',
        fontSize: 14,
        fontWeight: '700',
    },
    peopleMeta: {
        marginTop: 2,
        color: '#71717A',
        fontSize: 12,
        fontWeight: '500',
    },
    section: {
        marginBottom: 20,
    },
    sectionHeading: {
        color: '#71717A',
        fontSize: 12,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.6,
        marginBottom: 8,
    },
    description: {
        color: '#D4D4D8',
        fontSize: 15,
        lineHeight: 22,
    },
    specList: {
        backgroundColor: '#141416',
        borderRadius: 14,
        paddingHorizontal: 16,
    },
    specRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 13,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.07)',
        gap: 12,
    },
    specRowLast: {
        borderBottomWidth: 0,
    },
    specKey: {
        color: '#71717A',
        fontSize: 13,
        fontWeight: '500',
    },
    specVal: {
        color: '#E4E4E7',
        fontSize: 13,
        fontWeight: '600',
        textAlign: 'right',
        fontVariant: ['tabular-nums'],
    },
    pressed: {
        opacity: 0.78,
    },
    mapBar: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 14,
        backgroundColor: '#141416',
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(255,255,255,0.09)',
    },
    mapBarLocked: {
        opacity: 0.9,
    },
    mapBarCopy: {
        gap: 2,
    },
    mapBarTitle: {
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '700',
    },
    mapBarSub: {
        color: '#0000',
        fontSize: 12,
        fontWeight: '500',
        fontVariant: ['tabular-nums'],
    },
});
