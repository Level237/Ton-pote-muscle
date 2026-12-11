import { COLORS } from '@/constants/colors';
import ChallengeTimeline from '@/features/workout/components/ChallengeTimeline';
import GradientScrim from '@/features/workout/components/GradientScrim';
import MoodFace, { type MoodKind } from '@/features/workout/components/MoodFace';
import { useProgramRuns } from '@/features/workout/data/programEnrollment';
import {
    programsById,
    programWorkoutCount,
    type ProgramSlot,
} from '@/features/workout/data/programs';
import { workoutsById } from '@/features/workout/data/workouts';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    Dimensions,
    Pressable,
    ScrollView,
    Share,
    StatusBar,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Step = 'recap' | 'roadmap';
const { height: SCREEN_H } = Dimensions.get('window');
const HERO_H = Math.min(Math.max(Math.round(SCREEN_H * 0.34), 240), 300);

const MOOD_OPTIONS: readonly { id: MoodKind; label: string }[] = [
    { id: 'hard', label: 'Trop difficile' },
    { id: 'perfect', label: 'Parfait' },
    { id: 'easy', label: 'Trop facile' },
];

const pad = (value: number) => String(Math.max(0, value)).padStart(2, '0');

function formatClock(totalSeconds: number): string {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${pad(mins)}:${pad(secs)}`;
}

export default function SessionCompleteScreen() {
    const insets = useSafeAreaInsets();
    const params = useLocalSearchParams<{
        programId?: string;
        workoutId?: string;
        day?: string;
        elapsedSeconds?: string;
        exercisesCount?: string;
        totalSets?: string;
        kcal?: string;
        previousCompleted?: string;
        newCompleted?: string;
    }>();

    const program = params.programId ? programsById[params.programId] : undefined;
    const workout = params.workoutId ? workoutsById[params.workoutId] : undefined;
    const runs = useProgramRuns();

    const elapsedSeconds = Math.max(1, Number(params.elapsedSeconds) || 0);
    const exercisesCount = Number(params.exercisesCount) || workout?.items.length || 0;
    const totalSets =
        Number(params.totalSets) ||
        workout?.items.reduce((sum, entry) => sum + entry.sets, 0) ||
        0;
    const kcal = Number(params.kcal) || 0;
    const dayNumber = Number(params.day) || 1;

    const workoutSlots = useMemo<ProgramSlot[]>(() => {
        if (!program) {
            return [];
        }
        return program.schedule.filter((slot) => slot.kind === 'workout' && slot.workoutId);
    }, [program]);

    const totalSessions = program ? programWorkoutCount(program) : Math.max(1, workoutSlots.length);
    const storedCompleted = program
        ? runs.find((run) => run.programId === program.id)?.completedSessions
        : undefined;

    const newCompleted = Math.min(
        totalSessions,
        storedCompleted ?? (Number(params.newCompleted) || 1),
    );
    const previousCompleted = Math.max(
        0,
        Math.min(newCompleted - 1, Number(params.previousCompleted) || Math.max(0, newCompleted - 1)),
    );

    const [step, setStep] = useState<Step>('recap');
    const [mood, setMood] = useState<MoodKind>('perfect');
    const roadmapScrollRef = useRef<ScrollView>(null);

    const recapReveal = useSharedValue(0);
    useEffect(() => {
        recapReveal.value = withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) });
    }, [recapReveal]);
    const recapContentAnim = useAnimatedStyle(() => ({
        opacity: recapReveal.value,
        transform: [{ translateY: (1 - recapReveal.value) * 16 }],
    }));

    // Animations étape 2 (Progression réelle sur la roadmap du programme)
    const oldRatio = totalSessions > 0 ? previousCompleted / totalSessions : 0;
    const newRatio = totalSessions > 0 ? newCompleted / totalSessions : 1;

    const barProgress = useSharedValue(oldRatio);
    const isProgramFinished = newCompleted >= totalSessions;

    useEffect(() => {
        if (step !== 'roadmap') {
            return;
        }
        barProgress.value = oldRatio;

        const initialY = Math.max(0, previousCompleted * 108 - 110);
        const targetY = Math.max(0, newCompleted * 108 - 110);

        const scrollInit = requestAnimationFrame(() => {
            roadmapScrollRef.current?.scrollTo({ y: initialY, animated: false });
        });

        const barTimer = setTimeout(() => {
            barProgress.value = withTiming(newRatio, {
                duration: 680,
                easing: Easing.inOut(Easing.cubic),
            });
            roadmapScrollRef.current?.scrollTo({ y: targetY, animated: true });
        }, 520);

        return () => {
            cancelAnimationFrame(scrollInit);
            clearTimeout(barTimer);
        };
    }, [barProgress, newCompleted, newRatio, oldRatio, previousCompleted, step]);

    const barFillStyle = useAnimatedStyle(() => ({
        width: `${Math.round(barProgress.value * 100)}%`,
    }));

    const progressPercent =
        totalSessions > 0 ? Math.round((newCompleted / totalSessions) * 100) : 100;
    const remainingSessions = Math.max(0, totalSessions - newCompleted);
    const heroSource = program?.image ?? require('@/assets/images/workout1.jpg');

    const handleShare = () => {
        void Haptics.selectionAsync();
        const label = workout?.title ?? 'Séance terminée';
        void Share.share({
            message: `${label} terminée sur Ton Pote Musclé · ${exercisesCount} exercices, ${kcal} kcal en ${formatClock(elapsedSeconds)}.`,
        }).catch(() => undefined);
    };

    const handleContinue = () => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        if (step === 'recap' && program && workoutSlots.length > 0) {
            setStep('roadmap');
            return;
        }
        router.replace('/(home)');
    };

    const handleOpenProgram = () => {
        void Haptics.selectionAsync();
        if (program) {
            router.replace({
                pathname: '/(workout)/challenge-detail',
                params: { id: program.id, kind: 'program', title: program.title },
            });
            return;
        }
        router.replace('/(home)');
    };

    if (step === 'recap') {
        return (
            <View style={styles.root}>
                <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 96 }}
                >
                    {/* Hero photo fondu dans le fond #0D0D0E */}
                    <View style={[styles.hero, { height: HERO_H + insets.top }]}>
                        <Image
                            source={heroSource}
                            style={StyleSheet.absoluteFill}
                            contentFit="cover"
                            contentPosition="top"
                        />
                        <GradientScrim rgb="13,13,14" direction="top" heightPercent="36%" maxAlpha={0.62} />
                        <GradientScrim rgb="13,13,14" direction="bottom" heightPercent="78%" />

                        <View style={[styles.heroBar, { paddingTop: insets.top + 10 }]}>
                            <Pressable
                                onPress={() => {
                                    void Haptics.selectionAsync();
                                    router.replace('/(home)');
                                }}
                                hitSlop={12}
                                accessibilityRole="button"
                                accessibilityLabel="Retour à l'accueil"
                                style={({ pressed }) => [styles.heroBarBtn, pressed && styles.pressed]}
                            >
                                <MaterialCommunityIcons name="arrow-left" size={20} color="#FAFAFA" />
                            </Pressable>

                            <Pressable
                                onPress={handleShare}
                                hitSlop={12}
                                accessibilityRole="button"
                                accessibilityLabel="Partager la séance"
                                style={({ pressed }) => [styles.heroBarBtn, pressed && styles.pressed]}
                            >
                                <MaterialCommunityIcons name="share-variant-outline" size={19} color="#FAFAFA" />
                            </Pressable>
                        </View>

                        <View style={styles.heroCopy}>
                            <Text style={styles.heroKicker} numberOfLines={1}>
                                {program ? `JOUR ${dayNumber} · ${program.title.toUpperCase()}` : 'SÉANCE TERMINÉE'}
                            </Text>
                            <Text style={styles.heroTitle}>
                                Bien joué, tu as terminé !
                            </Text>
                            <Text style={styles.heroSub} numberOfLines={1}>
                                {workout?.title ?? 'Entraînement'}
                            </Text>
                        </View>
                    </View>

                    <Animated.View style={[styles.recapBody, recapContentAnim]}>
                        {/* Bandeau métriques (aligné sur ChallengeHome / MemberProfile) */}
                        <View style={styles.statsCard}>
                            <View style={styles.statCol}>
                                <Text style={styles.statValue}>{exercisesCount}</Text>
                                <Text style={styles.statLabel}>Exercices</Text>
                            </View>
                            <View style={styles.statDivider} />
                            <View style={styles.statCol}>
                                <Text style={styles.statValue}>{kcal}</Text>
                                <Text style={styles.statLabel}>Calories</Text>
                            </View>
                            <View style={styles.statDivider} />
                            <View style={styles.statCol}>
                                <Text style={styles.statValue}>{formatClock(elapsedSeconds)}</Text>
                                <Text style={styles.statLabel}>Durée</Text>
                            </View>
                        </View>

                        {/* Ressenti avec visages expressifs */}
                        <View style={styles.moodCard}>
                            <Text style={styles.cardTitle}>Comment tu te sens ?</Text>
                            <Text style={styles.cardText}>
                                Ton retour aide à calibrer tes prochaines séances.
                            </Text>

                            <View style={styles.moodRow}>
                                {MOOD_OPTIONS.map((option) => {
                                    const active = mood === option.id;
                                    return (
                                        <Pressable
                                            key={option.id}
                                            onPress={() => {
                                                void Haptics.selectionAsync();
                                                setMood(option.id);
                                            }}
                                            accessibilityRole="radio"
                                            accessibilityState={{ selected: active }}
                                            accessibilityLabel={option.label}
                                            style={styles.moodItem}
                                        >
                                            <MoodFace kind={option.id} active={active} />
                                            <Text style={[styles.moodLabel, active && styles.moodLabelActive]}>
                                                {option.label}
                                            </Text>
                                        </Pressable>
                                    );
                                })}
                            </View>
                        </View>

                        {/* Détails compacts de la séance */}
                        <View style={styles.specList}>
                            <View style={[styles.specRow, !program && styles.specRowLast]}>
                                <Text style={styles.specKey}>Séries validées</Text>
                                <Text style={styles.specVal}>{totalSets}</Text>
                            </View>
                            {program ? (
                                <View style={[styles.specRow, styles.specRowLast]}>
                                    <Text style={styles.specKey}>Avancement</Text>
                                    <Text style={styles.specVal}>
                                        {newCompleted}/{totalSessions} séances
                                    </Text>
                                </View>
                            ) : null}
                        </View>
                    </Animated.View>
                </ScrollView>

                <View style={[styles.fixedFooter, { paddingBottom: Math.max(insets.bottom, 14) }]}>
                    <Pressable
                        onPress={handleContinue}
                        style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
                    >
                        <Text style={styles.primaryLabel}>Continuer</Text>
                        <MaterialCommunityIcons name="arrow-right" size={20} color="#111111" />
                    </Pressable>
                </View>
            </View>
        );
    }

    return (
        <View style={[styles.root, { paddingTop: insets.top + 8 }]}>
            <StatusBar barStyle="light-content" />

            <View style={styles.roadmapHeader}>
                <View style={styles.roadmapNavRow}>
                    <Pressable
                        onPress={() => {
                            void Haptics.selectionAsync();
                            setStep('recap');
                        }}
                        hitSlop={10}
                        accessibilityRole="button"
                        accessibilityLabel="Retour au récapitulatif"
                        style={({ pressed }) => [styles.roadmapBackBtn, pressed && styles.pressed]}
                    >
                        <MaterialCommunityIcons name="arrow-left" size={20} color="#FAFAFA" />
                    </Pressable>

                    <Text style={styles.roadmapProgram} numberOfLines={1}>
                        {program?.title ?? 'Programme'}
                    </Text>

                    <Text
                        style={styles.roadmapTally}
                        accessibilityLabel={`${newCompleted} séances sur ${totalSessions}`}
                    >
                        {newCompleted}/{totalSessions}
                    </Text>
                </View>

                <Text style={styles.roadmapTitle} accessibilityRole="header">
                    {isProgramFinished ? 'Programme terminé !' : 'Vous y êtes presque !'}
                </Text>

                <Text style={styles.roadmapSub}>
                    {isProgramFinished
                        ? 'Toutes les séances du programme sont validées.'
                        : `Plus que ${remainingSessions} séance${remainingSessions > 1 ? 's' : ''} pour terminer ce programme.`}
                </Text>

                <View style={styles.progressRow}>
                    <View
                        style={styles.globalTrack}
                        accessibilityRole="progressbar"
                        accessibilityValue={{ min: 0, max: 100, now: progressPercent }}
                    >
                        <Animated.View style={[styles.globalFill, barFillStyle]} />
                    </View>
                    <Text style={styles.progressPct}>{progressPercent} %</Text>
                </View>
            </View>

            <View style={styles.roadmapStage}>
                <ScrollView
                    ref={roadmapScrollRef}
                    showsVerticalScrollIndicator={false}
                    style={styles.roadmapScroll}
                    contentContainerStyle={styles.roadmapScrollContent}
                >
                    {program ? (
                        <ChallengeTimeline
                            program={program}
                            completedSessions={newCompleted}
                            fromCompleted={previousCompleted}
                        />
                    ) : null}
                </ScrollView>

                <GradientScrim rgb="13,13,14" direction="top" heightPercent="8%" maxAlpha={0.9} />
                <GradientScrim rgb="13,13,14" direction="bottom" heightPercent="10%" maxAlpha={0.95} />
            </View>

            <View style={[styles.roadmapFooter, { paddingBottom: Math.max(insets.bottom, 16) }]}>
                <Pressable
                    onPress={handleOpenProgram}
                    accessibilityRole="button"
                    accessibilityLabel="Voir mon programme"
                    style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
                >
                    <Text style={styles.primaryLabel}>Voir mon programme</Text>
                    <MaterialCommunityIcons name="arrow-right" size={20} color="#111111" />
                </Pressable>

                <Pressable
                    onPress={() => {
                        void Haptics.selectionAsync();
                        router.replace('/(home)');
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Retour à l'accueil"
                    style={({ pressed }) => [styles.secondaryLink, pressed && styles.pressed]}
                >
                    <Text style={styles.secondaryLinkLabel}>Retour à l’accueil</Text>
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#0D0D0E',
    },
    hero: {
        width: '100%',
        backgroundColor: '#141416',
        justifyContent: 'space-between',
        overflow: 'hidden',
    },
    heroBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        zIndex: 5,
    },
    heroBarBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: 'rgba(13,13,14,0.48)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    heroCopy: {
        paddingHorizontal: 20,
        paddingBottom: 20,
        zIndex: 5,
    },
    heroKicker: {
        color: '#A1A1AA',
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 1,
        marginBottom: 6,
    },
    heroTitle: {
        color: '#FAFAFA',
        fontSize: 30,
        lineHeight: 34,
        fontWeight: '800',
        letterSpacing: -0.7,
    },
    heroSub: {
        marginTop: 6,
        color: '#D4D4D8',
        fontSize: 14,
        fontWeight: '500',
    },
    recapBody: {
        paddingHorizontal: 20,
        paddingTop: 4,
        gap: 14,
    },
    statsCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#141416',
        borderRadius: 14,
        paddingVertical: 16,
    },
    statCol: {
        flex: 1,
        alignItems: 'center',
        gap: 3,
    },
    statValue: {
        color: '#FAFAFA',
        fontSize: 22,
        fontWeight: '800',
        letterSpacing: -0.4,
        fontVariant: ['tabular-nums'],
    },
    statLabel: {
        color: '#71717A',
        fontSize: 11,
        fontWeight: '500',
    },
    statDivider: {
        width: StyleSheet.hairlineWidth,
        height: 28,
        backgroundColor: 'rgba(255,255,255,0.09)',
    },
    moodCard: {
        backgroundColor: '#141416',
        borderRadius: 14,
        paddingHorizontal: 18,
        paddingVertical: 18,
    },
    cardTitle: {
        color: '#FAFAFA',
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    cardText: {
        marginTop: 4,
        color: '#71717A',
        fontSize: 13,
        lineHeight: 18,
    },
    moodRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 20,
    },
    moodItem: {
        flex: 1,
        alignItems: 'center',
        gap: 10,
    },
    moodLabel: {
        color: '#71717A',
        fontSize: 12,
        fontWeight: '500',
    },
    moodLabelActive: {
        color: '#FAFAFA',
        fontWeight: '700',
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
        fontVariant: ['tabular-nums'],
    },
    fixedFooter: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: 20,
        paddingTop: 12,
        backgroundColor: '#0D0D0E',
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(255,255,255,0.08)',
    },
    roadmapHeader: {
        paddingHorizontal: 20,
        paddingTop: 6,
        paddingBottom: 16,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.08)',
    },
    roadmapNavRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        marginBottom: 16,
    },
    roadmapBackBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: '#18181B',
        alignItems: 'center',
        justifyContent: 'center',
    },
    roadmapProgram: {
        flex: 1,
        color: '#A1A1AA',
        fontSize: 13,
        fontWeight: '600',
        textAlign: 'center',
    },
    roadmapTally: {
        minWidth: 38,
        color: '#FAFAFA',
        fontSize: 13,
        fontWeight: '700',
        textAlign: 'right',
        fontVariant: ['tabular-nums'],
    },
    roadmapTitle: {
        color: '#FAFAFA',
        fontSize: 28,
        lineHeight: 33,
        fontWeight: '800',
        letterSpacing: -0.6,
    },
    roadmapSub: {
        marginTop: 4,
        color: '#A1A1AA',
        fontSize: 14,
        lineHeight: 20,
        fontWeight: '500',
    },
    progressRow: {
        marginTop: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    globalTrack: {
        flex: 1,
        height: 5,
        borderRadius: 3,
        backgroundColor: '#1C1C20',
        overflow: 'hidden',
    },
    globalFill: {
        height: '100%',
        borderRadius: 3,
        backgroundColor: COLORS.primary,
    },
    progressPct: {
        color: '#E4E4E7',
        fontSize: 12,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
        minWidth: 34,
        textAlign: 'right',
    },
    roadmapStage: {
        flex: 1,
        position: 'relative',
    },
    roadmapScroll: {
        flex: 1,
    },
    roadmapScrollContent: {
        paddingTop: 12,
        paddingBottom: 28,
    },
    roadmapFooter: {
        paddingHorizontal: 20,
        paddingTop: 12,
        backgroundColor: '#0D0D0E',
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(255,255,255,0.08)',
        gap: 6,
    },
    primaryBtn: {
        minHeight: 54,
        borderRadius: 14,
        backgroundColor: COLORS.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    primaryLabel: {
        color: '#111111',
        fontSize: 16,
        fontWeight: '800',
    },
    secondaryLink: {
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    secondaryLinkLabel: {
        color: '#A1A1AA',
        fontSize: 14,
        fontWeight: '600',
    },
    pressed: {
        opacity: 0.85,
        transform: [{ scale: 0.99 }],
    },
});
