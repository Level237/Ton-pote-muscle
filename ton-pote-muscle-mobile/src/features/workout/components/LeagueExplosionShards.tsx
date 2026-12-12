import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
    interpolate,
    type SharedValue,
    useAnimatedStyle,
} from 'react-native-reanimated';

const SHARDS = [
    { angle: -165, dist: 128, w: 12, h: 16, rot: -210, gravity: 38 },
    { angle: -135, dist: 146, w: 15, h: 11, rot: 190, gravity: 32 },
    { angle: -102, dist: 134, w: 10, h: 14, rot: -160, gravity: 44 },
    { angle: -68, dist: 150, w: 14, h: 10, rot: 220, gravity: 36 },
    { angle: -34, dist: 138, w: 11, h: 15, rot: -180, gravity: 42 },
    { angle: -8, dist: 144, w: 16, h: 10, rot: 170, gravity: 48 },
    { angle: 24, dist: 132, w: 10, h: 13, rot: -200, gravity: 52 },
    { angle: 58, dist: 142, w: 13, h: 11, rot: 240, gravity: 56 },
    { angle: 92, dist: 122, w: 12, h: 15, rot: -175, gravity: 60 },
    { angle: 126, dist: 136, w: 14, h: 10, rot: 185, gravity: 54 },
    { angle: 158, dist: 140, w: 10, h: 14, rot: -225, gravity: 46 },
    { angle: 185, dist: 126, w: 15, h: 10, rot: 160, gravity: 40 },
    { angle: -48, dist: 96, w: 7, h: 7, rot: 310, gravity: 30 },
    { angle: 142, dist: 98, w: 7, h: 7, rot: -290, gravity: 42 },
] as const;

type LeagueExplosionShardsProps = {
    progress: SharedValue<number>;
    primaryColor: string;
    secondaryColor?: string;
};

export default function LeagueExplosionShards({
    progress,
    primaryColor,
    secondaryColor = '#F87171',
}: LeagueExplosionShardsProps) {
    return (
        <>
            {SHARDS.map((shard, index) => (
                <ShardPiece
                    key={index}
                    shard={shard}
                    color={index % 3 === 0 ? secondaryColor : primaryColor}
                    progress={progress}
                />
            ))}
        </>
    );
}

function ShardPiece({
    shard,
    color,
    progress,
}: {
    shard: (typeof SHARDS)[number];
    color: string;
    progress: SharedValue<number>;
}) {
    const rad = (shard.angle * Math.PI) / 180;
    const dx = Math.cos(rad) * shard.dist;
    const dy = Math.sin(rad) * shard.dist;

    const style = useAnimatedStyle(() => {
        const p = progress.value;
        return {
            opacity: interpolate(p, [0, 0.08, 0.65, 1], [0, 1, 0.85, 0]),
            transform: [
                { translateX: dx * p },
                { translateY: dy * p + shard.gravity * p * p },
                { rotate: `${shard.rot * p}deg` },
                { scale: interpolate(p, [0, 0.15, 0.7, 1], [0.4, 1.15, 0.85, 0.25]) },
            ],
        };
    });

    return (
        <Animated.View
            pointerEvents="none"
            style={[
                styles.shard,
                {
                    width: shard.w,
                    height: shard.h,
                    backgroundColor: color,
                },
                style,
            ]}
        />
    );
}

const styles = StyleSheet.create({
    shard: {
        position: 'absolute',
        borderRadius: 3,
    },
});
