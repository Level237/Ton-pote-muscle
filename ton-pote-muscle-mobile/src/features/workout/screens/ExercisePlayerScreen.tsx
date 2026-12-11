import { COLORS } from '@/constants/colors';
import {
    getAccountPreferences,
    updateAccountPreferences,
    useAccountPreferences,
} from '@/features/account/preferences';
import ExerciseLoopVideo from '@/features/workout/components/ExerciseLoopVideo';
import GradientScrim from '@/features/workout/components/GradientScrim';
import {
    exercisesBySlug,
    getExerciseAnimation,
    type ExerciseRecord,
} from '@/features/workout/data/exercises';
import {
    completeProgramSession,
    getProgramRuns,
    joinProgram,
} from '@/features/workout/data/programEnrollment';
import { programsById, programWorkoutCount } from '@/features/workout/data/programs';
import {
    workoutEstimatedKcal,
    workoutsById,
    type WorkoutItem,
} from '@/features/workout/data/workouts';
import { recordWorkoutHistory } from '@/features/workout/data/workoutHistory';
import {
    flushCoachForCountdown,
    speakCoach,
    speakCountdownDigit,
    stopCoach,
} from '@/features/workout/utils/voiceCoach';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    Dimensions,
    Modal,
    Pressable,
    ScrollView,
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

type Phase = 'prep' | 'work' | 'rest';

const PREP_SECONDS = 10;
const whistleSource = require('@/assets/sounds/whistle.wav');
const sessionStartSource = require('@/assets/sounds/session-start.wav');
const sessionEndSource = require('@/assets/sounds/session-end.wav');

const { height: SCREEN_H } = Dimensions.get('window');
const STAGE_H = Math.round(SCREEN_H * 0.48);

const pad = (value: number) => String(Math.max(0, value)).padStart(2, '0');

