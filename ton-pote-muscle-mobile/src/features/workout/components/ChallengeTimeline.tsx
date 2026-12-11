import { COLORS } from '@/constants/colors';
import type { Program, ProgramSlot } from '@/features/workout/data/programs';
import { workoutsById } from '@/features/workout/data/workouts';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from 'react-native-reanimated';

type PathPoint = { x: number; y: number };

type Step = {
    slot: ProgramSlot;
    order: number;
    title: string;
    done: boolean;
    current: boolean;
};

const STEP_Y = 108;
const SAMPLES = 14;
const TOP_PAD = 36;
const FINISH_GAP = 86;
const BOTTOM_PAD = 44;
const CURVE_FREQ = 0.92;

function xAt(u: number, centerX: number, amplitude: number): number {
    return centerX + Math.sin(u * CURVE_FREQ) * amplitude;
}

function yAt(u: number): number {
    return TOP_PAD + u * STEP_Y;
}

function sampleSegment(
    fromIndex: number,
    toIndex: number,
    centerX: number,
    amplitude: number,
): PathPoint[] {
    const points: PathPoint[] = [];
    for (let i = 0; i <= SAMPLES; i += 1) {
        const u = fromIndex + (toIndex - fromIndex) * (i / SAMPLES);
        points.push({
            x: xAt(u, centerX, amplitude),
            y: yAt(u),
        });
    }
    return points;
}

