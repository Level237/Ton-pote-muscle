import { COLORS } from '@/constants/colors';
import ChallengeTimeline from '@/features/workout/components/ChallengeTimeline';
import GradientScrim from '@/features/workout/components/GradientScrim';
import { usePrivateChallengeForProgram } from '@/features/workout/data/privateChallenges';
import { joinProgram, useProgramRuns } from '@/features/workout/data/programEnrollment';
import { firstWorkoutSlot, type Program } from '@/features/workout/data/programs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import {
    Dimensions,
    Pressable,
    StatusBar,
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
const HERO_H = Math.min(Math.max(Math.round(SCREEN_H * 0.44), 310), 400);
const HEADER_BAR_H = 52;

type ProgramDetailScreenProps = {
    program: Program;
    fallbackTitle?: string;
};

export default function ProgramDetailScreen({ program, fallbackTitle }: ProgramDetailScreenProps) {
    const insets = useSafeAreaInsets();
    const scrollY = useSharedValue(0);
    const runs = useProgramRuns();
    const existingSalon = usePrivateChallengeForProgram(program.id);
    const run = runs.find((entry) => entry.programId === program.id);
    const completedSessions = run?.completedSessions ?? 0;

    const nextSlot = useMemo(() => {
        const slots = program.schedule.filter((slot) => slot.kind === 'workout' && slot.workoutId);
        if (slots.length === 0) {
            return firstWorkoutSlot(program);
        }
        if (completedSessions >= slots.length) {
            return slots[0];
        }
        return slots[completedSessions] ?? slots[0];
    }, [completedSessions, program]);

    const onScroll = useAnimatedScrollHandler({
        onScroll: (event) => {
            scrollY.value = event.contentOffset.y;
        },
    });

    const fadeStart = HERO_H - insets.top - HEADER_BAR_H - 56;
    const fadeEnd = HERO_H - insets.top - HEADER_BAR_H;

    const headerBgStyle = useAnimatedStyle(() => ({
        opacity: interpolate(scrollY.value, [fadeStart, fadeEnd], [0, 1], Extrapolation.CLAMP),
    }));

    const headerTitleStyle = useAnimatedStyle(() => ({
        opacity: interpolate(scrollY.value, [fadeStart + 12, fadeEnd + 8], [0, 1], Extrapolation.CLAMP),
        transform: [
            {
                translateY: interpolate(
                    scrollY.value,
                    [fadeStart + 12, fadeEnd + 8],
                    [6, 0],
                    Extrapolation.CLAMP,
                ),
            },
        ],
    }));

    const backCircleStyle = useAnimatedStyle(() => ({
        backgroundColor: `rgba(13,13,14,${interpolate(
            scrollY.value,
            [fadeStart, fadeEnd],
            [0.48, 0],
            Extrapolation.CLAMP,
        ).toFixed(3)})`,
    }));

    const handleStart = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        joinProgram(program.id);
        if (!nextSlot?.workoutId) {
            return;
        }
        router.push({
            pathname: '/(workout)/session-detail',
            params: {
                programId: program.id,
                workoutId: nextSlot.workoutId,
                day: String(nextSlot.day),
            },
        });
    };

    const title = program.title || fallbackTitle || 'Programme';
    const heroSource = program.image ?? require('@/assets/images/workout1.jpg');
    const nextDay = nextSlot?.day ?? 1;

    return (
        <View style={styles.root}>
            <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

            <View
                pointerEvents="box-none"
                style={[styles.stickyHeader, { height: insets.top + HEADER_BAR_H }]}
            >
                <Animated.View pointerEvents="none" style={[styles.stickyBg, headerBgStyle]} />
                <View style={[styles.stickyRow, { paddingTop: insets.top }]}>
                    <Pressable
                        onPress={() => router.back()}
                        hitSlop={12}
                        style={({ pressed }) => [pressed && styles.pressed]}
                    >
                        <Animated.View style={[styles.backBtn, backCircleStyle]}>
                            <MaterialCommunityIcons name="chevron-left" size={26} color="#FAFAFA" />
                        </Animated.View>
                    </Pressable>

                    <Animated.Text style={[styles.stickyTitle, headerTitleStyle]} numberOfLines={1}>
                        {title}
                    </Animated.Text>

                    <View style={styles.headerSpacer} />
                </View>
            </View>

            <Animated.ScrollView
                onScroll={onScroll}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 104 }]}
            >
                <View style={[styles.hero, { height: HERO_H }]}>
                    <Image
                        source={heroSource}
                        style={StyleSheet.absoluteFill}
                        contentFit="cover"
                        contentPosition="top"
                    />
                    <GradientScrim rgb="13,13,14" direction="top" heightPercent="28%" maxAlpha={0.55} />
                    <GradientScrim rgb="13,13,14" direction="bottom" heightPercent="72%" />

                    <View style={styles.heroCopy}>
                        <Text style={styles.title}>{title}</Text>
                        <Text style={styles.subtitle}>{program.description}</Text>
                    </View>
                </View>

                <View style={styles.roadmapWrap}>
                    <ChallengeTimeline program={program} completedSessions={completedSessions} />
                </View>
            </Animated.ScrollView>

            <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 14) }]}>
                <View style={styles.footerRow}>
                    <Pressable
                        onPress={() => {
                            void Haptics.selectionAsync();
                            if (existingSalon) {
                                router.push({
                                    pathname: '/(workout)/challenge-detail',
                                    params: {
                                        id: existingSalon.id,
                                        kind: 'challenge',
                                        title: existingSalon.title,
                                    },
                                });
                                return;
                            }
                            router.push({
                                pathname: '/(workout)/create-private-challenge',
                                params: { programId: program.id },
                            });
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={
                            existingSalon
                                ? 'Ouvrir le salon privé de ce programme'
                                : 'Inviter des amis sur ce programme'
                        }
                        style={({ pressed }) => [styles.inviteBtn, pressed && styles.pressed]}
                    >
                        <MaterialCommunityIcons
                            name={existingSalon ? 'account-group-outline' : 'account-multiple-plus-outline'}
                            size={22}
                            color="#FAFAFA"
                        />
                    </Pressable>

                    <Pressable
                        onPress={handleStart}
                        style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
                    >
                        <Text style={styles.ctaLabel}>Commencer le jour {nextDay}</Text>
                    </Pressable>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#0D0D0E',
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
    stickyRow: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        gap: 8,
    },
    backBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        alignItems: 'center',
        justifyContent: 'center',
    },
    stickyTitle: {
        flex: 1,
        color: '#FAFAFA',
        fontSize: 17,
        fontWeight: '700',
        letterSpacing: -0.2,
        textAlign: 'center',
    },
    headerSpacer: {
        width: 38,
    },
    scroll: {
        flexGrow: 1,
    },
    hero: {
        width: '100%',
        backgroundColor: '#141416',
        justifyContent: 'flex-end',
        overflow: 'hidden',
    },
    heroCopy: {
        paddingHorizontal: 20,
        paddingBottom: 16,
        zIndex: 4,
    },
    title: {
        color: '#FAFAFA',
        fontSize: 32,
        lineHeight: 36,
        fontWeight: '800',
        letterSpacing: -0.7,
    },
    subtitle: {
        marginTop: 8,
        color: '#D4D4D8',
        fontSize: 15,
        lineHeight: 21,
    },
    roadmapWrap: {
        paddingTop: 26,
    },
    footer: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: 16,
        paddingTop: 12,
        backgroundColor: '#0D0D0E',
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(255,255,255,0.08)',
    },
    footerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    inviteBtn: {
        width: 54,
        height: 54,
        borderRadius: 14,
        backgroundColor: '#18181B',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    cta: {
        flex: 1,
        minHeight: 54,
        borderRadius: 14,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    ctaPressed: {
        opacity: 0.9,
        transform: [{ scale: 0.99 }],
    },
    ctaLabel: {
        color: '#111111',
        fontSize: 16,
        fontWeight: '800',
    },
    pressed: {
        opacity: 0.75,
    },
    modalBackdrop: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0,0,0,0.68)',
    },
    modalDismiss: {
        flex: 1,
    },
    sheet: {
        backgroundColor: '#141416',
        borderTopLeftRadius: 22,
        borderTopRightRadius: 22,
        paddingHorizontal: 20,
        paddingTop: 10,
    },
    sheetHandle: {
        width: 38,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#3F3F46',
        alignSelf: 'center',
        marginBottom: 18,
    },
    sheetTitle: {
        color: '#FAFAFA',
        fontSize: 20,
        fontWeight: '800',
        letterSpacing: -0.4,
    },
    sheetSub: {
        marginTop: 5,
        marginBottom: 18,
        color: '#A1A1AA',
        fontSize: 13,
        lineHeight: 19,
    },
    optionLabel: {
        color: '#71717A',
        fontSize: 12,
        fontWeight: '700',
        marginBottom: 8,
    },
    optionRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 16,
    },
    optionChip: {
        flex: 1,
        height: 42,
        borderRadius: 12,
        backgroundColor: '#1C1C20',
        alignItems: 'center',
        justifyContent: 'center',
    },
    optionChipActive: {
        backgroundColor: COLORS.primary,
    },
    optionText: {
        color: '#D4D4D8',
        fontSize: 13,
        fontWeight: '600',
    },
    optionTextActive: {
        color: '#111111',
        fontWeight: '800',
    },
    codeBox: {
        backgroundColor: '#1C1C20',
        borderRadius: 14,
        paddingVertical: 18,
        alignItems: 'center',
        gap: 6,
        marginBottom: 8,
    },
    codeLabel: {
        color: '#71717A',
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 1,
    },
    codeValue: {
        color: COLORS.primary,
        fontSize: 26,
        fontWeight: '800',
        letterSpacing: 1.5,
        fontVariant: ['tabular-nums'],
    },
    sheetActions: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 12,
    },
    secondaryBtn: {
        flex: 1,
        minHeight: 48,
        borderRadius: 12,
        backgroundColor: '#1E1E22',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 7,
    },
    secondaryBtnLabel: {
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '700',
    },
    primarySheetBtn: {
        flex: 1,
        minHeight: 48,
        borderRadius: 12,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    primarySheetLabel: {
        color: '#111111',
        fontSize: 15,
        fontWeight: '800',
    },
});