function formatClock(totalSeconds: number): string {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${pad(mins)}:${pad(secs)}`;
}

function prescriptionLabel(item: WorkoutItem): string {
    if (item.durationSeconds) {
        return `${item.durationSeconds}s`;
    }
    if (item.reps) {
        return `× ${item.reps}`;
    }
    return `${item.sets} séries`;
}

type InfoSheetProps = {
    visible: boolean;
    exercise: ExerciseRecord;
    onClose: () => void;
};

const ExerciseInfoSheet = ({ visible, exercise, onClose }: InfoSheetProps) => {
    const insets = useSafeAreaInsets();

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <View style={styles.modalRoot}>
                <Pressable onPress={onClose} style={StyleSheet.absoluteFill}>
                    <BlurView
                        intensity={40}
                        tint="dark"
                        blurMethod="dimezisBlurView"
                        style={StyleSheet.absoluteFill}
                    />
                    <View style={styles.modalDim} />
                </Pressable>

                <View style={[styles.infoSheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
                    <View style={styles.sheetHandle} />
                    <View style={styles.sheetHeader}>
                        <Text style={styles.sheetTitle}>{exercise.title}</Text>
                        <Pressable onPress={onClose} hitSlop={10} style={styles.sheetClose}>
                            <MaterialCommunityIcons name="close" size={18} color="#D4D4D8" />
                        </Pressable>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetBody}>
                        <Text style={styles.sheetDesc}>{exercise.description}</Text>

                        <View style={styles.sheetBlock}>
                            <Text style={styles.sheetKicker}>MISE EN PLACE</Text>
                            <Text style={styles.sheetText}>{exercise.audioPrep}</Text>
                        </View>

                        <View style={styles.sheetBlock}>
                            <Text style={styles.sheetKicker}>POINTS CLÉS</Text>
                            {exercise.audioCues.map((cue, idx) => (
                                <View key={idx} style={styles.cueRow}>
                                    <Text style={styles.cueIndex}>0{idx + 1}</Text>
                                    <Text style={styles.cueItem}>{cue}</Text>
                                </View>
                            ))}
                        </View>
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};

const ExercisePlayerScreen = () => {
    const insets = useSafeAreaInsets();
    const { programId, workoutId, day, index } = useLocalSearchParams<{
        programId: string;
        workoutId: string;
        day: string;
        index?: string;
    }>();

    const workout = workoutId ? workoutsById[workoutId] : undefined;
    const preferences = useAccountPreferences();
    const countedSession = useRef(false);
    const finishing = useRef(false);
    const finishTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const whistle = useAudioPlayer(whistleSource);
    const startAudio = useAudioPlayer(sessionStartSource);
    const endAudio = useAudioPlayer(sessionEndSource);
    const prepArmed = useRef(true);
    const clock = useRef(0);
    const expiredClock = useRef(-1);

    const [itemIndex, setItemIndex] = useState(Number(index) || 0);
    const [setIndex, setSetIndex] = useState(0);
    const [phase, setPhase] = useState<Phase>('prep');
    const [paused, setPaused] = useState(false);
    const [infoExercise, setInfoExercise] = useState<ExerciseRecord | null>(null);

    const [elapsedSession, setElapsedSession] = useState(0);
    const [elapsedSet, setElapsedSet] = useState(0);
    const [pauseBtnWidth, setPauseBtnWidth] = useState(0);

    const item: WorkoutItem | undefined = workout?.items[itemIndex];
    const exercise = item ? exercisesBySlug[item.exerciseSlug] : undefined;
    const isTimer = Boolean(item?.durationSeconds);
    const totalItems = workout?.items.length ?? 0;

    const initialDuration =
        phase === 'prep' ? PREP_SECONDS : phase === 'rest' ? item?.restSeconds ?? 0 : item?.durationSeconds ?? 0;
    const [phaseTotal, setPhaseTotal] = useState(initialDuration);
    const [remaining, setRemaining] = useState(initialDuration);

    const progress = useSharedValue(1);

    useEffect(() => {
        clock.current += 1;
        setPhaseTotal(initialDuration);
        setRemaining(initialDuration);
        setElapsedSet(0);
        progress.value = 1;
    }, [initialDuration, itemIndex, setIndex, phase, progress]);

    useEffect(() => {
        if (phaseTotal <= 0) {
            progress.value = 0;
            return;
        }
        const ratio = Math.max(0, Math.min(1, remaining / phaseTotal));
        progress.value = withTiming(ratio, {
            duration: 950,
            easing: Easing.linear,
        });
    }, [remaining, phaseTotal, progress]);

    const active = !paused && infoExercise === null;

    useEffect(() => {
        setAudioModeAsync({
            playsInSilentMode: true,
            interruptionMode: 'mixWithOthers',
        }).catch(() => undefined);
    }, []);

    useEffect(() => {
        return () => {
            stopCoach();
            if (finishTimer.current) {
                clearTimeout(finishTimer.current);
            }
        };
    }, []);

    useEffect(() => {
        if (!active) {
            stopCoach();
        }
    }, [active]);

    useEffect(() => {
        if (phase === 'prep') {
            prepArmed.current = true;
        }
    }, [phase, itemIndex]);

    const playClip = useCallback((player: ReturnType<typeof useAudioPlayer>) => {
        if (!getAccountPreferences().soundEffects) {
            return;
        }
        player
            .seekTo(0)
            .then(() => {
                player.play();
            })
            .catch(() => undefined);
    }, []);

    const playWhistle = useCallback(() => {
        playClip(whistle);
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, [playClip, whistle]);

    const startEffort = useCallback(() => {
        if (!prepArmed.current) {
            return;
        }
        prepArmed.current = false;
        playClip(startAudio);
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setPhase('work');
    }, [playClip, startAudio]);

    const prepBarStyle = useAnimatedStyle(() => ({
        transform: [{ scaleX: progress.value }],
    }));

    const workButtonFillStyle = useAnimatedStyle(() => ({
        width: `${Math.round(Math.max(0, Math.min(1, 1 - progress.value)) * 100)}%`,
    }));

    useEffect(() => {
        if (!active) {
            return;
        }
        const id = setInterval(() => {
            setElapsedSession((s) => s + 1);
            setElapsedSet((s) => s + 1);
        }, 1000);
        return () => clearInterval(id);
    }, [active]);

    useEffect(() => {
        if (!active) {
            return;
        }
        if (phase === 'work' && !isTimer) {
            return;
        }
        const tick = setInterval(() => {
            setRemaining((current) => {
                const next = Math.max(0, current - 1);
                if (current > 0 && next === 0) {
                    expiredClock.current = clock.current;
                }
                if (next > 0 && next <= 3) {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }
                return next;
            });
        }, 1000);
        return () => clearInterval(tick);
    }, [active, isTimer, phase]);

    const goNext = useCallback(() => {
        if (!workout || !item) {
            return;
        }
        if (phase === 'prep') {
            startEffort();
            return;
        }
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

        const hasMoreSets = setIndex < item.sets - 1;
        const hasMoreExercises = itemIndex < workout.items.length - 1;

        const finishSession = () => {
            if (finishing.current) {
                return;
            }
            finishing.current = true;
            stopCoach();
            const program = programId ? programsById[programId] : undefined;
            let previousCompleted = 0;
            let newCompleted = 1;
            if (program && !countedSession.current) {
                countedSession.current = true;
                joinProgram(program.id);
                const total = programWorkoutCount(program);
                const currentRun = getProgramRuns().find((run) => run.programId === program.id);
                previousCompleted = currentRun?.completedSessions ?? 0;
                completeProgramSession(program.id, total);
                newCompleted = Math.min(total, previousCompleted + 1);
            }
            const setsCount = workout.items.reduce((sum, entry) => sum + entry.sets, 0);
            const estimatedKcal = workoutEstimatedKcal(workout);
            const resolvedDay = Number(day) || newCompleted;

            recordWorkoutHistory({
                workoutId: workout.id,
                workoutTitle: workout.title,
                programId: program?.id,
                programTitle: program?.title,
                dayNumber: resolvedDay,
                durationSeconds: Math.max(1, elapsedSession),
                exercisesCount: workout.items.length,
                kcal: estimatedKcal,
            });

            playClip(endAudio);
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            finishTimer.current = setTimeout(() => {
                router.replace({
                    pathname: '/(workout)/session-complete',
                    params: {
                        programId: program?.id ?? '',
                        workoutId: workout.id,
                        day: String(Number(day) || newCompleted),
                        elapsedSeconds: String(Math.max(1, elapsedSession)),
                        exercisesCount: String(workout.items.length),
                        totalSets: String(setsCount),
                        kcal: String(estimatedKcal),
                        previousCompleted: String(previousCompleted),
                        newCompleted: String(newCompleted),
                    },
                });
            }, 950);
        };

        if (phase === 'work') {
            if (!hasMoreSets && !hasMoreExercises) {
                finishSession();
                return;
            }
            playClip(endAudio);
            if (item.restSeconds > 0) {
                setPhase('rest');
                return;
            }
        }

        if (hasMoreSets) {
            if (phase === 'rest') {
                playWhistle();
            }
            setPhase('work');
            setSetIndex((current) => current + 1);
            return;
        }
        if (hasMoreExercises) {
            setPhase('prep');
            setItemIndex((current) => current + 1);
            setSetIndex(0);
            return;
        }

        finishSession();
    }, [day, elapsedSession, endAudio, item, itemIndex, phase, playClip, playWhistle, programId, setIndex, startEffort, workout]);

    const goPrev = useCallback(() => {
        if (!workout) {
            return;
        }
        Haptics.selectionAsync();
        if (phase === 'prep') {
            if (itemIndex === 0) {
                return;
            }
            const previous = workout.items[itemIndex - 1];
            setItemIndex((i) => i - 1);
            setSetIndex(Math.max(0, previous.sets - 1));
            setPhase('work');
            return;
        }
        if (phase === 'rest') {
            setPhase('work');
            return;
        }
        if (setIndex > 0) {
            setSetIndex((s) => s - 1);
            setPhase('work');
            return;
        }
        setPhase('prep');
    }, [itemIndex, phase, setIndex, workout]);

    useEffect(() => {
        if (!active || remaining > 0 || expiredClock.current !== clock.current) {
            return;
        }
        if (phase === 'prep') {
            const next = setTimeout(() => startEffort(), 40);
            return () => clearTimeout(next);
        }
        if (phase === 'work' && !isTimer) {
            return;
        }
        const next = setTimeout(() => goNext(), 550);
        return () => clearTimeout(next);
    }, [active, goNext, isTimer, phase, remaining, startEffort]);

    const addRestTime = (delta: number) => {
        Haptics.selectionAsync();
        setRemaining((current) => {
            const next = Math.max(5, current + delta);
            setPhaseTotal((prev) => Math.max(prev, next));
            return next;
        });
    };

    const restartCurrentSet = () => {
        Haptics.selectionAsync();
        setPhaseTotal(initialDuration);
        setRemaining(initialDuration);
        setElapsedSet(0);
        progress.value = 1;
        setPaused(false);
    };

    const nextItem = useMemo(() => {
        if (!workout || !item) {
            return undefined;
        }
        return setIndex < item.sets - 1 ? item : workout.items[itemIndex + 1];
    }, [item, itemIndex, setIndex, workout]);

    const nextExercise = nextItem ? exercisesBySlug[nextItem.exerciseSlug] : undefined;

    const stageItem = phase === 'rest' ? nextItem ?? item : item;
    const stageExercise = phase === 'rest' ? nextExercise ?? exercise : exercise;
    const stageAnimation = useMemo(
        () => (stageItem ? getExerciseAnimation(stageItem.exerciseSlug) : undefined),
        [stageItem],
    );

    // Annonces vocales coordonnées aux transitions (concis en préparation, consignes en exécution)
    useEffect(() => {
        if (!active || !exercise || !stageExercise || !item) {
            return;
        }
        if (phase === 'prep') {
            const target = item.durationSeconds
                ? `${item.durationSeconds} secondes`
                : item.reps
                  ? `${item.reps} répétitions`
                  : `${item.sets} séries`;
            const intro = itemIndex === 0 ? 'Premier exercice' : 'Exercice suivant';
            speakCoach(`${intro} : ${exercise.title}, ${target}.`, {
                interrupt: true,
                rate: 1.04,
            });
            return;
        }
        if (phase === 'work') {
            const startLine = setIndex > 0 ? `Série ${setIndex + 1}, c'est parti !` : "C'est parti !";
            speakCoach(startLine, { interrupt: true, rate: 1.06, delayMs: 500 });
            return;
        }
        if (phase === 'rest') {
            speakCoach(`Repos. À suivre : ${stageExercise.title}.`, {
                interrupt: true,
                rate: 1.04,
                delayMs: 600,
            });
        }
    }, [active, exercise, item, itemIndex, phase, setIndex, stageExercise]);

    // Consignes d'exécution pendant l'effort (répétitions et séries chronométrées)
    useEffect(() => {
        if (!active || phase !== 'work' || !exercise) {
            return;
        }
        const primaryCue = exercise.audioCues[0] ?? exercise.audioPrep;
        const secondaryCue = exercise.audioCues[1] ?? exercise.audioPrep;

        if (!isTimer) {
            if (elapsedSet === 3 && primaryCue) {
                speakCoach(primaryCue, { rate: 1.04 });
            } else if (elapsedSet === 12) {
                speakCoach('Gardez le rythme, vous pouvez le faire !', { rate: 1.04 });
            } else if (elapsedSet === 20 && secondaryCue && secondaryCue !== primaryCue) {
                speakCoach(secondaryCue, { rate: 1.04 });
            }
            return;
        }

        // Séries chronométrées : consigne technique au début si la série laisse le temps avant le 3-2-1
        if (elapsedSet === 3 && phaseTotal >= 10 && remaining > 6 && primaryCue) {
            speakCoach(primaryCue, { rate: 1.04 });
        }
    }, [active, elapsedSet, exercise, isTimer, phase, phaseTotal, remaining]);

    // Décompte précis 3-2-1 (file libérée à 4s), mi-parcours et relance
    useEffect(() => {
        if (!active || remaining <= 0) {
            return;
        }
        const hasCountdown = phase === 'prep' || phase === 'rest' || isTimer;
        if (hasCountdown && remaining === 4) {
            flushCoachForCountdown();
            return;
        }
        if (hasCountdown && remaining <= 3) {
            speakCountdownDigit(remaining);
            return;
        }
        if (phase === 'rest' && phaseTotal >= 12 && remaining === 6) {
            speakCoach('En place.', { rate: 1.06 });
            return;
        }
        if (phase === 'work' && isTimer) {
            const half = Math.floor(phaseTotal / 2);
            if (phaseTotal >= 12 && half > 5 && remaining === half) {
                speakCoach('Moitié du temps effectuée ! Allez-y, vous pouvez le faire !', {
                    interrupt: true,
                    rate: 1.04,
                });
                return;
            }
            if (phaseTotal >= 20 && remaining === 7) {
                const cue = exercise?.audioCues[1] ?? 'Derniers efforts, tenez bon !';
                speakCoach(cue, { rate: 1.04 });
            }
        }
    }, [active, exercise, isTimer, phase, phaseTotal, remaining]);

    if (!workout || !item || !exercise || !stageExercise) {
        return (
            <View style={[styles.screen, { paddingTop: insets.top + 20, paddingHorizontal: 20 }]}>
                <Pressable onPress={() => router.back()} style={styles.floatBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={20} color="#F4F4F5" />
                </Pressable>
                <Text style={styles.missing}>Exercice introuvable.</Text>
            </View>
        );
    }

    const canGoPrev = phase !== 'prep' || itemIndex > 0;
    const lastStep = itemIndex === totalItems - 1 && setIndex === item.sets - 1 && phase === 'work';
    const isEnding = remaining > 0 && remaining <= 3 && (phase === 'prep' || phase === 'rest' || isTimer);

    const nextStepLabel =
        setIndex < item.sets - 1
            ? `Série ${setIndex + 2} sur ${item.sets}`
            : `Exercice ${Math.min(itemIndex + 2, totalItems)} sur ${totalItems}`;

    const sessionProgressPct =
        totalItems > 0 ? Math.min(100, Math.round(((itemIndex + (phase === 'work' ? 0.5 : 0)) / totalItems) * 100)) : 0;

    return (
        <View style={styles.screen}>
            {/* Top Half: Clean full-width video stage */}
            <View style={[styles.stage, { height: STAGE_H }]}>
                {stageAnimation ? (
                    <ExerciseLoopVideo
                        key={`${stageItem?.exerciseSlug}-${phase === 'rest' ? 'next' : 'now'}-${itemIndex}`}
                        source={stageAnimation}
                        paused={!active}
                    />
                ) : null}

                <GradientScrim rgb="13,13,14" heightPercent="28%" />

                {/* Minimal corner controls */}
                <View style={[styles.stageControls, { top: insets.top + 12 }]}>
                    <Pressable
                        onPress={() => {
                            void Haptics.selectionAsync();
                            setPaused(true);
                        }}
                        hitSlop={10}
                        accessibilityRole="button"
                        accessibilityLabel="Mettre en pause"
                        style={({ pressed }) => [styles.floatBtn, pressed && styles.pressed]}
                    >
                        <MaterialCommunityIcons name="arrow-left" size={20} color="#F4F4F5" />
                    </Pressable>

                    {phase !== 'prep' ? (
                        <Text style={styles.elapsedPill}>{formatClock(elapsedSession)}</Text>
                    ) : (
                        <View />
                    )}

                    <View style={styles.stageRightActions}>
                        <Pressable
                            onPress={() => {
                                void Haptics.selectionAsync();
                                const nextMuted = preferences.soundEffects || preferences.voiceCoach;
                                if (nextMuted) {
                                    stopCoach();
                                }
                                updateAccountPreferences({
                                    soundEffects: !nextMuted,
                                    voiceCoach: !nextMuted,
                                });
                            }}
                            hitSlop={10}
                            accessibilityRole="button"
                            accessibilityLabel={
                                preferences.soundEffects || preferences.voiceCoach
                                    ? 'Couper le son et la voix'
                                    : 'Activer le son et la voix'
                            }
                            style={({ pressed }) => [styles.floatBtn, pressed && styles.pressed]}
                        >
                            <MaterialCommunityIcons
                                name={
                                    preferences.soundEffects || preferences.voiceCoach
                                        ? 'volume-high'
                                        : 'volume-off'
                                }
                                size={19}
                                color={
                                    preferences.soundEffects || preferences.voiceCoach
                                        ? '#F4F4F5'
                                        : '#71717A'
                                }
                            />
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                void Haptics.selectionAsync();
                                setInfoExercise(stageExercise);
                            }}
                            hitSlop={10}
                            accessibilityRole="button"
                            accessibilityLabel="Consignes de l'exercice"
                            style={({ pressed }) => [styles.floatBtn, pressed && styles.pressed]}
                        >
                            <MaterialCommunityIcons name="help-circle-outline" size={20} color="#F4F4F5" />
                        </Pressable>
                    </View>
                </View>

                {/* Subtle workout progress hairline along the bottom edge of the video */}
                {phase !== 'prep' ? (
                    <View style={styles.stageProgressTrack} pointerEvents="none">
                        <View
                            style={[styles.stageProgressFill, { width: `${sessionProgressPct}%` }]}
                        />
                    </View>
                ) : null}
            </View>

            {/* Bottom Half: Strict, ordered Control Deck */}
            <View style={[styles.deck, { paddingBottom: Math.max(insets.bottom, 20) }]}>
                {phase === 'prep' ? (
                    <>
                        <View style={styles.workHeader}>
                            <Text style={styles.prepKicker}>PRÉPARATION</Text>
                            <Text style={[styles.exerciseTitle, styles.prepTitle]} numberOfLines={2}>
                                {exercise.title}
                            </Text>
                            <Text style={styles.exerciseSub}>
                                {prescriptionLabel(item)} · {item.sets} {item.sets > 1 ? 'séries' : 'série'}
                            </Text>
                        </View>

                        <View style={styles.prepHero}>
                            <Text style={[styles.prepCount, isEnding && styles.prepCountEnding]}>
                                {remaining}
                            </Text>
                            <View style={styles.prepTrack}>
                                <Animated.View
                                    style={[
                                        styles.prepFill,
                                        isEnding && styles.prepFillEnding,
                                        prepBarStyle,
                                    ]}
                                />
                            </View>
                            {exercise.audioPrep ? (
                                <Text style={styles.prepCue} numberOfLines={2}>
                                    {exercise.audioPrep}
                                </Text>
                            ) : null}
                        </View>

                        <Pressable
                            onPress={startEffort}
                            style={({ pressed }) => [styles.restSkipBtn, styles.prepStart, pressed && styles.ctaPressed]}
                        >
                            <Text style={styles.restSkipLabel}>C&apos;est parti</Text>
                        </Pressable>
                    </>
                ) : phase === 'rest' ? (
                    /* REST DECK (aligned with pure prep layout) */
                    <>
                        <View style={styles.workHeader}>
                            <Text style={styles.prepKicker}>REPOS</Text>
                            <Text style={[styles.exerciseTitle, styles.prepTitle]} numberOfLines={1}>
                                {stageExercise.title}
                            </Text>
                            <Text style={styles.exerciseSub}>
                                À suivre · {nextStepLabel}
                                {nextItem ? ` · ${prescriptionLabel(nextItem)}` : ''}
                            </Text>
                        </View>

                        <View style={styles.prepHero}>
                            <Text style={[styles.restCount, isEnding && styles.prepCountEnding]}>
                                {formatClock(remaining)}
                            </Text>
                            <View style={styles.prepTrack}>
                                <Animated.View
                                    style={[
                                        styles.prepFill,
                                        isEnding && styles.prepFillEnding,
                                        prepBarStyle,
                                    ]}
                                />
                            </View>
                        </View>

                        <View style={styles.restActions}>
                            <Pressable
                                onPress={() => addRestTime(20)}
                                style={({ pressed }) => [styles.restPlusBtn, pressed && styles.pressed]}
                            >
                                <Text style={styles.restPlusLabel}>+20s</Text>
                            </Pressable>

                            <Pressable
                                onPress={goNext}
                                style={({ pressed }) => [styles.restSkipBtn, pressed && styles.ctaPressed]}
                            >
                                <Text style={styles.restSkipLabel}>Passer</Text>
                            </Pressable>
                        </View>
                    </>
                ) : (
                    /* WORK DECK (pure centered layout with inline ? and live-fill transport bar) */
                    <>
                        <View style={styles.workHeader}>
                            <Pressable
                                onPress={() => {
                                    void Haptics.selectionAsync();
                                    setInfoExercise(exercise);
                                }}
                                hitSlop={8}
                                style={({ pressed }) => [styles.workTitleRow, pressed && styles.pressed]}
                            >
                                <Text style={styles.exerciseTitle} numberOfLines={1}>
                                    {exercise.title}
                                </Text>
                                <MaterialCommunityIcons
                                    name="help-circle-outline"
                                    size={20}
                                    color="#71717A"
                                />
                            </Pressable>
                            <Text style={styles.exerciseSub}>
                                Série {setIndex + 1} sur {item.sets} · Exercice {itemIndex + 1}/{totalItems}
                            </Text>
                        </View>

                        <View style={styles.centerHero}>
                            {isTimer ? (
                                <Text style={[styles.workClock, isEnding && styles.prepCountEnding]}>
                                    {formatClock(remaining)}
                                </Text>
                            ) : (
                                <View style={styles.repsHero}>
                                    <Text style={styles.repsCount}>× {item.reps ?? 0}</Text>
                                    <Text style={styles.repsMeta}>
                                        {formatClock(elapsedSet)} écoulé
                                    </Text>
                                </View>
                            )}
                        </View>

                        {/* Clean 3-column squircle transport bar */}
                        <View style={styles.transport}>
                            <Pressable
                                onPress={goPrev}
                                disabled={!canGoPrev}
                                hitSlop={8}
                                accessibilityRole="button"
                                accessibilityLabel="Exercice précédent"
                                style={({ pressed }) => [
                                    styles.navBtn,
                                    !canGoPrev && styles.navBtnDisabled,
                                    pressed && canGoPrev && styles.pressed,
                                ]}
                            >
                                <MaterialCommunityIcons
                                    name="skip-previous"
                                    size={26}
                                    color={canGoPrev ? '#FAFAFA' : '#3F3F46'}
                                />
                            </Pressable>

                            {isTimer ? (
                                <Pressable
                                    onPress={() => {
                                        void Haptics.selectionAsync();
                                        setPaused(true);
                                    }}
                                    onLayout={(e) => {
                                        const w = e.nativeEvent.layout.width;
                                        if (w > 0 && w !== pauseBtnWidth) {
                                            setPauseBtnWidth(w);
                                        }
                                    }}
                                    accessibilityRole="button"
                                    accessibilityLabel="Pause"
                                    style={({ pressed }) => [
                                        styles.timerPauseBtn,
                                        pressed && styles.ctaPressed,
                                    ]}
                                >
                                    <MaterialCommunityIcons
                                        name="pause"
                                        size={28}
                                        color="#FAFAFA"
                                    />
                                    <Animated.View
                                        pointerEvents="none"
                                        style={[styles.timerPauseFill, workButtonFillStyle]}
                                    >
                                        {pauseBtnWidth > 0 ? (
                                            <View
                                                style={[
                                                    styles.timerPauseFillInner,
                                                    { width: pauseBtnWidth },
                                                ]}
                                            >
                                                <MaterialCommunityIcons
                                                    name="pause"
                                                    size={28}
                                                    color="#111111"
                                                />
                                            </View>
                                        ) : null}
                                    </Animated.View>
                                </Pressable>
                            ) : (
                                <Pressable
                                    onPress={goNext}
                                    accessibilityRole="button"
                                    accessibilityLabel={lastStep ? 'Terminer la séance' : 'Valider la série'}
                                    style={({ pressed }) => [styles.primaryBtn, pressed && styles.ctaPressed]}
                                >
                                    <MaterialCommunityIcons name="check" size={22} color="#111111" />
                                    <Text style={styles.primaryBtnLabel}>
                                        {lastStep ? 'Terminer' : 'Fait'}
                                    </Text>
                                </Pressable>
                            )}

                            <Pressable
                                onPress={goNext}
                                hitSlop={8}
                                accessibilityRole="button"
                                accessibilityLabel="Exercice suivant"
                                style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
                            >
                                <MaterialCommunityIcons name="skip-next" size={26} color="#FAFAFA" />
                            </Pressable>
                        </View>
                    </>
                )}
            </View>

            {/* Full-screen Athletic Pause Overlay */}
            <Modal
                visible={paused}
                transparent={false}
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => setPaused(false)}
            >
                <View style={styles.pauseRoot}>
                    <View
                        style={[
                            styles.pauseOverlay,
                            {
                                paddingTop: insets.top + 18,
                                paddingBottom: Math.max(insets.bottom, 24),
                            },
                        ]}
                    >
                        {/* Top: Pause status + session clock */}
                        <View style={styles.pauseTop}>
                            <Text style={styles.pauseKicker}>EN PAUSE</Text>
                            <Text style={styles.pauseClock}>{formatClock(elapsedSession)}</Text>
                            <View style={styles.pauseProgressRow}>
                                {workout.items.map((_, idx) => (
                                    <View
                                        key={idx}
                                        style={[
                                            styles.pauseProgressSeg,
                                            idx < itemIndex && styles.pauseProgressSegDone,
                                            idx === itemIndex && styles.pauseProgressSegCurrent,
                                        ]}
                                    />
                                ))}
                            </View>
                        </View>

                        {/* Center: Current exercise + iconic circular Resume button */}
                        <View style={styles.pauseCenter}>
                            <Text style={styles.pauseTitle} numberOfLines={2}>
                                {exercise.title}
                            </Text>
                            <Text style={styles.pauseMeta}>
                                Exercice {itemIndex + 1}/{totalItems} · Série {setIndex + 1}/{item.sets}
                            </Text>

                            <Pressable
                                onPress={() => {
                                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                    setPaused(false);
                                }}
                                accessibilityRole="button"
                                accessibilityLabel="Reprendre la séance"
                                style={({ pressed }) => [
                                    styles.resumeCircle,
                                    pressed && styles.resumeCirclePressed,
                                ]}
                            >
                                <MaterialCommunityIcons
                                    name="play"
                                    size={42}
                                    color="#111111"
                                    style={styles.resumeIconOffset}
                                />
                            </Pressable>
                            <Text style={styles.resumeCaption}>Reprendre</Text>
                        </View>

                        {/* Bottom: Secondary actions + quiet Quit */}
                        <View style={styles.pauseBottom}>
                            <View style={styles.pauseSecondaryRow}>
                                <Pressable
                                    onPress={restartCurrentSet}
                                    style={({ pressed }) => [styles.secondaryHalfBtn, pressed && styles.pressed]}
                                >
                                    <MaterialCommunityIcons name="restart" size={18} color="#F4F4F5" />
                                    <Text style={styles.secondaryLabel}>Recommencer</Text>
                                </Pressable>

                                <Pressable
                                    onPress={() => {
                                        void Haptics.selectionAsync();
                                        setPaused(false);
                                        setInfoExercise(exercise);
                                    }}
                                    style={({ pressed }) => [styles.secondaryHalfBtn, pressed && styles.pressed]}
                                >
                                    <MaterialCommunityIcons name="information-outline" size={18} color="#F4F4F5" />
                                    <Text style={styles.secondaryLabel}>Consignes</Text>
                                </Pressable>
                            </View>

                            <Pressable
                                onPress={() => {
                                    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                                    setPaused(false);
                                    router.back();
                                }}
                                style={({ pressed }) => [styles.quitBtn, pressed && styles.pressed]}
                            >
                                <Text style={styles.quitLabel}>Quitter la séance</Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Exercise Form & Cues Sheet */}
            {infoExercise ? (
                <ExerciseInfoSheet
                    visible
                    exercise={infoExercise}
                    onClose={() => setInfoExercise(null)}
                />
            ) : null}
        </View>
    );
};

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: '#0D0D0E',
    },
    missing: {
        marginTop: 40,
        color: '#A1A1AA',
        fontSize: 15,
    },
    stage: {
        width: '100%',
        backgroundColor: '#000000',
        overflow: 'hidden',
    },
    progressBarWrap: {
        position: 'absolute',
        left: 16,
        right: 16,
        flexDirection: 'row',
        gap: 4,
        zIndex: 10,
    },
    progressSeg: {
        flex: 1,
        height: 3,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    progressSegDone: {
        backgroundColor: '#FAFAFA',
    },
    progressSegCurrent: {
        backgroundColor: COLORS.primary,
    },
    stageControls: {
        position: 'absolute',
        left: 16,
        right: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 10,
    },
    stageRightActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    stageProgressTrack: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: 3,
        backgroundColor: 'rgba(255,255,255,0.12)',
        zIndex: 10,
    },
    stageProgressFill: {
        height: '100%',
        backgroundColor: COLORS.primary,
    },
    floatBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: 'rgba(13,13,14,0.52)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    elapsedPill: {
        color: '#E4E4E7',
        fontSize: 13,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 12,
        backgroundColor: 'rgba(13,13,14,0.52)',
        overflow: 'hidden',
    },
    stageRestFooter: {
        position: 'absolute',
        left: 20,
        right: 20,
        bottom: 14,
        zIndex: 10,
    },
    stageRestKicker: {
        color: '#A1A1AA',
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.9,
        marginBottom: 4,
    },
    stageRestRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        gap: 12,
    },
    stageRestTitle: {
        flex: 1,
        color: '#FAFAFA',
        fontSize: 20,
        fontWeight: '800',
        letterSpacing: -0.3,
    },
    stageRestRx: {
        color: COLORS.primary,
        fontSize: 16,
        fontWeight: '800',
        fontVariant: ['tabular-nums'],
    },
    deck: {
        flex: 1,
        paddingHorizontal: 24,
        paddingTop: 22,
        justifyContent: 'space-between',
    },
    workHeader: {
        alignItems: 'center',
    },
    workTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        maxWidth: '92%',
    },
    workClock: {
        color: '#FAFAFA',
        fontSize: 68,
        lineHeight: 74,
        fontWeight: '800',
        letterSpacing: -2.2,
        fontVariant: ['tabular-nums'],
    },
    exerciseTitle: {
        color: '#FAFAFA',
        fontSize: 24,
        fontWeight: '800',
        letterSpacing: -0.4,
        textAlign: 'center',
        flexShrink: 1,
    },
    prepKicker: {
        color: '#71717A',
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 1.6,
        textAlign: 'center',
    },
    prepTitle: {
        marginTop: 8,
        fontSize: 26,
        letterSpacing: -0.5,
    },
    prepHero: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 12,
    },
    prepCount: {
        color: '#FAFAFA',
        fontSize: 88,
        lineHeight: 92,
        fontWeight: '800',
        letterSpacing: -3,
        fontVariant: ['tabular-nums'],
    },
    restCount: {
        color: '#FAFAFA',
        fontSize: 72,
        lineHeight: 78,
        fontWeight: '800',
        letterSpacing: -2.5,
        fontVariant: ['tabular-nums'],
    },
    prepCountEnding: {
        color: COLORS.primary,
    },
    prepTrack: {
        marginTop: 14,
        width: 84,
        height: 2.5,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.12)',
        overflow: 'hidden',
    },
    prepFill: {
        width: '100%',
        height: '100%',
        backgroundColor: '#FAFAFA',
    },
    prepFillEnding: {
        backgroundColor: COLORS.primary,
    },
    prepCue: {
        marginTop: 16,
        color: '#71717A',
        fontSize: 13,
        lineHeight: 19,
        textAlign: 'center',
        maxWidth: 280,
    },
    prepStart: {
        flex: 0,
        width: '100%',
    },
    exerciseSub: {
        marginTop: 6,
        color: '#71717A',
        fontSize: 13,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    restHeading: {
        color: '#71717A',
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 1.6,
        textAlign: 'center',
    },
    centerHero: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    ringTime: {
        color: '#FAFAFA',
        fontSize: 42,
        fontWeight: '800',
        letterSpacing: -1,
        fontVariant: ['tabular-nums'],
    },
    ringTimeEnding: {
        color: COLORS.primary,
    },
    ringSub: {
        marginTop: 2,
        color: '#71717A',
        fontSize: 11,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.6,
    },
    repsHero: {
        alignItems: 'center',
    },
    repsCount: {
        color: '#FAFAFA',
        fontSize: 64,
        lineHeight: 72,
        fontWeight: '800',
        letterSpacing: -2,
        fontVariant: ['tabular-nums'],
    },
    repsMeta: {
        marginTop: 8,
        color: '#71717A',
        fontSize: 13,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    transport: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 14,
    },
    navBtn: {
        width: 58,
        height: 58,
        borderRadius: 18,
        backgroundColor: '#18181B',
        alignItems: 'center',
        justifyContent: 'center',
    },
    navBtnDisabled: {
        opacity: 0.45,
    },
    timerPauseBtn: {
        flex: 1,
        height: 58,
        borderRadius: 18,
        backgroundColor: '#242428',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    timerPauseFill: {
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        backgroundColor: COLORS.primary,
        overflow: 'hidden',
    },
    timerPauseFillInner: {
        height: 58,
        alignItems: 'center',
        justifyContent: 'center',
    },
    primaryBtn: {
        flex: 1,
        height: 58,
        borderRadius: 18,
        backgroundColor: COLORS.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    primaryBtnLabel: {
        color: '#111111',
        fontSize: 16,
        fontWeight: '800',
    },
    restActions: {
        flexDirection: 'row',
        gap: 12,
    },
    restPlusBtn: {
        flex: 1,
        height: 52,
        borderRadius: 14,
        backgroundColor: '#18181B',
        alignItems: 'center',
        justifyContent: 'center',
    },
    restPlusLabel: {
        color: '#FAFAFA',
        fontSize: 16,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
    },
    restSkipBtn: {
        flex: 1.4,
        height: 52,
        borderRadius: 14,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    restSkipLabel: {
        color: '#111111',
        fontSize: 16,
        fontWeight: '800',
    },
    ctaPressed: {
        opacity: 0.9,
        transform: [{ scale: 0.99 }],
    },
    pressed: {
        opacity: 0.78,
    },
    pauseRoot: {
        flex: 1,
        backgroundColor: '#0D0D0E',
    },
    pauseOverlay: {
        flex: 1,
        paddingHorizontal: 24,
        justifyContent: 'space-between',
    },
    pauseTop: {
        alignItems: 'center',
        gap: 6,
    },
    pauseKicker: {
        color: '#A1A1AA',
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 1.6,
    },
    pauseClock: {
        color: '#FAFAFA',
        fontSize: 22,
        fontWeight: '800',
        letterSpacing: -0.4,
        fontVariant: ['tabular-nums'],
    },
    pauseProgressRow: {
        marginTop: 8,
        width: '100%',
        maxWidth: 220,
        flexDirection: 'row',
        gap: 4,
    },
    pauseProgressSeg: {
        flex: 1,
        height: 3,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.16)',
    },
    pauseProgressSegDone: {
        backgroundColor: '#FAFAFA',
    },
    pauseProgressSegCurrent: {
        backgroundColor: COLORS.primary,
    },
    pauseCenter: {
        alignItems: 'center',
        paddingHorizontal: 8,
    },
    pauseTitle: {
        color: '#FAFAFA',
        fontSize: 28,
        lineHeight: 33,
        fontWeight: '800',
        letterSpacing: -0.6,
        textAlign: 'center',
    },
    pauseMeta: {
        marginTop: 8,
        color: '#A1A1AA',
        fontSize: 14,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    resumeCircle: {
        marginTop: 34,
        width: 92,
        height: 92,
        borderRadius: 46,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    resumeCirclePressed: {
        opacity: 0.9,
        transform: [{ scale: 0.95 }],
    },
    resumeIconOffset: {
        marginLeft: 4,
    },
    resumeCaption: {
        marginTop: 14,
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '700',
    },
    pauseBottom: {
        gap: 10,
    },
    pauseSecondaryRow: {
        flexDirection: 'row',
        gap: 10,
    },
    secondaryHalfBtn: {
        flex: 1,
        minHeight: 50,
        borderRadius: 14,
        backgroundColor: '#18181B',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 7,
    },
    secondaryLabel: {
        color: '#FAFAFA',
        fontSize: 14,
        fontWeight: '700',
    },
    quitBtn: {
        minHeight: 46,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 2,
    },
    quitLabel: {
        color: '#F87171',
        fontSize: 14,
        fontWeight: '600',
    },
    modalRoot: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    modalDim: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.48)',
    },
    infoSheet: {
        backgroundColor: '#141416',
        borderTopLeftRadius: 22,
        borderTopRightRadius: 22,
        paddingHorizontal: 20,
        maxHeight: '72%',
    },
    sheetHandle: {
        alignSelf: 'center',
        width: 36,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.2)',
        marginTop: 10,
        marginBottom: 14,
    },
    sheetHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    sheetTitle: {
        color: '#FAFAFA',
        fontSize: 20,
        fontWeight: '800',
        flex: 1,
    },
    sheetClose: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#222226',
        alignItems: 'center',
        justifyContent: 'center',
    },
    sheetBody: {
        gap: 18,
        paddingBottom: 12,
    },
    sheetDesc: {
        color: '#D4D4D8',
        fontSize: 15,
        lineHeight: 22,
    },
    sheetBlock: {
        gap: 8,
    },
    sheetKicker: {
        color: '#71717A',
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.8,
    },
    sheetText: {
        color: '#E4E4E7',
        fontSize: 14,
        lineHeight: 21,
    },
    cueRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
    },
    cueIndex: {
        color: '#71717A',
        fontSize: 12,
        fontWeight: '700',
        marginTop: 2,
        fontVariant: ['tabular-nums'],
    },
    cueItem: {
        flex: 1,
        color: '#E4E4E7',
        fontSize: 14,
        lineHeight: 20,
    },
});

export default ExercisePlayerScreen;
