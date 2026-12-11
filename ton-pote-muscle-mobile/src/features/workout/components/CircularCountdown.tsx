import { COLORS } from '@/constants/colors';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
    Extrapolation,
    interpolate,
    useAnimatedStyle,
    type SharedValue,
} from 'react-native-reanimated';

type CircularCountdownProps = {
    size?: number;
    strokeWidth?: number;
    /** 1 = plein, 0 = vide. */
    progress: SharedValue<number>;
    color?: string;
    trackColor?: string;
    children?: React.ReactNode;
};

/**
 * Anneau de décompte 60fps sans dépendance SVG (double demi-cercle masqué).
 */
const CircularCountdown = ({
    size = 164,
    strokeWidth = 7,
    progress,
    color = COLORS.primary,
    trackColor = '#202024',
    children,
}: CircularCountdownProps) => {
    const half = size / 2;

    const rightStyle = useAnimatedStyle(() => {
        const deg = interpolate(progress.value, [0, 0.5, 1], [-135, 45, 45], Extrapolation.CLAMP);
        return {
            transform: [{ rotate: `${deg}deg` }],
        };
    });

    const leftStyle = useAnimatedStyle(() => {
        const deg = interpolate(progress.value, [0, 0.5, 1], [-135, -135, 45], Extrapolation.CLAMP);
        return {
            transform: [{ rotate: `${deg}deg` }],
        };
    });

    const ringBase = {
        width: size,
        height: size,
        borderRadius: half,
        borderWidth: strokeWidth,
    };

    return (
        <View style={[styles.wrap, { width: size, height: size }]}>
            <View style={[styles.track, ringBase, { borderColor: trackColor }]} />

            <View style={[styles.clipRight, { width: half, height: size }]}>
                <Animated.View
                    style={[
                        styles.halfRingRight,
                        ringBase,
                        {
                            borderTopColor: color,
                            borderRightColor: color,
                            borderBottomColor: 'transparent',
                            borderLeftColor: 'transparent',
                        },
                        rightStyle,
                    ]}
                />
            </View>

            <View style={[styles.clipLeft, { width: half, height: size }]}>
                <Animated.View
                    style={[
                        styles.halfRingLeft,
                        ringBase,
                        {
                            borderBottomColor: color,
                            borderLeftColor: color,
                            borderTopColor: 'transparent',
                            borderRightColor: 'transparent',
                        },
                        leftStyle,
                    ]}
                />
            </View>

            <View style={styles.center}>{children}</View>
        </View>
    );
};

const styles = StyleSheet.create({
    wrap: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    track: {
        position: 'absolute',
    },
    clipRight: {
        position: 'absolute',
        right: 0,
        top: 0,
        overflow: 'hidden',
    },
    halfRingRight: {
        position: 'absolute',
        right: 0,
        top: 0,
    },
    clipLeft: {
        position: 'absolute',
        left: 0,
        top: 0,
        overflow: 'hidden',
    },
    halfRingLeft: {
        position: 'absolute',
        left: 0,
        top: 0,
    },
    center: {
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default CircularCountdown;