const RoadRibbon = React.memo(function RoadRibbon({
    points,
    width,
    color,
    dashed = false,
}: {
    points: PathPoint[];
    width: number;
    color: string;
    dashed?: boolean;
}) {
    const parts = [];
    for (let i = 0; i < points.length - 1; i += 1) {
        if (dashed && i % 2 === 1) {
            continue;
        }
        const a = points[i];
        const b = points[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const length = Math.hypot(dx, dy);
        if (length < 0.8) {
            continue;
        }
        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2;
        const segH = dashed ? length * 0.62 : length + width * 0.52;
        parts.push(
            <View
                key={i}
                pointerEvents="none"
                style={{
                    position: 'absolute',
                    width,
                    height: segH,
                    borderRadius: width / 2,
                    backgroundColor: color,
                    left: midX - width / 2,
                    top: midY - segH / 2,
                    transform: [{ rotate: `${Math.atan2(-dx, dy)}rad` }],
                }}
            />,
        );
    }
    return <>{parts}</>;
});

function stepsOf(program: Program, completedSessions: number): Step[] {
    const slots = program.schedule.filter((slot) => slot.kind === 'workout' && slot.workoutId);
    return slots.map((slot, order) => ({
        slot,
        order,
        title: workoutsById[slot.workoutId ?? '']?.title ?? 'Séance',
        done: order < completedSessions,
        current: order === completedSessions,
    }));
}

const ChallengeTimeline = ({
    program,
    completedSessions = 0,
    fromCompleted,
}: {
    program: Program;
    completedSessions?: number;
    fromCompleted?: number;
}) => {
    const { width } = useWindowDimensions();
    const centerX = width / 2;
    const amplitude = Math.min(86, Math.max(60, width * 0.22));

    const hasTransition =
        typeof fromCompleted === 'number' &&
        fromCompleted >= 0 &&
        fromCompleted < completedSessions;

    const [stage, setStage] = useState<'initial' | 'done' | 'arrived'>(
        hasTransition ? 'initial' : 'arrived',
    );
    const [revealedSegments, setRevealedSegments] = useState(hasTransition ? 0 : SAMPLES);

    const activeCompleted =
        stage === 'initial' && hasTransition ? fromCompleted : completedSessions;

    const steps = useMemo(
        () => stepsOf(program, activeCompleted),
        [activeCompleted, program],
    );
    const allDone = steps.length > 0 && activeCompleted >= steps.length;

    const currentScale = useSharedValue(1);
    const doneScale = useSharedValue(1);

    // Animation séquentielle : validation -> tracé progressif de la route -> activation palier suivant
    useEffect(() => {
        if (!hasTransition) {
            setStage('arrived');
            setRevealedSegments(SAMPLES);
            return;
        }

        setStage('initial');
        setRevealedSegments(0);
        currentScale.value = 1;
        doneScale.value = 1;

        const timers: ReturnType<typeof setTimeout>[] = [];

        // 1. Marquer la séance qu'on quitte comme validée
        timers.push(
            setTimeout(() => {
                setStage('done');
                doneScale.value = 0.84;
                doneScale.value = withSpring(1, { damping: 12, stiffness: 220 });
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }, 340),
        );

        // 2. Tracer progressivement la route lime vers le palier suivant
        const drawStart = 520;
        const drawDuration = 540;
        for (let s = 1; s <= SAMPLES; s += 1) {
            const delay = drawStart + Math.round((s / SAMPLES) * drawDuration);
            timers.push(
                setTimeout(() => {
                    setRevealedSegments(s);
                }, delay),
            );
        }

        // 3. Activer le nouveau palier avec un rebond net
        timers.push(
            setTimeout(() => {
                setStage('arrived');
                currentScale.value = 0.78;
                currentScale.value = withSpring(1, { damping: 11, stiffness: 210 });
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }, drawStart + drawDuration + 40),
        );

        return () => {
            timers.forEach(clearTimeout);
        };
    }, [completedSessions, currentScale, doneScale, fromCompleted, hasTransition]);

    const currentAnimStyle = useAnimatedStyle(() => ({
        transform: [{ scale: currentScale.value }],
    }));

    const doneAnimStyle = useAnimatedStyle(() => ({
        transform: [{ scale: doneScale.value }],
    }));

    const { placed, finishPoint, height, road, walked, transitionPoints } = useMemo(() => {
        const nodes = steps.map((step, index) => ({
            step,
            x: xAt(index, centerX, amplitude),
            y: yAt(index),
        }));

        const lastIndex = Math.max(steps.length - 1, 0);
        const finishY = yAt(lastIndex) + FINISH_GAP;
        const finishX = centerX;
        const canvasHeight = finishY + BOTTOM_PAD;

        const base: PathPoint[] = [];
        const doneRuns: PathPoint[][] = [];
        let run: PathPoint[] | null = null;
        let animSeg: PathPoint[] = [];

        for (let i = 1; i < nodes.length; i += 1) {
            const samples = sampleSegment(i - 1, i, centerX, amplitude);
            if (base.length > 0) {
                base.push(...samples.slice(1));
            } else {
                base.push(...samples);
            }

            if (hasTransition && i === completedSessions) {
                animSeg = samples;
            }

            const prev = nodes[i - 1].step;
            const next = nodes[i].step;
            const isTransitionSeg = hasTransition && i === completedSessions;
            const reached =
                !isTransitionSeg && prev.done && (next.done || next.current);

            if (reached) {
                if (!run) {
                    run = [...samples];
                    doneRuns.push(run);
                } else {
                    run.push(...samples.slice(1));
                }
            } else {
                run = null;
            }
        }

        if (nodes.length > 0) {
            const last = nodes[nodes.length - 1];
            const tail: PathPoint[] = [];
            for (let i = 0; i <= SAMPLES; i += 1) {
                const t = i / SAMPLES;
                const eased = (1 - Math.cos(t * Math.PI)) / 2;
                tail.push({
                    x: last.x + (finishX - last.x) * eased,
                    y: last.y + (finishY - last.y) * t,
                });
            }
            if (base.length > 0) {
                base.push(...tail.slice(1));
            } else {
                base.push(...tail);
            }
            if (allDone) {
                if (run) {
                    run.push(...tail.slice(1));
                } else {
                    doneRuns.push(tail);
                }
            }
        }

        return {
            placed: nodes,
            finishPoint: { x: finishX, y: finishY },
            height: canvasHeight,
            road: base,
            walked: doneRuns,
            transitionPoints: animSeg,
        };
    }, [allDone, amplitude, centerX, completedSessions, hasTransition, steps]);

    const visibleTransitionPoints = useMemo(() => {
        if (!hasTransition || transitionPoints.length === 0 || revealedSegments <= 0) {
            return [];
        }
        return transitionPoints.slice(0, Math.min(transitionPoints.length, revealedSegments + 1));
    }, [hasTransition, revealedSegments, transitionPoints]);

    const open = (step: Step) => {
        if (!step.slot.workoutId) {
            return;
        }
        void Haptics.selectionAsync();
        router.push({
            pathname: '/(workout)/session-detail',
            params: {
                programId: program.id,
                workoutId: step.slot.workoutId,
                day: String(step.slot.day),
            },
        });
    };

    const labelW = 128;

    return (
        <View style={[styles.canvas, { height, width }]}>
            <RoadRibbon points={road} width={38} color="#151518" />
            <RoadRibbon points={road} width={24} color="#1F1F24" />
            <RoadRibbon points={road} width={2} color="#34343C" dashed />

            {walked.map((run, index) => (
                <React.Fragment key={index}>
                    <RoadRibbon points={run} width={24} color="#262622" />
                    <RoadRibbon points={run} width={3} color={COLORS.primary} />
                </React.Fragment>
            ))}

            {visibleTransitionPoints.length >= 2 ? (
                <>
                    <RoadRibbon points={visibleTransitionPoints} width={24} color="#262622" />
                    <RoadRibbon points={visibleTransitionPoints} width={3} color={COLORS.primary} />
                </>
            ) : null}

            {placed.map(({ step, x, y }) => {
                const isJustCompleted =
                    hasTransition && stage !== 'initial' && step.order === fromCompleted;
                const isNewlyArrived =
                    hasTransition && stage === 'arrived' && step.order === completedSessions;
                const showAsCurrent =
                    hasTransition && stage === 'done'
                        ? false
                        : step.current;

                const size = showAsCurrent ? 52 : 42;
                let labelOnRight = x < centerX;
                if (labelOnRight && x + size / 2 + 12 + labelW > width - 14) {
                    labelOnRight = false;
                }
                if (!labelOnRight && x - size / 2 - 12 - labelW < 14) {
                    labelOnRight = true;
                }

                return (
                    <View
                        key={step.slot.day}
                        pointerEvents="box-none"
                        style={[
                            styles.nodeRow,
                            {
                                top: y - size / 2,
                                height: size,
                                width,
                            },
                        ]}
                    >
                        <Pressable
                            onPress={() => open(step)}
                            hitSlop={8}
                            accessibilityRole="button"
                            accessibilityLabel={`Jour ${step.slot.day}, ${step.title}`}
                            style={({ pressed }) => [
                                styles.circleHit,
                                {
                                    left: x - size / 2,
                                    width: size,
                                    height: size,
                                },
                                pressed && styles.pressed,
                            ]}
                        >
                            <Animated.View
                                style={[
                                    styles.circle,
                                    { width: size, height: size, borderRadius: size / 2 },
                                    step.done && styles.circleDone,
                                    showAsCurrent && styles.circleCurrent,
                                    isJustCompleted && doneAnimStyle,
                                    isNewlyArrived && currentAnimStyle,
                                ]}
                            >
                                {step.done ? (
                                    <MaterialCommunityIcons
                                        name="check"
                                        size={18}
                                        color={COLORS.primary}
                                    />
                                ) : (
                                    <Text
                                        style={[
                                            styles.index,
                                            showAsCurrent && styles.indexCurrent,
                                        ]}
                                    >
                                        {step.order + 1}
                                    </Text>
                                )}
                            </Animated.View>
                        </Pressable>

                        <Pressable
                            onPress={() => open(step)}
                            hitSlop={8}
                            style={({ pressed }) => [
                                styles.caption,
                                {
                                    width: labelW,
                                    height: size,
                                    left: labelOnRight ? x + size / 2 + 12 : x - size / 2 - 12 - labelW,
                                    alignItems: labelOnRight ? 'flex-start' : 'flex-end',
                                },
                                pressed && styles.pressed,
                            ]}
                        >
                            <Text
                                style={[
                                    styles.captionDay,
                                    showAsCurrent && styles.captionDayCurrent,
                                    !labelOnRight && styles.textRight,
                                ]}
                            >
                                Jour {step.slot.day}
                            </Text>
                            <Text
                                style={[
                                    styles.captionTitle,
                                    showAsCurrent && styles.captionTitleCurrent,
                                    !labelOnRight && styles.textRight,
                                ]}
                                numberOfLines={1}
                            >
                                {step.title}
                            </Text>
                        </Pressable>
                    </View>
                );
            })}

            {steps.length > 0 ? (
                <View
                    style={[
                        styles.finishWrap,
                        {
                            left: finishPoint.x - 44,
                            top: finishPoint.y - 20,
                        },
                    ]}
                >
                    <View style={[styles.finishDisc, allDone && styles.finishDiscDone]}>
                        <MaterialCommunityIcons
                            name="flag-checkered"
                            size={18}
                            color={allDone ? '#111111' : '#A1A1AA'}
                        />
                    </View>
                    <Text style={[styles.finishLabel, allDone && styles.finishLabelDone]}>
                        Arrivée
                    </Text>
                </View>
            ) : null}
        </View>
    );
};

const styles = StyleSheet.create({
    canvas: {
        position: 'relative',
    },
    nodeRow: {
        position: 'absolute',
        left: 0,
    },
    circleHit: {
        position: 'absolute',
        top: 0,
    },
    circle: {
        backgroundColor: '#1B1B1F',
        borderWidth: 2.5,
        borderColor: '#0D0D0E',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.35,
        shadowRadius: 5,
        elevation: 4,
    },
    circleDone: {
        backgroundColor: '#1C1E17',
    },
    circleCurrent: {
        backgroundColor: COLORS.primary,
        borderWidth: 3,
        borderColor: '#0D0D0E',
    },
    index: {
        color: '#E4E4E7',
        fontSize: 15,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
    },
    indexCurrent: {
        color: '#111111',
        fontSize: 18,
        fontWeight: '800',
    },
    caption: {
        position: 'absolute',
        top: 0,
        justifyContent: 'center',
    },
    captionDay: {
        color: '#71717A',
        fontSize: 11,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    captionDayCurrent: {
        color: COLORS.primary,
    },
    captionTitle: {
        marginTop: 1,
        color: '#D4D4D8',
        fontSize: 14,
        fontWeight: '600',
    },
    captionTitleCurrent: {
        color: '#FAFAFA',
        fontWeight: '700',
    },
    textRight: {
        textAlign: 'right',
    },
    finishWrap: {
        position: 'absolute',
        width: 88,
        alignItems: 'center',
        gap: 6,
    },
    finishDisc: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#18181B',
        borderWidth: 2.5,
        borderColor: '#0D0D0E',
        alignItems: 'center',
        justifyContent: 'center',
    },
    finishDiscDone: {
        backgroundColor: COLORS.primary,
    },
    finishLabel: {
        color: '#71717A',
        fontSize: 11,
        fontWeight: '600',
    },
    finishLabelDone: {
        color: COLORS.primary,
    },
    pressed: {
        opacity: 0.8,
        transform: [{ scale: 0.96 }],
    },
});

export default ChallengeTimeline;
