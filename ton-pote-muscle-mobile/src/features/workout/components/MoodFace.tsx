import { COLORS } from '@/constants/colors';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

export type MoodKind = 'hard' | 'perfect' | 'easy';

type MoodFaceProps = {
    kind: MoodKind;
    active: boolean;
    size?: number;
};

/**
 * Visage expressif dessiné en pure View.
 * hard : yeux plissés > <, bouche vers le bas.
 * perfect : yeux ronds, grand sourire.
 * easy : yeux fermés détendus, léger sourire.
 */
export default function MoodFace({ kind, active, size = 58 }: MoodFaceProps) {
    const scale = useSharedValue(active ? 1.06 : 1);

    useEffect(() => {
        scale.value = withSpring(active ? 1.06 : 1, { damping: 14, stiffness: 240 });
    }, [active, scale]);

    const animStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const ink = active ? '#111111' : '#71717A';
    const u = size / 64;

    return (
        <Animated.View
            style={[
                styles.face,
                {
                    width: size,
                    height: size,
                    borderRadius: size / 2,
                    backgroundColor: active ? COLORS.primary : '#1E1E22',
                },
                animStyle,
            ]}
        >
            <View style={[styles.eyesRow, { gap: 15 * u, marginTop: -3 * u }]}>
                {kind === 'hard' ? (
                    <>
                        <SquintEye ink={ink} u={u} pointing="right" />
                        <SquintEye ink={ink} u={u} pointing="left" />
                    </>
                ) : kind === 'perfect' ? (
                    <>
                        <View style={dot(u, ink)} />
                        <View style={dot(u, ink)} />
                    </>
                ) : (
                    <>
                        <View style={closedEye(u, ink)} />
                        <View style={closedEye(u, ink)} />
                    </>
                )}
            </View>

            {kind === 'hard' ? (
                <View
                    style={{
                        marginTop: 8 * u,
                        width: 15 * u,
                        height: 6.5 * u,
                        borderTopLeftRadius: 8 * u,
                        borderTopRightRadius: 8 * u,
                        borderWidth: 2.2 * u,
                        borderBottomWidth: 0,
                        borderColor: ink,
                    }}
                />
            ) : kind === 'perfect' ? (
                <View
                    style={{
                        marginTop: 7 * u,
                        width: 20 * u,
                        height: 10 * u,
                        borderBottomLeftRadius: 10 * u,
                        borderBottomRightRadius: 10 * u,
                        backgroundColor: ink,
                    }}
                />
            ) : (
                <View
                    style={{
                        marginTop: 7 * u,
                        width: 14 * u,
                        height: 6 * u,
                        borderBottomLeftRadius: 7 * u,
                        borderBottomRightRadius: 7 * u,
                        borderWidth: 2.2 * u,
                        borderTopWidth: 0,
                        borderColor: ink,
                    }}
                />
            )}
        </Animated.View>
    );
}

function SquintEye({ ink, u, pointing }: { ink: string; u: number; pointing: 'left' | 'right' }) {
    const sign = pointing === 'right' ? 1 : -1;
    const line = {
        position: 'absolute' as const,
        width: 8.5 * u,
        height: 2.2 * u,
        borderRadius: 1.2 * u,
        backgroundColor: ink,
        left: 0.5 * u,
    };
    return (
        <View style={{ width: 9.5 * u, height: 9 * u }}>
            <View style={[line, { top: 1.5 * u, transform: [{ rotate: `${32 * sign}deg` }] }]} />
            <View style={[line, { top: 5.1 * u, transform: [{ rotate: `${-32 * sign}deg` }] }]} />
        </View>
    );
}

function dot(u: number, ink: string) {
    return {
        width: 6.5 * u,
        height: 6.5 * u,
        borderRadius: 3.25 * u,
        backgroundColor: ink,
    };
}

function closedEye(u: number, ink: string) {
    return {
        width: 10.5 * u,
        height: 5.2 * u,
        borderBottomLeftRadius: 6 * u,
        borderBottomRightRadius: 6 * u,
        borderWidth: 2.2 * u,
        borderTopWidth: 0,
        borderColor: ink,
    };
}

const styles = StyleSheet.create({
    face: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    eyesRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
});
