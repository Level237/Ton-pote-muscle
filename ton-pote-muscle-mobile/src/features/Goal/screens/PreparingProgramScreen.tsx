import { images } from '@/constants/images';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, Image, ImageBackground, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

const MESSAGES = [
    'En cours de progression…',
    'Veuillez patienter, on programme vos exercices physiques…',
    'On calibre tes séances selon ton niveau…',
    'On assemble ton programme live…',
    'C’est presque prêt…',
];

const MESSAGE_MS = 1400;
const TOTAL_MS = MESSAGES.length * MESSAGE_MS;

const PreparingProgramScreen = () => {
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const [messageIndex, setMessageIndex] = useState(0);

    useEffect(() => {
        const cycle = setInterval(() => {
            setMessageIndex((current) => (current + 1) % MESSAGES.length);
        }, MESSAGE_MS);

        const done = setTimeout(() => {
            router.replace('/(home)');
        }, TOTAL_MS);

        return () => {
            clearInterval(cycle);
            clearTimeout(done);
        };
    }, [router]);

    return (
        <View style={styles.container}>
            <ImageBackground
                source={images.habillage}
                style={styles.backgroundImage}
                resizeMode="cover"
            >
                <View style={[styles.overlay, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
                    <View style={styles.loadingBlock}>
                        <ActivityIndicator size="large" color="#111111" />
                        <Animated.View
                            key={messageIndex}
                            entering={FadeIn.duration(280).easing(Easing.out(Easing.cubic))}
                            exiting={FadeOut.duration(180)}
                        >
                            <Text style={styles.loadingText}>{MESSAGES[messageIndex]}</Text>
                        </Animated.View>
                    </View>

                    <View style={styles.logoAnchor}>
                        <Image
                            source={images.logo2}
                            style={styles.logo}
                            resizeMode="contain"
                        />
                    </View>

                    <View style={styles.imageContainer}>
                        <Image
                            source={images.welcome}
                            style={styles.welcomeImage}
                            resizeMode="contain"
                        />
                    </View>
                </View>
            </ImageBackground>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#D1EA28',
    },
    backgroundImage: {
        flex: 1,
        width: '100%',
        height: '100%',
    },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.1)',
    },
    loadingBlock: {
        flex: 1,
        paddingHorizontal: 32,
        paddingTop: 88,
        alignItems: 'center',
        gap: 22,
        zIndex: 10,
    },
    loadingText: {
        fontSize: 18,
        fontWeight: '700',
        color: '#111111',
        textAlign: 'center',
        lineHeight: 26,
        paddingHorizontal: 8,
    },
    logoAnchor: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: height * 0.58,
        alignItems: 'center',
        zIndex: 12,
    },
    logo: {
        width: 72,
        height: 72,
    },
    imageContainer: {
        position: 'absolute',
        bottom: 0,
        width: width,
        height: height * 0.55,
        justifyContent: 'flex-end',
    },
    welcomeImage: {
        width: '100%',
        height: '100%',
        marginBottom: -50,
    },
});

export default PreparingProgramScreen;
