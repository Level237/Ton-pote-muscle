import { COLORS } from '@/constants/colors';
import LeagueEmblem from '@/features/workout/components/LeagueEmblem';
import LeagueExplosionShards from '@/features/workout/components/LeagueExplosionShards';
import {
    leagueTierFromKey,
    normalizeTierKey,
    type LeagueTierKey,
} from '@/features/workout/data/leagueProgress';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import Animated, {
    cancelAnimation,
    Easing,
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withRepeat,
    withSequence,
    withSpring,
    withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const GLOW_ASSETS: Record<LeagueTierKey, number> = {
    obsidienne: require('@/assets/images/leagues/glow-obsidienne.svg'),
    unique: require('@/assets/images/leagues/glow-obsidienne.svg'),
    or: require('@/assets/images/leagues/glow-or.svg'),
    argent: require('@/assets/images/leagues/glow-argent.svg'),
    bronze: require('@/assets/images/leagues/glow-bronze.svg'),
};

const TWINKLE_STARS = [
    { x: -86, y: -58, size: 15, delay: 0 },
    { x: 92, y: -44, size: 12, delay: 480 },
    { x: -76, y: 66, size: 11, delay: 960 },
    { x: 80, y: 64, size: 14, delay: 1450 },
] as const;

export default function LeagueUpgradeScreen() {
    const insets = useSafeAreaInsets();
    const params = useLocalSearchParams<{
        direction?: string;
        toTier?: string;
        fromTier?: string;
        rank?: string;
        points?: string;
    }>();

    const isDemotion = params.direction === 'down';
    const toKey = normalizeTierKey(params.toTier) ?? 'bronze';
    const fromKey = normalizeTierKey(params.fromTier);
    const toTier = leagueTierFromKey(toKey);
    const fromTier = fromKey && fromKey !== toKey ? leagueTierFromKey(fromKey) : null;
    const isBronzeWelcome = toKey === 'bronze' && !fromTier && !isDemotion;
    const glowSource = GLOW_ASSETS[toKey];

    const title = isBronzeWelcome
        ? 'Bienvenue en Ligue Bronze'
        : isDemotion
          ? `Tu descends en Ligue ${toTier.name}`
          : toKey === 'unique'
            ? 'Champion de la Ligue Unique'
            : `Tu passes en Ligue ${toTier.name}`;

    const welcomeMessage = isBronzeWelcome
        ? 'Le classement est ouvert. Enchaîne tes séances cette semaine pour grimper vers la Ligue Argent.'
        : null;

    const rankLabel = typeof params.rank === 'string' && params.rank ? params.rank : undefined;
    const pointsLabel =
        typeof params.points === 'string' && params.points ? params.points : undefined;
    const hasStats = Boolean(!isBronzeWelcome && (rankLabel || pointsLabel));

    const spinY = useSharedValue(0);
    const badgeScale = useSharedValue(0.45);
    const badgeOpacity = useSharedValue(1);
    const floatY = useSharedValue(0);
    const starburstRotate = useSharedValue(0);
    const starburstOpacity = useSharedValue(0);
    const starburstScale = useSharedValue(0.72);

    const oldShakeX = useSharedValue(0);
    const oldScale = useSharedValue(0);
    const oldOpacity = useSharedValue(0);
    const explosionBurst = useSharedValue(0);

    const stepTitle = useSharedValue(0);
    const stepCard = useSharedValue(0);
    const stepFrom = useSharedValue(0);
    const stepArrow = useSharedValue(0);
    const stepTo = useSharedValue(0);
    const stepStats = useSharedValue(0);
    const stepFooter = useSharedValue(0);

    const triggerSpinOnce = useCallback(
        (withHaptic: boolean) => {
            if (withHaptic) {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }
            cancelAnimation(spinY);
            const nextTarget = Math.round(spinY.value / 360) * 360 + 360;
            spinY.value = withTiming(nextTarget, {
                duration: 950,
                easing: Easing.inOut(Easing.cubic),
            });
        },
        [spinY],
    );

    const playEntrance = useCallback(() => {
        cancelAnimation(spinY);
        cancelAnimation(floatY);
        cancelAnimation(badgeScale);
        cancelAnimation(badgeOpacity);
        cancelAnimation(starburstRotate);
        cancelAnimation(starburstOpacity);
        cancelAnimation(starburstScale);
        cancelAnimation(oldShakeX);
        cancelAnimation(oldScale);
        cancelAnimation(oldOpacity);
        cancelAnimation(explosionBurst);
        cancelAnimation(stepTitle);
        cancelAnimation(stepCard);
        cancelAnimation(stepFrom);
        cancelAnimation(stepArrow);
        cancelAnimation(stepTo);
        cancelAnimation(stepStats);
        cancelAnimation(stepFooter);

        spinY.value = 0;
        starburstRotate.value = 0;
        starburstOpacity.value = 0;
        starburstScale.value = 0.72;
        oldShakeX.value = 0;
        oldScale.value = 0;
        oldOpacity.value = 0;
        explosionBurst.value = 0;

        stepTitle.value = 0;
        stepCard.value = 0;
        stepFrom.value = 0;
        stepArrow.value = 0;
        stepTo.value = 0;
        stepStats.value = 0;
        stepFooter.value = 0;

        if (isDemotion && fromTier) {
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);

            badgeScale.value = 0.6;
            badgeOpacity.value = 0;
            floatY.value = -42;

            oldOpacity.value = withSequence(
                withTiming(1, { duration: 120 }),
                withDelay(400, withTiming(0, { duration: 110 })),
            );
            oldScale.value = withSequence(
                withTiming(1, { duration: 140, easing: Easing.out(Easing.cubic) }),
                withDelay(320, withTiming(1.22, { duration: 110 })),
                withTiming(0.2, { duration: 90 }),
            );
            oldShakeX.value = withDelay(
                130,
                withSequence(
                    withTiming(-8, { duration: 55 }),
                    withTiming(8, { duration: 55 }),
                    withTiming(-11, { duration: 55 }),
                    withTiming(11, { duration: 55 }),
                    withTiming(-7, { duration: 50 }),
                    withTiming(7, { duration: 50 }),
                    withTiming(0, { duration: 40 }),
                ),
            );
            explosionBurst.value = withDelay(
                490,
                withTiming(1, { duration: 760, easing: Easing.out(Easing.cubic) }),
            );

            badgeOpacity.value = withDelay(650, withTiming(1, { duration: 360 }));
            badgeScale.value = withDelay(
                650,
                withSpring(1, { damping: 14, stiffness: 150 }),
            );
            floatY.value = withDelay(
                650,
                withSequence(
                    withTiming(0, { duration: 520, easing: Easing.out(Easing.cubic) }),
                    withRepeat(
                        withSequence(
                            withTiming(-4, { duration: 2100, easing: Easing.inOut(Easing.sin) }),
                            withTiming(4, { duration: 2100, easing: Easing.inOut(Easing.sin) }),
                        ),
                        -1,
                        true,
                    ),
                ),
            );
            starburstRotate.value = withRepeat(
                withTiming(360, { duration: 34000, easing: Easing.linear }),
                -1,
                false,
            );
            starburstOpacity.value = withDelay(720, withTiming(0.55, { duration: 480 }));
            starburstScale.value = withDelay(720, withTiming(0.92, { duration: 520 }));

            stepTitle.value = withDelay(
                980,
                withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }),
            );
            stepCard.value = withDelay(
                1240,
                withTiming(1, { duration: 360, easing: Easing.out(Easing.cubic) }),
            );
            stepFrom.value = withDelay(
                1420,
                withTiming(1, { duration: 340, easing: Easing.out(Easing.cubic) }),
            );
            stepArrow.value = withDelay(
                1720,
                withTiming(1, { duration: 300, easing: Easing.out(Easing.cubic) }),
            );
            stepTo.value = withDelay(
                1980,
                withSpring(1, { damping: 13, stiffness: 165 }),
            );
            stepStats.value = withDelay(
                2280,
                withTiming(1, { duration: 360, easing: Easing.out(Easing.cubic) }),
            );
            stepFooter.value = withDelay(
                2500,
                withTiming(1, { duration: 360, easing: Easing.out(Easing.cubic) }),
            );
            return;
        }

        badgeScale.value = 0.45;
        badgeOpacity.value = 1;
        floatY.value = 16;

        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        spinY.value = withTiming(720, {
            duration: 1120,
            easing: Easing.out(Easing.cubic),
        });

        badgeScale.value = withSequence(
            withSpring(1.08, { damping: 11, stiffness: 150 }),
            withSpring(1, { damping: 14, stiffness: 180 }),
        );

        floatY.value = withSequence(
            withTiming(0, { duration: 500, easing: Easing.out(Easing.cubic) }),
            withRepeat(
                withSequence(
                    withTiming(-6, { duration: 1900, easing: Easing.inOut(Easing.sin) }),
                    withTiming(5, { duration: 1900, easing: Easing.inOut(Easing.sin) }),
                ),
                -1,
                true,
            ),
        );

        starburstRotate.value = withRepeat(
            withTiming(360, { duration: 28000, easing: Easing.linear }),
            -1,
            false,
        );

        starburstScale.value = withSequence(
            withTiming(1.04, { duration: 650, easing: Easing.out(Easing.cubic) }),
            withRepeat(
                withSequence(
                    withTiming(0.96, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
                    withTiming(1.06, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
                ),
                -1,
                true,
            ),
        );

        starburstOpacity.value = withTiming(1, {
            duration: 550,
            easing: Easing.out(Easing.cubic),
        });

        stepTitle.value = withDelay(
            420,
            withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }),
        );

        stepCard.value = withDelay(
            720,
            withTiming(1, { duration: 360, easing: Easing.out(Easing.cubic) }),
        );

        stepFrom.value = withDelay(
            900,
            withTiming(1, { duration: 340, easing: Easing.out(Easing.cubic) }),
        );
        stepArrow.value = withDelay(
            1220,
            withTiming(1, { duration: 300, easing: Easing.out(Easing.cubic) }),
        );
        stepTo.value = withDelay(
            1500,
            withSpring(1, { damping: 12, stiffness: 170 }),
        );

        stepStats.value = withDelay(
            fromTier ? 1860 : 980,
            withTiming(1, { duration: 380, easing: Easing.out(Easing.cubic) }),
        );

        stepFooter.value = withDelay(
            fromTier ? 2120 : 1200,
            withTiming(1, { duration: 380, easing: Easing.out(Easing.cubic) }),
        );
    }, [
        badgeOpacity,
        badgeScale,
        explosionBurst,
        floatY,
        fromTier,
        isDemotion,
        oldOpacity,
        oldScale,
        oldShakeX,
        spinY,
        starburstOpacity,
        starburstRotate,
        starburstScale,
        stepArrow,
        stepCard,
        stepFooter,
        stepFrom,
        stepStats,
        stepTitle,
        stepTo,
    ]);

    useEffect(() => {
        playEntrance();
        const interval = setInterval(() => {
            triggerSpinOnce(false);
        }, 5000);
        return () => clearInterval(interval);
    }, [playEntrance, triggerSpinOnce]);

    const badge3dStyle = useAnimatedStyle(() => {
        const tiltX = interpolate(
            Math.sin((spinY.value * Math.PI) / 180),
            [-1, 1],
            [-6, 6],
        );
        return {
            opacity: badgeOpacity.value,
            transform: [
                { perspective: 950 },
                { translateY: floatY.value },
                { rotateY: `${spinY.value}deg` },
                { rotateX: `${tiltX}deg` },
                { scale: badgeScale.value },
            ],
        };
    });

    const oldShatterStyle = useAnimatedStyle(() => ({
        opacity: oldOpacity.value,
        transform: [
            { translateX: oldShakeX.value },
            { scale: oldScale.value },
        ],
    }));

    const starburstStyle = useAnimatedStyle(() => ({
        opacity: starburstOpacity.value,
        transform: [
            { scale: starburstScale.value },
            { rotate: `${starburstRotate.value}deg` },
        ],
    }));

    const titleAnimStyle = useAnimatedStyle(() => ({
        opacity: stepTitle.value,
        transform: [{ translateY: interpolate(stepTitle.value, [0, 1], [14, 0]) }],
    }));

    const cardAnimStyle = useAnimatedStyle(() => ({
        opacity: stepCard.value,
        transform: [{ translateY: interpolate(stepCard.value, [0, 1], [16, 0]) }],
    }));

    const fromAnimStyle = useAnimatedStyle(() => ({
        opacity: stepFrom.value,
        transform: [{ translateX: interpolate(stepFrom.value, [0, 1], [-14, 0]) }],
    }));

    const arrowAnimStyle = useAnimatedStyle(() => ({
        opacity: stepArrow.value,
        transform: [{ translateX: interpolate(stepArrow.value, [0, 1], [-10, 0]) }],
    }));

    const toAnimStyle = useAnimatedStyle(() => ({
        opacity: interpolate(stepTo.value, [0, 0.3, 1], [0, 1, 1]),
        transform: [
            { translateX: interpolate(stepTo.value, [0, 1], [14, 0]) },
            { scale: interpolate(stepTo.value, [0, 1], [0.82, 1]) },
        ],
    }));

    const statsAnimStyle = useAnimatedStyle(() => ({
        opacity: stepStats.value,
        transform: [{ translateY: interpolate(stepStats.value, [0, 1], [10, 0]) }],
    }));

    const footerAnimStyle = useAnimatedStyle(() => ({
        opacity: stepFooter.value,
        transform: [{ translateY: interpolate(stepFooter.value, [0, 1], [14, 0]) }],
    }));

    const handleShare = () => {
        void Haptics.selectionAsync();
        const details =
            rankLabel && pointsLabel ? ` (${rankLabel} · ${pointsLabel})` : '';
        void Share.share({
            message: `${title} sur Ton Pote Musclé !${details}`,
        }).catch(() => undefined);
    };

    return (
        <View style={styles.root}>
            <StatusBar style="light" />

            <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
                <Pressable
                    onPress={() => router.back()}
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel="Fermer"
                    style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
                >
                    <MaterialCommunityIcons name="close" size={20} color="#A1A1AA" />
                </Pressable>
            </View>

            <View style={styles.stage}>
                <View style={styles.emblemStage}>
                    <Animated.View pointerEvents="none" style={[styles.starburstWrap, starburstStyle]}>
                        <Image source={glowSource} style={styles.starburstSvg} contentFit="contain" />
                    </Animated.View>

                    {!isDemotion
                        ? TWINKLE_STARS.map((star, index) => (
                              <TwinkleStar
                                  key={index}
                                  x={star.x}
                                  y={star.y}
                                  size={star.size}
                                  delay={star.delay}
                                  color={toTier.accent}
                              />
                          ))
                        : null}

                    {isDemotion && fromTier ? (
                        <>
                            <LeagueExplosionShards
                                progress={explosionBurst}
                                primaryColor={fromTier.accent}
                            />
                            <Animated.View
                                pointerEvents="none"
                                style={[styles.oldBadgeOverlay, oldShatterStyle]}
                            >
                                <LeagueEmblem tier={fromTier} size="xl" />
                            </Animated.View>
                        </>
                    ) : null}

                    <Pressable
                        onPress={() => triggerSpinOnce(true)}
                        accessibilityRole="button"
                        accessibilityLabel="Badge de ligue"
                    >
                        <Animated.View style={[styles.badgeWrap, badge3dStyle]}>
                            <LeagueEmblem tier={toTier} size="xl" />
                        </Animated.View>
                    </Pressable>
                </View>

                <Animated.Text style={[styles.title, titleAnimStyle]}>{title}</Animated.Text>

                {welcomeMessage ? (
                    <Animated.Text style={[styles.welcomeMessage, cardAnimStyle]}>
                        {welcomeMessage}
                    </Animated.Text>
                ) : fromTier || hasStats ? (
                    <Animated.View style={[styles.summaryCard, cardAnimStyle]}>
                        {fromTier ? (
                            <>
                                <View style={styles.transitionRow}>
                                    <Animated.View style={[styles.tierPill, fromAnimStyle]}>
                                        <LeagueEmblem tier={fromTier} size="2xs" active={false} />
                                        <Text style={styles.tierPillMuted}>
                                            {fromTier.name} {fromTier.code}
                                        </Text>
                                    </Animated.View>

                                    <Animated.View style={arrowAnimStyle}>
                                        <MaterialCommunityIcons
                                            name={isDemotion ? 'arrow-bottom-right' : 'arrow-right'}
                                            size={18}
                                            color={isDemotion ? '#F87171' : toTier.accent}
                                        />
                                    </Animated.View>

                                    <Animated.View style={[styles.tierPill, toAnimStyle]}>
                                        <LeagueEmblem tier={toTier} size="2xs" />
                                        <Text style={styles.tierPillActive}>
                                            {toTier.name} {toTier.code}
                                        </Text>
                                    </Animated.View>
                                </View>
                                {hasStats ? <View style={styles.cardDivider} /> : null}
                            </>
                        ) : null}

                        {hasStats ? (
                            <Animated.View style={[styles.statsRow, statsAnimStyle]}>
                                {rankLabel ? (
                                    <View style={styles.statCell}>
                                        <Text style={styles.statKey}>Classement</Text>
                                        <Text style={styles.statVal}>{rankLabel}</Text>
                                    </View>
                                ) : null}
                                {rankLabel && pointsLabel ? <View style={styles.statDivider} /> : null}
                                {pointsLabel ? (
                                    <View style={styles.statCell}>
                                        <Text style={styles.statKey}>Score</Text>
                                        <Text style={styles.statVal}>{pointsLabel}</Text>
                                    </View>
                                ) : null}
                            </Animated.View>
                        ) : null}
                    </Animated.View>
                ) : null}
            </View>

            <Animated.View
                style={[
                    styles.footer,
                    { paddingBottom: Math.max(insets.bottom + 14, 24) },
                    footerAnimStyle,
                ]}
            >
                <Pressable
                    onPress={() => {
                        void Haptics.selectionAsync();
                        router.back();
                    }}
                    style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
                >
                    <Text style={styles.ctaLabel}>
                        {isDemotion ? 'Reprendre la remontée' : 'Continuer'}
                    </Text>
                </Pressable>

                {!isBronzeWelcome && !isDemotion ? (
                    <Pressable
                        onPress={handleShare}
                        hitSlop={10}
                        style={({ pressed }) => [styles.shareLink, pressed && styles.pressed]}
                    >
                        <MaterialCommunityIcons
                            name="share-variant-outline"
                            size={16}
                            color="#A1A1AA"
                        />
                        <Text style={styles.shareLinkText}>Partager ma montée</Text>
                    </Pressable>
                ) : null}
            </Animated.View>
        </View>
    );
}

