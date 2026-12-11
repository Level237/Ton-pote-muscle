import React, { useEffect, useRef } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

type ExerciseLoopVideoProps = {
    source: number;
    paused?: boolean;
    style?: StyleProp<ViewStyle>;
};

const ExerciseLoopVideo = ({ source, paused = false, style }: ExerciseLoopVideoProps) => {
    const uri = Image.resolveAssetSource(source)?.uri;
    const videoRef = useRef<HTMLVideoElement | null>(null);

    useEffect(() => {
        const el = videoRef.current;
        if (!el) {
            return;
        }
        if (paused) {
            el.pause();
        } else {
            el.play().catch(() => {});
        }
    }, [paused]);

    return (
        <View style={[styles.frame, style]}>
            {uri ? (
                <video
                    ref={videoRef}
                    src={uri}
                    autoPlay={!paused}
                    loop
                    muted
                    playsInline
                    preload="auto"
                    onLoadedData={() => {
                        const el = videoRef.current;
                        if (!el || !paused) {
                            return;
                        }
                        el.pause();
                        if (el.currentTime < 0.04) {
                            el.currentTime = 0.05;
                        }
                    }}
                    style={webVideoStyle}
                />
            ) : null}
        </View>
    );
};

const webVideoStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    backgroundColor: '#000',
};

const styles = StyleSheet.create({
    frame: {
        width: '100%',
        height: '100%',
        backgroundColor: '#000000',
        overflow: 'hidden',
    },
});

export default ExerciseLoopVideo;
