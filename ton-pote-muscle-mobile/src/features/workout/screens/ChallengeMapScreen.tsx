import { COLORS } from '@/constants/colors';
import {
    fetchChallengeJourney,
    type ApiChallengeJourney,
} from '@/features/workout/challengesApi';
import {
    buildChallengeJourney,
    type JourneyNode,
    type JourneyWeek,
} from '@/features/workout/data/challengeJourney';
import type { ChallengeSeason } from '@/features/workout/data/challenges';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, {
    startTransition,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import {
    ActivityIndicator,
    FlatList,
    Platform,
    Pressable,
    StatusBar,
    StyleSheet,
    Text,
    View,
    useWindowDimensions,
    type ViewToken,
} from 'react-native';
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ChallengeMapScreenProps = {
    season: ChallengeSeason;
};

type PathPoint = { x: number; y: number };

type WeekLayoutItem = {
    week: JourneyWeek;
    globalStartIndex: number;
    height: number;
    offset: number;
    nextWeekFirstNode: JourneyNode | null;
    nextWeekFirstGlobalIndex: number | null;
};

const NODE_STEP_Y = 84;
const WEEK_GAP_BOTTOM = 24;
const WEEK_TOP_PAD = 16;
const PATH_SAMPLES = 4;

function nodeOffsetX(globalIndex: number, amplitude: number): number {
    return Math.round(Math.sin(globalIndex * 0.8) * amplitude);
}

function curveBetween(from: PathPoint, to: PathPoint): PathPoint[] {
    const points: PathPoint[] = [];
    for (let i = 0; i <= PATH_SAMPLES; i += 1) {
        const t = i / PATH_SAMPLES;
        const eased = (1 - Math.cos(t * Math.PI)) / 2;
        points.push({
            x: from.x + (to.x - from.x) * eased,
            y: from.y + (to.y - from.y) * t,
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
        if (dashed && i % 2 === 1) continue;
        const a = points[i];
        const b = points[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const length = Math.hypot(dx, dy);
        if (length < 1) continue;

        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2;
        const segH = dashed ? length * 0.65 : length + width * 0.58;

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

const MapLoader = React.memo(function MapLoader() {
    return (
        <View style={styles.loaderWrap} pointerEvents="none">
            <ActivityIndicator size="small" color="#18181B" />
        </View>
    );
});

type WeekTileProps = {
    item: WeekLayoutItem;
    screenWidth: number;
    amplitude: number;
    onNodePress: (node: JourneyNode) => void;
};

const WeekTile = React.memo(function WeekTile({
    item,
    screenWidth,
    amplitude,
    onNodePress,
}: WeekTileProps) {
    const { week, globalStartIndex, height, nextWeekFirstNode, nextWeekFirstGlobalIndex } = item;
    const centerX = screenWidth / 2;

    const { placed, baseTrail, walkedRuns } = useMemo(() => {
        const count = week.nodes.length;
        const nodes = week.nodes.map((node, idx) => {
            const globalIndex = globalStartIndex + idx;
            const y = WEEK_TOP_PAD + (count - 1 - idx) * NODE_STEP_Y + NODE_STEP_Y * 0.5;
            return {
                node,
                stepNumber: globalIndex + 1,
                isWeekStart: idx === 0,
                x: nodeOffsetX(globalIndex, amplitude),
                y,
            };
        });

        const base: PathPoint[] = [];
        const walked: PathPoint[][] = [];
        let activeRun: PathPoint[] | null = null;

        const appendSegment = (
            fromPt: PathPoint,
            toPt: PathPoint,
            fromStatus: JourneyNode['status'],
            toStatus: JourneyNode['status'],
        ) => {
            const samples = curveBetween(fromPt, toPt);
            if (base.length > 0) {
                base.push(...samples.slice(1));
            } else {
                base.push(...samples);
            }

            const reached =
                fromStatus === 'done' && (toStatus === 'done' || toStatus === 'today');
            if (reached) {
                if (!activeRun) {
                    activeRun = [...samples];
                    walked.push(activeRun);
                } else {
                    activeRun.push(...samples.slice(1));
                }
            } else {
                activeRun = null;
            }
        };

        for (let i = 1; i < nodes.length; i += 1) {
            const prev = nodes[i - 1];
            const next = nodes[i];
            appendSegment(
                { x: centerX + prev.x, y: prev.y },
                { x: centerX + next.x, y: next.y },
                prev.node.status,
                next.node.status,
            );
        }

        if (nodes.length > 0 && nextWeekFirstNode && nextWeekFirstGlobalIndex !== null) {
            const last = nodes[nodes.length - 1];
            const bridgeTargetX = centerX + nodeOffsetX(nextWeekFirstGlobalIndex, amplitude);
            const bridgeTargetY = -(WEEK_GAP_BOTTOM + NODE_STEP_Y * 0.5);
            appendSegment(
                { x: centerX + last.x, y: last.y },
                { x: bridgeTargetX, y: bridgeTargetY },
                last.node.status,
                nextWeekFirstNode.status,
            );
        }

        return {
            placed: nodes,
            baseTrail: base,
            walkedRuns: walked,
        };
    }, [amplitude, centerX, globalStartIndex, nextWeekFirstGlobalIndex, nextWeekFirstNode, week.nodes]);

    return (
        <View style={[styles.weekTile, { height }]}>
            {/* Tracé sobre */}
            <RoadRibbon points={baseTrail} width={22} color="#E2DDD3" />
            <RoadRibbon points={baseTrail} width={2} color="#F5F3EE" dashed />

            {/* Portion parcourue */}
            {walkedRuns.map((run, idx) => (
                <React.Fragment key={`walked-${idx}`}>
                    <RoadRibbon points={run} width={22} color="#202024" />
                    <RoadRibbon points={run} width={2.5} color={COLORS.primary} />
                </React.Fragment>
            ))}

            {/* Repères quotidiens */}
            {placed.map(({ node, stepNumber, isWeekStart, x, y }) => {
                const isToday = node.status === 'today';
                const isRest = node.kind === 'rest';
                const isDone = node.status === 'done' && !isRest;
                const isMissed = node.status === 'missed';
                const isCatchUp = node.status === 'catchup';
                const isLocked = node.status === 'locked';

                const size = isToday ? 48 : isRest ? 18 : 38;
                const labelW = 120;
                const nodeCenter = centerX + x;
                let labelOnRight = x >= 0;
                if (labelOnRight && nodeCenter + size / 2 + 14 + labelW > screenWidth - 16) {
                    labelOnRight = false;
                }
                if (!labelOnRight && nodeCenter - size / 2 - 14 - labelW < 16) {
                    labelOnRight = true;
                }

                return (
                    <View
                        key={node.id}
                        style={[
                            styles.nodeWrap,
                            {
                                left: nodeCenter - size / 2,
                                top: y - size / 2,
                                width: size,
                                height: size,
                            },
                        ]}
                    >
                        <Pressable
                            onPress={() => onNodePress(node)}
                            hitSlop={10}
                            style={({ pressed }) => [
                                styles.marker,
                                {
                                    width: size,
                                    height: size,
                                    borderRadius: size / 2,
                                },
                                isDone && styles.markerDone,
                                isToday && styles.markerToday,
                                isRest && !isToday && styles.markerRest,
                                isMissed && styles.markerMissed,
                                isCatchUp && styles.markerCatchUp,
                                isLocked && !isRest && styles.markerLocked,
                                pressed && !isLocked && !isMissed && styles.markerPressed,
                            ]}
                        >
                            {isToday ? (
                                <MaterialCommunityIcons
                                    name={isRest ? 'minus' : 'play'}
                                    size={20}
                                    color="#111111"
                                />
                            ) : isRest ? null : isDone ? (
                                <MaterialCommunityIcons name="check" size={18} color={COLORS.primary} />
                            ) : isMissed ? (
                                <MaterialCommunityIcons name="close" size={14} color="#A8A29E" />
                            ) : isCatchUp ? (
                                <Text style={styles.catchUpNum}>{stepNumber}</Text>
                            ) : (
                                <Text style={styles.stepNum}>{stepNumber}</Text>
                            )}
                        </Pressable>

                        <Pressable
                            onPress={() => onNodePress(node)}
                            hitSlop={6}
                            style={[
                                styles.caption,
                                { width: labelW },
                                labelOnRight
                                    ? { left: size + 14 }
                                    : { right: size + 14, alignItems: 'flex-end' },
                            ]}
                        >
                            {isWeekStart ? (
                                <Text
                                    style={[
                                        styles.weekTag,
                                        week.state === 'current' && styles.weekTagCurrent,
                                        !labelOnRight && styles.textRight,
                                    ]}
                                >
                                    Semaine {week.weekIndex}
                                </Text>
                            ) : null}

                            <Text
                                style={[
                                    styles.captionDate,
                                    isToday && styles.captionToday,
                                    isCatchUp && styles.captionCatchUp,
                                    isMissed && styles.captionMissed,
                                    isRest && !isToday && styles.captionRest,
                                    !labelOnRight && styles.textRight,
                                ]}
                            >
                                {isToday ? 'Aujourd’hui' : `${node.weekdayShort} ${node.dateLabel}`}
                            </Text>

                            {isRest || isToday || isCatchUp ? (
                                <Text
                                    style={[
                                        styles.captionSub,
                                        isCatchUp && styles.captionCatchUp,
                                        isRest && !isToday && styles.captionRest,
                                        !labelOnRight && styles.textRight,
                                    ]}
                                    numberOfLines={1}
                                >
                                    {isRest ? 'Repos' : isCatchUp ? 'À rattraper' : node.workoutTitle}
                                </Text>
                            ) : null}
                        </Pressable>
                    </View>
                );
            })}
        </View>
    );
});

export default function ChallengeMapScreen({ season }: ChallengeMapScreenProps) {
    const insets = useSafeAreaInsets();
    const { width: screenWidth } = useWindowDimensions();
    const listRef = useRef<FlatList<WeekLayoutItem>>(null);
    const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const [mountMap, setMountMap] = useState(false);
    const [mapRevealed, setMapRevealed] = useState(false);
    const [jumpDir, setJumpDir] = useState<'up' | 'down' | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const mapOpacity = useSharedValue(0);

    const [remoteJourney, setRemoteJourney] = useState<ApiChallengeJourney | null>(null);

    useEffect(() => {
        let active = true;
        setRemoteJourney(null);
        void fetchChallengeJourney(season.id)
            .then((res) => {
                if (active && res.days && res.days.length > 0) {
                    setRemoteJourney(res);
                }
            })
            .catch(() => undefined);
        return () => {
            active = false;
        };
    }, [season.id]);

    const journey = useMemo(() => {
        const base = buildChallengeJourney(season);
        if (!remoteJourney) {
            return base;
        }
        const statusByDay = new Map(remoteJourney.days.map((d) => [d.day_number, d.status]));
        const weeks = base.weeks.map((week) => ({
            ...week,
            nodes: week.nodes.map((node) => {
                const remoteStatus = statusByDay.get(node.day);
                if (!remoteStatus) {
                    return node;
                }
                if (remoteStatus === 'done') {
                    return { ...node, state: 'done' as const };
                }
                if (remoteStatus === 'today') {
                    return { ...node, state: 'today' as const };
                }
                if (remoteStatus === 'missed') {
                    return { ...node, state: 'missed' as const };
                }
                return node;
            }),
        }));
        return {
            ...base,
            weeks,
            doneCount: remoteJourney.done_count,
            totalSessions: remoteJourney.total_sessions || base.totalSessions,
        };
    }, [remoteJourney, season]);
    const amplitude = Math.min(72, Math.max(50, screenWidth * 0.18));

    const { weekItems, currentWeekArrayIndex } = useMemo(() => {
        const items: WeekLayoutItem[] = [];
        let globalCursor = 0;
        let offsetCursor = 0;
        let currentIdx = 0;

        journey.weeks.forEach((week, idx) => {
            const tileHeight = WEEK_TOP_PAD + week.nodes.length * NODE_STEP_Y + WEEK_GAP_BOTTOM;
            const nextWeek = journey.weeks[idx + 1];
            const nextFirstNode = nextWeek?.nodes[0] ?? null;
            const nextFirstGlobal = nextFirstNode ? globalCursor + week.nodes.length : null;

            if (week.state === 'current') {
                currentIdx = idx;
            }

            items.push({
                week,
                globalStartIndex: globalCursor,
                height: tileHeight,
                offset: offsetCursor,
                nextWeekFirstNode: nextFirstNode,
                nextWeekFirstGlobalIndex: nextFirstGlobal,
            });

            globalCursor += week.nodes.length;
            offsetCursor += tileHeight;
        });

        return {
            weekItems: items,
            currentWeekArrayIndex: currentIdx,
        };
    }, [journey.weeks]);

    useEffect(() => {
        let cancelled = false;
        let idleId: number | null = null;
        let timeoutId: ReturnType<typeof setTimeout> | null = null;

        const scheduleMount = () => {
            if (cancelled) {
                return;
            }
            startTransition(() => {
                setMountMap(true);
            });
        };

        const rafId = requestAnimationFrame(() => {
            if (cancelled) {
                return;
            }
            if (typeof globalThis.requestIdleCallback === 'function') {
                idleId = globalThis.requestIdleCallback(scheduleMount, { timeout: 180 });
            } else {
                timeoutId = setTimeout(scheduleMount, 110);
            }
        });

        return () => {
            cancelled = true;
            cancelAnimationFrame(rafId);
            if (idleId !== null && typeof globalThis.cancelIdleCallback === 'function') {
                globalThis.cancelIdleCallback(idleId);
            }
            if (timeoutId !== null) {
                clearTimeout(timeoutId);
            }
        };
    }, []);

    useEffect(() => {
        return () => {
            if (noticeTimer.current) {
                clearTimeout(noticeTimer.current);
            }
        };
    }, []);

    const revealMap = useCallback(() => {
        if (mapRevealed) {
            return;
        }
        mapOpacity.value = withTiming(1, {
            duration: 180,
            easing: Easing.out(Easing.cubic),
        });
        setMapRevealed(true);
    }, [mapOpacity, mapRevealed]);

    const mapFadeStyle = useAnimatedStyle(() => ({
        opacity: mapOpacity.value,
    }));

    const flashNotice = useCallback((message: string) => {
        if (noticeTimer.current) {
            clearTimeout(noticeTimer.current);
        }
        setNotice(message);
        noticeTimer.current = setTimeout(() => setNotice(null), 2200);
    }, []);

    const handleNodePress = useCallback(
        (node: JourneyNode) => {
            if (node.kind === 'rest') {
                void Haptics.selectionAsync();
                flashNotice('Jour de repos');
                return;
            }
            if (node.status === 'locked') {
                void Haptics.selectionAsync();
                flashNotice(`Disponible le ${node.dateLabel}`);
                return;
            }
            if (node.status === 'missed') {
                void Haptics.selectionAsync();
                flashNotice(`Semaine ${node.weekIndex} clôturée`);
                return;
            }

            setNotice(null);
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push({
                pathname: '/(workout)/session-detail',
                params: {
                    programId: season.programId,
                    workoutId: node.workoutId,
                    day: String(node.dayNumber),
                    challengeId: season.id,
                },
            });
        },
        [flashNotice, season.id, season.programId],
    );

    const scrollToCurrentWeek = useCallback(() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        listRef.current?.scrollToIndex({
            index: currentWeekArrayIndex,
            animated: true,
            viewPosition: 0.5,
        });
    }, [currentWeekArrayIndex]);

    const currentWeekIndexRef = useRef(currentWeekArrayIndex);
    currentWeekIndexRef.current = currentWeekArrayIndex;

    const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 15 }).current;

    const onViewableItemsChanged = useRef(
        ({ viewableItems }: { viewableItems: ViewToken<WeekLayoutItem>[] }) => {
            if (viewableItems.length === 0) {
                return;
            }
            const indices = viewableItems
                .map((token) => token.index)
                .filter((i): i is number => typeof i === 'number');
            if (indices.length === 0) {
                return;
            }
            const targetIdx = currentWeekIndexRef.current;
            if (indices.includes(targetIdx)) {
                setJumpDir((prev) => (prev === null ? prev : null));
                return;
            }
            const minVisible = Math.min(...indices);
            if (minVisible > targetIdx) {
                setJumpDir((prev) => (prev === 'down' ? prev : 'down'));
            } else {
                setJumpDir((prev) => (prev === 'up' ? prev : 'up'));
            }
        },
    ).current;

    const getItemLayout = useCallback(
        (_: ArrayLike<WeekLayoutItem> | null | undefined, index: number) => {
            const target = weekItems[index];
            return {
                length: target?.height ?? 620,
                offset: target?.offset ?? 0,
                index,
            };
        },
        [weekItems],
    );

    const renderWeek = useCallback(
        ({ item }: { item: WeekLayoutItem }) => (
            <WeekTile
                item={item}
                screenWidth={screenWidth}
                amplitude={amplitude}
                onNodePress={handleNodePress}
            />
        ),
        [amplitude, handleNodePress, screenWidth],
    );

    const bottomSafe = Math.max(insets.bottom, 16);

    return (
        <View style={styles.root}>
            <StatusBar barStyle="dark-content" />

            {mountMap ? (
                <Animated.View style={[StyleSheet.absoluteFill, mapFadeStyle]}>
                    <FlatList
                        ref={listRef}
                        data={weekItems}
                        keyExtractor={(item) => `week-${item.week.weekIndex}`}
                        renderItem={renderWeek}
                        inverted
                        initialScrollIndex={currentWeekArrayIndex}
                        getItemLayout={getItemLayout}
                        onLayout={() => {
                            requestAnimationFrame(revealMap);
                        }}
                        onViewableItemsChanged={onViewableItemsChanged}
                        viewabilityConfig={viewabilityConfig}
                        initialNumToRender={2}
                        maxToRenderPerBatch={2}
                        windowSize={3}
                        removeClippedSubviews={Platform.OS === 'android'}
                        showsVerticalScrollIndicator={false}
                        bounces
                        ListHeaderComponent={
                            <View style={[styles.startBlock, { paddingBottom: bottomSafe + 28 }]}>
                                <Text style={styles.startLabel}>Départ</Text>
                                <Text style={styles.startCount}>
                                    {journey.doneCount}/{journey.totalSessions} séances
                                </Text>
                            </View>
                        }
                        ListFooterComponent={
                            <View style={[styles.finishBlock, { paddingTop: insets.top + 68 }]}>
                                <Text style={styles.finishTitle}>{season.title}</Text>
                                <Text style={styles.finishSub}>Fin de saison</Text>
                            </View>
                        }
                    />
                </Animated.View>
            ) : null}

            {!mapRevealed ? <MapLoader /> : null}

            <Pressable
                onPress={() => router.back()}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Fermer le parcours"
                style={({ pressed }) => [
                    styles.closeBtn,
                    { top: insets.top + 10 },
                    pressed && styles.pressed,
                ]}
            >
                <MaterialCommunityIcons name="chevron-down" size={22} color="#1C1917" />
            </Pressable>

            {notice ? (
                <View
                    pointerEvents="none"
                    style={[styles.toastWrap, { bottom: bottomSafe + (jumpDir ? 56 : 8) }]}
                >
                    <View style={styles.toast}>
                        <Text style={styles.toastText}>{notice}</Text>
                    </View>
                </View>
            ) : null}

            {jumpDir && mapRevealed ? (
                <View style={[styles.jumpWrap, { bottom: bottomSafe + 6 }]}>
                    <Pressable
                        onPress={scrollToCurrentWeek}
                        style={({ pressed }) => [styles.jumpPill, pressed && styles.jumpPressed]}
                    >
                        <MaterialCommunityIcons
                            name={jumpDir === 'down' ? 'arrow-down' : 'arrow-up'}
                            size={15}
                            color="#111111"
                        />
                        <Text style={styles.jumpText}>Semaine {journey.currentWeekIndex}</Text>
                    </Pressable>
                </View>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#EFECE6',
    },
    loaderWrap: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: '#EFECE6',
        alignItems: 'center',
        justifyContent: 'center',
    },
    closeBtn: {
        position: 'absolute',
        left: 16,
        zIndex: 6,
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: '#FAF9F6',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#1C1917',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 2,
    },
    weekTile: {
        position: 'relative',
        backgroundColor: '#EFECE6',
        overflow: 'visible',
    },
    finishBlock: {
        alignItems: 'center',
        paddingBottom: 24,
        gap: 3,
    },
    finishTitle: {
        color: '#1C1917',
        fontSize: 15,
        fontWeight: '800',
        letterSpacing: -0.2,
    },
    finishSub: {
        color: '#78716C',
        fontSize: 12,
        fontWeight: '500',
    },
    startBlock: {
        alignItems: 'center',
        paddingTop: 14,
        gap: 2,
    },
    startLabel: {
        color: '#1C1917',
        fontSize: 13,
        fontWeight: '700',
    },
    startCount: {
        color: '#78716C',
        fontSize: 12,
        fontWeight: '500',
        fontVariant: ['tabular-nums'],
    },
    nodeWrap: {
        position: 'absolute',
        alignItems: 'center',
        justifyContent: 'center',
    },
    marker: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    markerDone: {
        backgroundColor: '#18181B',
    },
    markerToday: {
        backgroundColor: COLORS.primary,
        borderWidth: 2,
        borderColor: '#18181B',
    },
    markerMissed: {
        backgroundColor: '#E5E0D6',
    },
    markerCatchUp: {
        backgroundColor: '#FAF9F6',
        borderWidth: 2,
        borderColor: '#D97706',
    },
    markerRest: {
        backgroundColor: '#D6D0C4',
        borderWidth: 3,
        borderColor: '#EFECE6',
    },
    markerLocked: {
        backgroundColor: '#FAF9F6',
        borderWidth: 1.5,
        borderColor: '#D6D0C4',
    },
    markerPressed: {
        transform: [{ scale: 0.94 }],
    },
    stepNum: {
        color: '#78716C',
        fontSize: 12,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
    },
    catchUpNum: {
        color: '#B45309',
        fontSize: 12,
        fontWeight: '800',
        fontVariant: ['tabular-nums'],
    },
    caption: {
        position: 'absolute',
        justifyContent: 'center',
    },
    weekTag: {
        color: '#A8A29E',
        fontSize: 10,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.6,
        marginBottom: 2,
    },
    weekTagCurrent: {
        color: '#18181B',
    },
    captionDate: {
        color: '#44403C',
        fontSize: 13,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    captionToday: {
        color: '#18181B',
        fontSize: 14,
        fontWeight: '800',
    },
    captionCatchUp: {
        color: '#B45309',
        fontWeight: '700',
    },
    captionMissed: {
        color: '#A8A29E',
    },
    captionRest: {
        color: '#A8A29E',
        fontWeight: '500',
    },
    captionSub: {
        marginTop: 1,
        color: '#78716C',
        fontSize: 12,
        fontWeight: '500',
    },
    textRight: {
        textAlign: 'right',
    },
    toastWrap: {
        position: 'absolute',
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 7,
    },
    toast: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 999,
        backgroundColor: '#18181B',
    },
    toastText: {
        color: '#FAFAFA',
        fontSize: 12,
        fontWeight: '600',
    },
    jumpWrap: {
        position: 'absolute',
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 6,
    },
    jumpPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 15,
        paddingVertical: 9,
        borderRadius: 999,
        backgroundColor: COLORS.primary,
        borderWidth: 1.5,
        borderColor: '#18181B',
    },
    jumpPressed: {
        transform: [{ scale: 0.96 }],
    },
    jumpText: {
        color: '#111111',
        fontSize: 13,
        fontWeight: '800',
        fontVariant: ['tabular-nums'],
    },
    pressed: {
        opacity: 0.78,
    },
});