function TwinkleStar({
    x,
    y,
    size,
    delay,
    color,
}: {
    x: number;
    y: number;
    size: number;
    delay: number;
    color: string;
}) {
    const pulse = useSharedValue(0);

    useEffect(() => {
        pulse.value = withDelay(
            delay,
            withRepeat(
                withSequence(
                    withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
                    withTiming(0.15, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
                ),
                -1,
                true,
            ),
        );
        return () => cancelAnimation(pulse);
    }, [delay, pulse]);

    const style = useAnimatedStyle(() => ({
        opacity: pulse.value,
        transform: [
            { translateX: x },
            { translateY: y },
            { scale: interpolate(pulse.value, [0.15, 1], [0.6, 1.1]) },
        ],
    }));

    return (
        <Animated.View pointerEvents="none" style={[styles.twinkleWrap, style]}>
            <MaterialCommunityIcons name="star-four-points" size={size} color={color} />
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#0D0D0E',
    },
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
        paddingHorizontal: 18,
        paddingBottom: 10,
    },
    iconBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#161618',
        alignItems: 'center',
        justifyContent: 'center',
    },
    stage: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 24,
    },
    emblemStage: {
        width: 280,
        height: 280,
        alignItems: 'center',
        justifyContent: 'center',
    },
    starburstWrap: {
        position: 'absolute',
        width: 300,
        height: 300,
        alignItems: 'center',
        justifyContent: 'center',
    },
    starburstSvg: {
        width: 300,
        height: 300,
    },
    twinkleWrap: {
        position: 'absolute',
    },
    badgeWrap: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    oldBadgeOverlay: {
        position: 'absolute',
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        marginTop: 12,
        color: '#FAFAFA',
        fontSize: 27,
        fontWeight: '800',
        letterSpacing: -0.6,
        textAlign: 'center',
    },
    welcomeMessage: {
        marginTop: 14,
        color: '#A1A1AA',
        fontSize: 15,
        lineHeight: 22,
        textAlign: 'center',
        maxWidth: 300,
    },
    summaryCard: {
        width: '100%',
        marginTop: 28,
        backgroundColor: '#141416',
        borderRadius: 18,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
        overflow: 'hidden',
    },
    transitionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 15,
    },
    tierPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    tierPillMuted: {
        color: '#71717A',
        fontSize: 13,
        fontWeight: '600',
    },
    tierPillActive: {
        color: '#FAFAFA',
        fontSize: 13,
        fontWeight: '700',
    },
    cardDivider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(255,255,255,0.07)',
    },
    statsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 15,
    },
    statCell: {
        flex: 1,
        alignItems: 'center',
        gap: 3,
    },
    statDivider: {
        width: StyleSheet.hairlineWidth,
        height: 28,
        backgroundColor: 'rgba(255,255,255,0.08)',
    },
    statKey: {
        color: '#71717A',
        fontSize: 12,
        fontWeight: '500',
    },
    statVal: {
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
    },
    footer: {
        paddingHorizontal: 20,
        gap: 12,
        alignItems: 'center',
    },
    cta: {
        width: '100%',
        minHeight: 54,
        borderRadius: 27,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    ctaPressed: {
        transform: [{ scale: 0.985 }],
        opacity: 0.92,
    },
    ctaLabel: {
        color: '#111111',
        fontSize: 16,
        fontWeight: '800',
    },
    shareLink: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 4,
    },
    shareLinkText: {
        color: '#A1A1AA',
        fontSize: 14,
        fontWeight: '600',
    },
    pressed: {
        opacity: 0.72,
    },
});
