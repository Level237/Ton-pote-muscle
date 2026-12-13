import { COLORS } from '@/constants/colors';
import { getAccountPreferences } from '@/features/account/preferences';
import LeagueEmblem from '@/features/workout/components/LeagueEmblem';
import LeagueExplosionShards from '@/features/workout/components/LeagueExplosionShards';
import {
    leagueTierFromKey,
    normalizeTierKey,
    type LeagueTierKey,
} from '@/features/workout/data/leagueProgress';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef } from 'react';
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

const LEAGUE_UP_SOUND = require('@/assets/sounds/league-up.mp3');
const LEAGUE_DOWN_SOUND = require('@/assets/sounds/league-down.mp3');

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

    const upPlayer = useAudioPlayer(LEAGUE_UP_SOUND);
    const downPlayer = useAudioPlayer(LEAGUE_DOWN_SOUND);
    const soundTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const clearScheduled = useCallback(() => {
        if (soundTimerRef.current) {
            clearTimeout(soundTimerRef.current);
            soundTimerRef.current = null;
        }
    }, []);

    useEffect(() => {
        setAudioModeAsync({
            playsInSilentMode: true,
            interruptionMode: 'mixWithOthers',
        }).catch(() => undefined);
    }, []);

    const playSound = useCallback((player: ReturnType<typeof useAudioPlayer>) => {
        if (!getAccountPreferences().soundEffects) {
            return;
        }
        try {
            void player.seekTo(0);
            player.play();
        } catch {
            // ignore playback errors
        }
    }, []);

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

    const titleProgress = useSharedValue(0);
    const contentProgress = useSharedValue(0);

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
        cancelAnimation(titleProgress);
        cancelAnimation(contentProgress);

        spinY.value = 0;
        starburstRotate.value = 0;
        starburstOpacity.value = 0;
        starburstScale.value = 0.72;
        oldShakeX.value = 0;
        oldScale.value = 0;
        oldOpacity.value = 0;
        explosionBurst.value = 0;
        titleProgress.value = 0;
        contentProgress.value = 0;

        clearScheduled();

        if (isDemotion && fromTier) {
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            soundTimerRef.current = setTimeout(() => playSound(downPlayer), 480);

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

            titleProgress.value = withDelay(
                750,
                withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }),
            );
            contentProgress.value = withDelay(
                3350,
                withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }),
            );
            return;
        }

        badgeScale.value = 0.45;
        badgeOpacity.value = 1;
        floatY.value = 16;

        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        playSound(upPlayer);

        spinY.value = withTiming(720, {
            duration: 1250,
            easing: Easing.out(Easing.cubic),
        });

        badgeScale.value = withSequence(
            withSpring(1.08, { damping: 11, stiffness: 150 }),
            withSpring(1, { damping: 14, stiffness: 180 }),
        );

        floatY.value = withSequence(
            withTiming(0, { duration: 520, easing: Easing.out(Easing.cubic) }),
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

        titleProgress.value = withDelay(
            260,
            withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }),
        );
        contentProgress.value = withDelay(
            7600,
            withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }),
        );
    }, [
        badgeOpacity,
        badgeScale,
        clearScheduled,
        contentProgress,
        downPlayer,
        explosionBurst,
        floatY,
        fromTier,
        isDemotion,
        oldOpacity,
        oldScale,
        oldShakeX,
        playSound,
        spinY,
        starburstOpacity,
        starburstRotate,
        starburstScale,
        titleProgress,
        upPlayer,
    ]);

    useEffect(() => {
        playEntrance();
        const interval = setInterval(() => {
            triggerSpinOnce(false);
        }, 5000);
        return () => {
            clearInterval(interval);
            clearScheduled();
        };
    }, [clearScheduled, playEntrance, triggerSpinOnce]);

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
        transform: [{ translateX: oldShakeX.value }, { scale: oldScale.value }],
    }));

    const starburstStyle = useAnimatedStyle(() => ({
        opacity: starburstOpacity.value,
        transform: [
            { scale: starburstScale.value },
            { rotate: `${starburstRotate.value}deg` },
        ],
    }));

    const titleAnimStyle = useAnimatedStyle(() => ({
        opacity: titleProgress.value,
        transform: [{ translateY: interpolate(titleProgress.value, [0, 1], [14, 0]) }],
    }));

    const contentAnimStyle = useAnimatedStyle(() => ({
        opacity: contentProgress.value,
        transform: [{ translateY: interpolate(contentProgress.value, [0, 1], [14, 0]) }],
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
                    <Animated.Text style={[styles.welcomeMessage, contentAnimStyle]}>
                        {welcomeMessage}
                    </Animated.Text>
                ) : fromTier || hasStats ? (
                    <Animated.View style={[styles.summaryCard, contentAnimStyle]}>
                        {fromTier ? (
                            <>
                                <View style={styles.transitionRow}>
                                    <View style={styles.tierPill}>
                                        <LeagueEmblem tier={fromTier} size="2xs" active={false} />
                                        <Text style={styles.tierPillMuted}>
                                            {fromTier.name} {fromTier.code}
                                        </Text>
                                    </View>

                                    <MaterialCommunityIcons
                                        name={isDemotion ? 'arrow-bottom-right' : 'arrow-right'}
                                        size={18}
                                        color={isDemotion ? '#F87171' : toTier.accent}
                                    />

                                    <View style={styles.tierPill}>
                                        <LeagueEmblem tier={toTier} size="2xs" />
                                        <Text style={styles.tierPillActive}>
                                            {toTier.name} {toTier.code}
                                        </Text>
                                    </View>
                                </View>
                                {hasStats ? <View style={styles.cardDivider} /> : null}
                            </>
                        ) : null}

                        {hasStats ? (
                            <View style={styles.statsRow}>
                                {rankLabel ? (
                                    <View style={styles.statCell}>
                                        <Text style={styles.statKey}>Classement</Text>
                                        <Text style={styles.statVal}>{rankLabel}</Text>
                                    </View>
                                ) : null}
                                {rankLabel && pointsLabel ? (
                                    <View style={styles.statDivider} />
                                ) : null}
                                {pointsLabel ? (
                                    <View style={styles.statCell}>
                                        <Text style={styles.statKey}>Score</Text>
                                        <Text style={styles.statVal}>{pointsLabel}</Text>
                                    </View>
                                ) : null}
                            </View>
                        ) : null}
                    </Animated.View>
                ) : null}
            </View>

            <Animated.View
                style={[
                    styles.footer,
                    { paddingBottom: Math.max(insets.bottom + 14, 24) },
                    contentAnimStyle,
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
