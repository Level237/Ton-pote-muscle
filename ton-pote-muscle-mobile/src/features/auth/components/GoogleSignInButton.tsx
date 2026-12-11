import React from 'react';
import { Image, Pressable, StyleSheet, Text } from 'react-native';

const GOOGLE_G = require('@/assets/images/google-g.png');

type GoogleSignInButtonProps = {
    label?: string;
    onPress: () => void;
};

/**
 * Bouton Google officiel en mode sombre (fond #131314, bordure #8E918F, texte #E3E3E3).
 */
export default function GoogleSignInButton({
    label = 'Continuer avec Google',
    onPress,
}: GoogleSignInButtonProps) {
    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
            <Image source={GOOGLE_G} style={styles.logo} resizeMode="contain" />
            <Text style={styles.label}>{label}</Text>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    button: {
        minHeight: 52,
        borderRadius: 12,
        backgroundColor: '#161618',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.12)',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 16,
        gap: 12,
    },
    pressed: {
        backgroundColor: '#1E1F23',
    },
    logo: {
        width: 20,
        height: 20,
    },
    label: {
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '600',
        letterSpacing: 0.1,
    },
});
