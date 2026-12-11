import { COLORS } from '@/constants/colors';
import { markOnboarded } from '@/features/auth/session';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
    Easing,
    Extrapolation,
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
    type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ONBOARDING_DATA } from '../data/onboarding';

const LAST = ONBOARDING_DATA.length - 1;
const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const FADE = {
    duration: 420,
    easing: Easing.bezier(0.23, 1, 0.32, 1),
};

type LayerProps = {
    index: number;
    progress: SharedValue<number>;
};

const FadeCopy = ({ index, progress }: LayerProps) => {
    const item = ONBOARDING_DATA[index];
    const style = useAnimatedStyle(() => ({
        opacity: interpolate(
            progress.value,
            [index - 0.55, index, index + 0.55],
            [0, 1, 0],
            Extrapolation.CLAMP,
        ),
        transform: [
            {
                translateY: interpolate(
                    progress.value,
                    [index - 1, index, index + 1],
                    [12, 0, -8],
                    Extrapolation.CLAMP,
                ),
            },
        ],
    }));

    return (
        <Animated.View style={[styles.copyBlock, style]} pointerEvents="none">
            <Text style={styles.headline}>
                {item.line1}
                {'\n'}
                {item.line2}
                <Text style={styles.accent}>{item.accent}</Text>
            </Text>
            <Text style={styles.description}>{item.description}</Text>
        </Animated.View>
    );
};

const FadeDot = ({ index, progress }: LayerProps) => {
    const style = useAnimatedStyle(() => {
        const active = interpolate(
            progress.value,
            [index - 1, index, index + 1],
            [0, 1, 0],
            Extrapolation.CLAMP,
        );
        return {
            width: 6 + active * 16,
            opacity: 0.35 + active * 0.65,
        };
    });

    return <Animated.View style={[styles.dot, style]} />;
};

const OnboardingScreen = () => {
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const progress = useSharedValue(0);
    const [index, setIndex] = useState(0);

    useEffect(() => {
        ONBOARDING_DATA.forEach((item) => {
            void Image.loadAsync(item.image);
        });
    }, []);

    const finish = () => {
        void markOnboarded().finally(() => {
            router.replace('/(auth)');
        });
    };

    const goTo = (next: number) => {
        progress.value = withTiming(next, FADE);
        setIndex(next);
    };

    const handleNext = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        if (index < LAST) {
            goTo(index + 1);
        } else {
            finish();
        }
    };

    const handleSkip = () => {
        Haptics.selectionAsync();
        finish();
    };

    return (
        <View style={styles.container}>
            <View style={styles.photoStage}>
                <Image
                    source={ONBOARDING_DATA[index].image}
                    style={styles.photo}
                    contentFit="cover"
                    contentPosition="center"
                    cachePolicy="memory-disk"
                    transition={420}
                />
            </View>

            <View pointerEvents="none" style={styles.textScrim} />

            <Pressable
                onPress={handleSkip}
                hitSlop={8}
                style={({ pressed }) => [
                    styles.skip,
                    { top: insets.top + 10 },
                    pressed && styles.pressed,
                ]}
            >
                <Text style={styles.skipLabel}>Passer</Text>
                <MaterialCommunityIcons name="chevron-right" size={16} color="#F2F2F0" />
            </Pressable>

            <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]} pointerEvents="box-none">
                <View style={styles.copyStack}>
                    {ONBOARDING_DATA.map((item, slideIndex) => (
                        <FadeCopy key={item.id} index={slideIndex} progress={progress} />
                    ))}
                </View>

                <View style={styles.pagination}>
                    {ONBOARDING_DATA.map((item, slideIndex) => (
                        <FadeDot key={item.id} index={slideIndex} progress={progress} />
                    ))}
                </View>

                <Pressable onPress={handleNext} style={({ pressed }) => [styles.next, pressed && styles.nextPressed]}>
                    <Text style={styles.nextLabel}>{index === LAST ? 'C’est parti' : 'Suivant'}</Text>
                    <MaterialCommunityIcons name="arrow-right" size={18} color="#111111" />
                </Pressable>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0A0A0A',
    },
    photoStage: {
        ...StyleSheet.absoluteFillObject,
        width: SCREEN_W,
        height: SCREEN_H,
        overflow: 'hidden',
    },
    photo: {
        width: SCREEN_W,
        height: SCREEN_H,
    },
    textScrim: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: SCREEN_H * 0.42,
        backgroundColor: 'rgba(0,0,0,0.32)',
    },
    skip: {
        position: 'absolute',
        right: 20,
        zIndex: 20,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        minHeight: 36,
        paddingHorizontal: 14,
        borderRadius: 20,
        backgroundColor: 'rgba(18,18,18,0.55)',
        borderWidth: 1,
        borderColor: 'rgba(242,242,240,0.14)',
    },
    skipLabel: {
        color: '#F2F2F0',
        fontSize: 14,
        fontWeight: '600',
    },
    pressed: {
        opacity: 0.7,
        transform: [{ scale: 0.98 }],
    },
    footer: {
        position: 'absolute',
        left: 22,
        right: 22,
        bottom: 0,
        gap: 22,
        zIndex: 10,
    },
    copyStack: {
        minHeight: 148,
        justifyContent: 'flex-end',
    },
    copyBlock: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
    },
    headline: {
        color: '#F5F5F5',
        fontSize: 34,
        lineHeight: 40,
        fontWeight: '800',
        letterSpacing: -0.6,
    },
    accent: {
        color: COLORS.primary,
    },
    description: {
        marginTop: 12,
        color: '#B8B8B0',
        fontSize: 15,
        lineHeight: 22,
        fontWeight: '400',
        maxWidth: '94%',
    },
    pagination: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    dot: {
        height: 6,
        borderRadius: 3,
        backgroundColor: COLORS.primary,
    },
    next: {
        minHeight: 56,
        borderRadius: 28,
        backgroundColor: COLORS.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    nextPressed: {
        transform: [{ scale: 0.985 }],
        opacity: 0.92,
    },
    nextLabel: {
        color: '#111111',
        fontSize: 16,
        fontWeight: '800',
    },
});

export default OnboardingScreen;
