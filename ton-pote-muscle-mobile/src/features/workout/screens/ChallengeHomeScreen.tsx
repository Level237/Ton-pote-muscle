import { COLORS } from '@/constants/colors';
import GradientScrim from '@/features/workout/components/GradientScrim';
import LeagueEmblem from '@/features/workout/components/LeagueEmblem';
import { defis } from '@/features/workout/constants/images';
import { boardForChallenge, CURRENT_USER_ID } from '@/features/workout/data/challengeMembers';
import {
    challengeDurationLabel,
    challengeWeekCount,
    challengeWeekIndex,
    type ChallengeSeason,
} from '@/features/workout/data/challenges';
import { findMemberLeague, leagueTier } from '@/features/workout/data/leagues';
import {
    firstWorkoutSlot,
    programSessionMinutes,
    programsById,
} from '@/features/workout/data/programs';
import { workoutsById } from '@/features/workout/data/workouts';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React from 'react';
import {
    Dimensions,
    Image,
    ImageBackground,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { height: SCREEN_H } = Dimensions.get('window');
const COVER_H = Math.round(SCREEN_H * 0.46);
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
    const board = boardForChallenge(season.id);
    const mine = findMemberLeague(board, CURRENT_USER_ID);
    const totalMembers =
        board.reduce((sum, league) => sum + league.members.length, 0) || season.joinedCount;
    const inactiveCount = board.reduce(
        (sum, league) => sum + league.members.filter((m) => m.inactive).length,
        0,
    );
    const activeCount = totalMembers - inactiveCount;
    const week = challengeWeekIndex(season);
    const weeks = challengeWeekCount(season);
    const duration = challengeDurationLabel(season);
    const program = programsById[season.programId];
    const firstSlot = program ? firstWorkoutSlot(program) : undefined;
    const todayWorkout = firstSlot?.workoutId ? workoutsById[firstSlot.workoutId] : undefined;
    const sessionMins = program ? programSessionMinutes(program) : 0;
    const me = mine?.league.members.find((member) => member.isCurrentUser);
    const extraMembers = Math.max(0, totalMembers - AVATARS.length);

    const startSession = () => {
        if (!program || !firstSlot?.workoutId) {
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
            <ScrollView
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
                        <GradientScrim rgb="13,13,14" heightPercent="58%" />

                        <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
                            <Pressable
                                onPress={() => router.replace('/(home)')}
                                hitSlop={12}
                                style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
                            >
                                <MaterialCommunityIcons name="arrow-left" size={20} color="#F4F4F5" />
                            </Pressable>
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
                            <View style={styles.metricCol}>
                                <Text style={styles.metricValue}>
                                    {mine.rank}
                                    <Text style={styles.metricSub}>/{mine.league.members.length}</Text>
                                </Text>
                                <Text style={styles.metricLabel}>Classement</Text>
                            </View>
                            <View style={styles.vDivider} />
                            <View style={styles.metricCol}>
                                <Text style={styles.metricValue}>{me?.seasonPoints ?? 0}</Text>
                                <Text style={styles.metricLabel}>Points</Text>
                            </View>
                        </Pressable>
                    ) : null}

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

                    <View style={styles.hDivider} />

                    <Pressable
                        onPress={() => router.push('/(workout)/challenge/participants')}
                        style={({ pressed }) => [styles.peopleRow, pressed && styles.pressed]}
                    >
                        <View style={styles.avatarStack}>
                            {AVATARS.map((source, index) => (
                                <Image
                                    key={index}
                                    source={source}
                                    style={[
                                        styles.avatar,
                                        { marginLeft: index === 0 ? 0 : -10, zIndex: AVATARS.length - index },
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
                            <Text style={styles.peopleCount}>{totalMembers} participants inscrits</Text>
                            <Text style={styles.peopleMeta}>
                                {activeCount} actifs cette semaine · {board.length} divisions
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
            </ScrollView>

            <Pressable
                onPress={() => {
                    void Haptics.selectionAsync();
                    router.push('/(workout)/challenge-map');
                }}
                style={({ pressed }) => [styles.mapBar, pressed && styles.pressed]}
            >
                <View style={styles.mapBarCopy}>
                    <Text style={styles.mapBarTitle}>Parcours</Text>
                    <Text style={styles.mapBarSub}>
                        Semaine {week} / {weeks}
                    </Text>
                </View>
                <MaterialCommunityIcons name="chevron-up" size={20} color="#A1A1AA" />
            </Pressable>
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
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        zIndex: 4,
    },
    backBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: 'rgba(13,13,14,0.48)',
        alignItems: 'center',
        justifyContent: 'center',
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
    mapBarCopy: {
        gap: 2,
    },
    mapBarTitle: {
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '700',
    },
    mapBarSub: {
        color: '#71717A',
        fontSize: 12,
        fontWeight: '500',
        fontVariant: ['tabular-nums'],
    },
});
