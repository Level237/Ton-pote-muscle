import { COLORS } from '@/constants/colors';
import { images } from '@/constants/images';
import GoogleSignInButton from '@/features/auth/components/GoogleSignInButton';
import GradientScrim from '@/features/workout/components/GradientScrim';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React from 'react';
import {
    Dimensions,
    Image,
    ImageBackground,
    Pressable,
    StatusBar,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { height: SCREEN_H } = Dimensions.get('window');
const HERO_H = Math.round(SCREEN_H * 0.54);

// Image remplaçable ici
const AUTH_COVER = require('@/assets/images/onboarding1.jpg');

export default function AuthLandingScreen() {
    const insets = useSafeAreaInsets();

    const continueWithGoogle = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.replace('/(goal)/gender');
    };

    const openRegister = () => {
        Haptics.selectionAsync();
        router.push('/(auth)/register');
    };

    const openLogin = () => {
        Haptics.selectionAsync();
        router.push('/(auth)/login');
    };

    return (
        <View style={styles.root}>
            <StatusBar barStyle="light-content" />

            <View style={[styles.heroWrap, { height: HERO_H }]}>
                <ImageBackground
                    source={AUTH_COVER}
                    style={styles.hero}
                    imageStyle={styles.heroImg}
                    resizeMode="cover"
                >
                    <GradientScrim rgb="13,13,14" heightPercent="52%" />
                </ImageBackground>
            </View>

            <View style={[styles.body, { paddingBottom: Math.max(insets.bottom, 22) }]}>
                <View style={styles.copy}>
                    <View style={styles.brandRow}>
                        <Image source={images.logo} style={styles.logo} resizeMode="contain" />
                        <Text style={styles.brand}>Ton Pote Musclé</Text>
                    </View>

                    <Text style={styles.headline}>
                        Ton espace{'\n'}d’entraînement.
                    </Text>

                    <Text style={styles.subtitle}>
                        Séances live, programmes et classement de la saison au même endroit.
                    </Text>
                </View>

                <View style={styles.actions}>
                    <Pressable
                        onPress={openRegister}
                        style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
                    >
                        <Text style={styles.primaryLabel}>Créer un compte</Text>
                    </Pressable>

                    <GoogleSignInButton onPress={continueWithGoogle} />

                    <Pressable onPress={openLogin} hitSlop={8} style={styles.loginRow}>
                        <Text style={styles.loginHint}>
                            Déjà un compte ?{' '}
                            <Text style={styles.loginLink}>Se connecter</Text>
                        </Text>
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
    heroWrap: {
        width: '100%',
        backgroundColor: '#161618',
    },
    hero: {
        width: '100%',
        height: '100%',
    },
    heroImg: {
        width: '100%',
        height: '100%',
    },
    body: {
        flex: 1,
        paddingHorizontal: 22,
        justifyContent: 'space-between',
    },
    copy: {
        gap: 10,
    },
    brandRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    logo: {
        width: 20,
        height: 20,
    },
    brand: {
        color: '#A1A1AA',
        fontSize: 13,
        fontWeight: '600',
    },
    headline: {
        color: '#FAFAFA',
        fontSize: 32,
        lineHeight: 37,
        fontWeight: '800',
        letterSpacing: -0.6,
    },
    subtitle: {
        color: '#A1A1AA',
        fontSize: 15,
        lineHeight: 22,
        maxWidth: '92%',
    },
    actions: {
        gap: 12,
        paddingTop: 12,
    },
    primaryBtn: {
        minHeight: 52,
        borderRadius: 12,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    primaryLabel: {
        color: '#111111',
        fontSize: 15,
        fontWeight: '800',
    },
    loginRow: {
        paddingVertical: 6,
        alignItems: 'center',
    },
    loginHint: {
        color: '#A1A1AA',
        fontSize: 14,
    },
    loginLink: {
        color: '#FAFAFA',
        fontWeight: '700',
    },
    pressed: {
        opacity: 0.88,
    },
});
