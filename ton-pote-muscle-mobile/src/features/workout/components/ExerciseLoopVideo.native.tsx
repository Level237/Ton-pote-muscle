import { useVideoPlayer, VideoView } from 'expo-video';
import React, { useEffect, useRef } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

type ExerciseLoopVideoProps = {
    source: number;
    paused?: boolean;
    style?: StyleProp<ViewStyle>;
};

const ExerciseLoopVideo = ({ source, paused = false, style }: ExerciseLoopVideoProps) => {
    const heldFrame = useRef(false);
    const player = useVideoPlayer(source, (instance) => {
        instance.loop = true;
        instance.muted = true;
        if (!paused) {
            instance.play();
        }
    });

    useEffect(() => {
        if (paused) {
            player.pause();
            return;
        }
        heldFrame.current = false;
        player.play();
    }, [paused, player]);

    useEffect(() => {
        const subscription = player.addListener('statusChange', ({ status }) => {
            if (!paused || status !== 'readyToPlay' || heldFrame.current) {
                return;
            }
            heldFrame.current = true;
            player.pause();
            player.currentTime = 0.05;
        });
        return () => subscription.remove();
    }, [paused, player]);

    return (
        <VideoView
            player={player}
            style={[styles.frame, style]}
            contentFit="contain"
            nativeControls={false}
            surfaceType="textureView"
        />
    );
};

const styles = StyleSheet.create({
    frame: {
        width: '100%',
        height: '100%',
        backgroundColor: '#000000',
        overflow: 'hidden',
    },
});

export default React.memo(ExerciseLoopVideo);
