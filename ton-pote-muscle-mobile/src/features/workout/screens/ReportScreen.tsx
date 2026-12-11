import { COLORS } from '@/constants/colors';
import GradientScrim from '@/features/workout/components/GradientScrim';
import {
    setActiveChallengeId,
    useJoinedChallenges,
} from '@/features/workout/data/challengeEnrollment';
import { buildChallengeJourney } from '@/features/workout/data/challengeJourney';
import {
    challengeById,
    challengeWeekCount,
    challengeWeekIndex,
} from '@/features/workout/data/challenges';
import { useProgramRuns } from '@/features/workout/data/programEnrollment';
import { programsById, programWorkoutCount } from '@/features/workout/data/programs';
import {
    computeStreaks,
    dayKeyFromDate,
    useAllTracedSessions,
} from '@/features/workout/data/workoutHistory';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import {
    FlatList,
    ImageBackground,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    View,
    useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const WEEKDAYS_SHORT = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'] as const;
const CARD_GAP = 12;

type CarouselCardItem = {
    id: string;
    badge: string;
    title: string;
    meta: string;
    percent: number;
    image: number;
    onPress: () => void;
};

export default function ReportScreen() {
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const cardWidth = Math.round(width * 0.72);
    const sessions = useAllTracedSessions();
    const programRuns = useProgramRuns();
    const joinedChallenges = useJoinedChallenges();

    const totals = useMemo(() => {
        let exercises = 0;
        let kcal = 0;
        let seconds = 0;
        for (const s of sessions) {
            exercises += s.exercisesCount;
            kcal += s.kcal;
            seconds += s.durationSeconds;
        }
        return {
            exercises,
            kcal,
            minutes: Math.round(seconds / 60),
        };
    }, [sessions]);

    const { currentStreak, bestStreak, activeDays } = useMemo(
        () => computeStreaks(sessions),
        [sessions],
    );

    const lastSevenDays = useMemo(() => {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        return Array.from({ length: 7 }, (_, idx) => {
            const d = new Date(today);
            d.setDate(d.getDate() - (6 - idx));
            const key = dayKeyFromDate(d);
            return {
                key,
                weekday: WEEKDAYS_SHORT[d.getDay()],
                date: d.getDate(),
                done: activeDays.has(key),
                isToday: idx === 6,
            };
        });
    }, [activeDays]);

    const programCards = useMemo<CarouselCardItem[]>(() => {
        const list: CarouselCardItem[] = [];
        for (const run of programRuns) {
            const program = programsById[run.programId];
            if (!program?.image) {
                continue;
            }
            const total = programWorkoutCount(program);
            const pct =
                total > 0 ? Math.min(100, Math.round((run.completedSessions / total) * 100)) : 0;
            list.push({
                id: program.id,
                badge: 'Programme',
                title: program.title,
                meta: `${run.completedSessions}/${total} séances`,
                percent: pct,
                image: program.image,
                onPress: () => {
                    router.push({
                        pathname: '/(workout)/challenge-detail',
                        params: {
                            id: program.id,
                            kind: 'program',
                            title: program.title,
                        },
                    });
                },
            });
        }
        return list;
    }, [programRuns]);

    const challengeCards = useMemo<CarouselCardItem[]>(() => {
        const list: CarouselCardItem[] = [];
        for (const id of joinedChallenges) {
            const season = challengeById[id];
            if (!season) {
                continue;
            }
            const journey = buildChallengeJourney(season);
            const week = challengeWeekIndex(season);
            const weeks = challengeWeekCount(season);
            const pct =
                journey.totalSessions > 0
                    ? Math.min(100, Math.round((journey.doneCount / journey.totalSessions) * 100))
                    : 0;
            list.push({
                id: season.id,
                badge: season.palier,
                title: season.title,
                meta: `Sem. ${week}/${weeks} · ${journey.doneCount}/${journey.totalSessions}`,
                percent: pct,
                image: season.image,
                onPress: () => {
                    setActiveChallengeId(season.id);
                    router.push('/(workout)/challenge');
                },
            });
        }
        return list;
    }, [joinedChallenges]);

    const openHistory = () => {
        void Haptics.selectionAsync();
        router.push('/(workout)/history');
    };

    const renderCarouselCard = ({ item }: { item: CarouselCardItem }) => (
        <Pressable
            onPress={() => {
                void Haptics.selectionAsync();
                item.onPress();
            }}
            style={({ pressed }) => [
                styles.carouselCard,
                { width: cardWidth, marginRight: CARD_GAP },
                pressed && styles.pressed,
            ]}
        >
            <ImageBackground
                source={item.image}
                style={styles.carouselCover}
                imageStyle={styles.carouselCoverImg}
            >
                <GradientScrim rgb="13,13,14" heightPercent="78%" />
                <View style={styles.carouselTop}>
                    <View style={styles.badge}>
                        <Text style={styles.badgeLabel}>{item.badge}</Text>
                    </View>
                    <Text style={styles.carouselPercent}>{item.percent} %</Text>
                </View>
                <View style={styles.carouselBottom}>
                    <Text style={styles.carouselTitle} numberOfLines={1}>
                        {item.title}
                    </Text>
                    <Text style={styles.carouselMeta} numberOfLines={1}>
                        {item.meta}
                    </Text>
                    <View style={styles.carouselTrack}>
                        <View style={[styles.carouselFill, { width: `${item.percent}%` }]} />
                    </View>
                </View>
            </ImageBackground>
        </Pressable>
    );

    const bottomSpacer = Math.max(insets.bottom, 8) + 76;

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <StatusBar barStyle="light-content" />

            {/* Header fixe */}
            <View style={styles.fixedHeader}>
                <Text style={styles.headerTitle} accessibilityRole="header">
                    Rapport
                </Text>
                <Pressable
                    onPress={openHistory}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Ouvrir l'historique"
                    style={({ pressed }) => [styles.headerAction, pressed && styles.pressed]}
                >
                    <Text style={styles.headerActionText}>Historique</Text>
                    <MaterialCommunityIcons name="chevron-right" size={17} color={COLORS.primary} />
                </Pressable>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingTop: 18, paddingBottom: bottomSpacer }}
            >
                {/* Synthèse ouverte */}
                <View style={styles.padded}>
                    <View style={styles.metricsStrip}>
                        <View style={styles.metricCol}>
                            <Text style={styles.metricValue}>{totals.exercises}</Text>
                            <Text style={styles.metricLabel}>Exercices</Text>
                        </View>

                        <View style={styles.vDivider} />

                        <View style={styles.metricCol}>
                            <Text style={styles.metricValue}>{totals.kcal}</Text>
                            <Text style={styles.metricLabel}>Calories</Text>
                        </View>

                        <View style={styles.vDivider} />

                        <View style={styles.metricCol}>
                            <Text style={styles.metricValue}>{totals.minutes}</Text>
                            <Text style={styles.metricLabel}>Minutes</Text>
                        </View>
                    </View>
                </View>

                {/* Activité sur 7 jours */}
                <View style={[styles.section, styles.padded]}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Activité</Text>
                        <Pressable onPress={openHistory} hitSlop={8}>
                            <Text style={styles.sectionLink}>Tous les enregistrements</Text>
                        </Pressable>
                    </View>

                    <Pressable
                        onPress={openHistory}
                        style={({ pressed }) => [styles.activityBlock, pressed && styles.pressed]}
                    >
                        <View style={styles.weekStrip}>
                            {lastSevenDays.map((day) => (
                                <View key={day.key} style={styles.dayCol}>
                                    <Text style={styles.dayName}>{day.weekday}</Text>
                                    <View
                                        style={[
                                            styles.dayMark,
                                            day.done && styles.dayMarkDone,
                                            day.isToday && !day.done && styles.dayMarkToday,
                                        ]}
                                    >
                                        {day.done ? (
                                            <MaterialCommunityIcons
                                                name="check"
                                                size={15}
                                                color="#111111"
                                            />
                                        ) : (
                                            <Text
                                                style={[
                                                    styles.dayNum,
                                                    day.isToday && styles.dayNumToday,
                                                ]}
                                            >
                                                {day.date}
                                            </Text>
                                        )}
                                    </View>
                                </View>
                            ))}
                        </View>

                        <View style={styles.streakRow}>
                            <View style={styles.streakPair}>
                                <Text style={styles.streakLabel}>Série en cours</Text>
                                <Text style={styles.streakValue}>
                                    {currentStreak} {currentStreak > 1 ? 'jours' : 'jour'}
                                </Text>
                            </View>
                            <View style={[styles.streakPair, styles.streakRight]}>
                                <Text style={styles.streakLabel}>Record</Text>
                                <Text style={styles.streakValue}>
                                    {bestStreak} {bestStreak > 1 ? 'jours' : 'jour'}
                                </Text>
                            </View>
                        </View>
                    </Pressable>
                </View>

                {/* Carrousel horizontal Programmes */}
                <View style={styles.section}>
                    <View style={[styles.sectionHeader, styles.padded]}>
                        <Text style={styles.sectionTitle}>Programmes</Text>
                        <Text style={styles.sectionCount}>{programCards.length}</Text>
                    </View>

                    {programCards.length === 0 ? (
                        <Text style={[styles.emptyText, styles.padded]}>
                            Aucun programme démarré.
                        </Text>
                    ) : (
                        <FlatList
                            data={programCards}
                            keyExtractor={(item) => item.id}
                            renderItem={renderCarouselCard}
                            horizontal
                            nestedScrollEnabled
                            showsHorizontalScrollIndicator={false}
                            decelerationRate="fast"
                            snapToInterval={cardWidth + CARD_GAP}
                            snapToAlignment="start"
                            contentContainerStyle={styles.carouselList}
                        />
                    )}
                </View>

                {/* Carrousel horizontal Défis */}
                <View style={styles.section}>
                    <View style={[styles.sectionHeader, styles.padded]}>
                        <Text style={styles.sectionTitle}>Défis</Text>
                        <Text style={styles.sectionCount}>{challengeCards.length}</Text>
                    </View>

                    {challengeCards.length === 0 ? (
                        <Text style={[styles.emptyText, styles.padded]}>
                            Aucun défi rejoint pour le moment.
                        </Text>
                    ) : (
                        <FlatList
                            data={challengeCards}
                            keyExtractor={(item) => item.id}
                            renderItem={renderCarouselCard}
                            horizontal
                            nestedScrollEnabled
                            showsHorizontalScrollIndicator={false}
                            decelerationRate="fast"
                            snapToInterval={cardWidth + CARD_GAP}
                            snapToAlignment="start"
                            contentContainerStyle={styles.carouselList}
                        />
                    )}
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#0D0D0E',
    },
    fixedHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 14,
        backgroundColor: '#0D0D0E',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.08)',
    },
    headerTitle: {
        color: '#FAFAFA',
        fontSize: 22,
        fontWeight: '800',
        letterSpacing: -0.4,
    },
    headerAction: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
    },
    headerActionText: {
        color: COLORS.primary,
        fontSize: 13,
        fontWeight: '600',
    },
    padded: {
        paddingHorizontal: 20,
    },
    metricsStrip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingBottom: 20,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.08)',
        marginBottom: 24,
    },
    metricCol: {
        flex: 1,
        alignItems: 'center',
        gap: 3,
    },
    metricValue: {
        color: '#FAFAFA',
        fontSize: 24,
        fontWeight: '800',
        letterSpacing: -0.5,
        fontVariant: ['tabular-nums'],
    },
    metricLabel: {
        color: '#71717A',
        fontSize: 12,
        fontWeight: '500',
    },
    vDivider: {
        width: StyleSheet.hairlineWidth,
        height: 30,
        backgroundColor: 'rgba(255,255,255,0.08)',
    },
    section: {
        marginBottom: 26,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    sectionTitle: {
        color: '#FAFAFA',
        fontSize: 17,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    sectionLink: {
        color: COLORS.primary,
        fontSize: 13,
        fontWeight: '600',
    },
    sectionCount: {
        color: '#71717A',
        fontSize: 13,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    activityBlock: {
        borderTopWidth: StyleSheet.hairlineWidth,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
        paddingVertical: 14,
    },
    weekStrip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingBottom: 14,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.06)',
    },
    dayCol: {
        flex: 1,
        alignItems: 'center',
        gap: 8,
    },
    dayName: {
        color: '#71717A',
        fontSize: 11,
        fontWeight: '600',
    },
    dayMark: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dayMarkDone: {
        backgroundColor: COLORS.primary,
    },
    dayMarkToday: {
        borderWidth: 1.5,
        borderColor: '#FAFAFA',
    },
    dayNum: {
        color: '#D4D4D8',
        fontSize: 13,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    dayNumToday: {
        color: '#FAFAFA',
        fontWeight: '800',
    },
    streakRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 12,
    },
    streakPair: {
        gap: 2,
    },
    streakRight: {
        alignItems: 'flex-end',
    },
    streakLabel: {
        color: '#71717A',
        fontSize: 12,
        fontWeight: '500',
    },
    streakValue: {
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
    },
    carouselList: {
        paddingHorizontal: 20,
    },
    carouselCard: {
        height: 156,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: '#161618',
    },
    carouselCover: {
        flex: 1,
        justifyContent: 'space-between',
        padding: 14,
    },
    carouselCoverImg: {
        borderRadius: 16,
    },
    carouselTop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 4,
    },
    badge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        backgroundColor: 'rgba(13,13,14,0.58)',
    },
    badgeLabel: {
        color: '#F4F4F5',
        fontSize: 11,
        fontWeight: '600',
    },
    carouselPercent: {
        color: COLORS.primary,
        fontSize: 14,
        fontWeight: '800',
        fontVariant: ['tabular-nums'],
    },
    carouselBottom: {
        zIndex: 4,
        gap: 3,
    },
    carouselTitle: {
        color: '#FAFAFA',
        fontSize: 17,
        fontWeight: '800',
        letterSpacing: -0.3,
    },
    carouselMeta: {
        color: '#A1A1AA',
        fontSize: 12,
        fontWeight: '500',
        fontVariant: ['tabular-nums'],
    },
    carouselTrack: {
        marginTop: 6,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.22)',
        overflow: 'hidden',
    },
    carouselFill: {
        height: 4,
        borderRadius: 2,
        backgroundColor: COLORS.primary,
    },
    emptyText: {
        color: '#71717A',
        fontSize: 13,
        fontWeight: '500',
        paddingVertical: 8,
    },
    pressed: {
        opacity: 0.82,
    },
});
