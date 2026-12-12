import { parseCharacterAvatar } from '@/features/account/avatars';
import { useAccountPreferences } from '@/features/account/preferences';
import { images } from '@/constants/images';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React from 'react';
import {
    Image,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
        return 'TP';
    }
    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

const HeaderWorkout = () => {
    const preferences = useAccountPreferences();
    const initials = getInitials(preferences.displayName);
    const character = parseCharacterAvatar(preferences.avatarUrl);

    return (
        <View style={styles.container}>
            <View style={styles.topRow}>
                <View style={styles.logoContainer}>
                    <Image source={images.logo} style={styles.logo} resizeMode="contain" />
                    <Text style={styles.appName}>Ton Pote Musclé</Text>
                </View>

                <Pressable
                    onPress={() => {
                        void Haptics.selectionAsync();
                        router.push('/(home)/settings');
                    }}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Ouvrir le compte"
                    style={({ pressed }) => [
                        styles.avatarBtn,
                        character && { backgroundColor: character.bg },
                        pressed && styles.pressed,
                    ]}
                >
                    {character ? (
                        <Text style={styles.avatarEmoji}>{character.emoji}</Text>
                    ) : (
                        <Text style={styles.avatarInitials}>{initials}</Text>
                    )}
                </Pressable>
            </View>

            <Pressable
                onPress={() => {
                    void Haptics.selectionAsync();
                    router.push('/(workout)/search');
                }}
                accessibilityRole="search"
                accessibilityLabel="Rechercher un programme, un défi ou un exercice"
                style={({ pressed }) => [styles.searchBar, pressed && styles.pressed]}
            >
                <MaterialCommunityIcons name="magnify" size={18} color="#71717A" />
                <Text style={styles.searchPlaceholder} numberOfLines={1}>
                    Rechercher un programme, un défi, un exercice
                </Text>
            </Pressable>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        width: '100%',
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 12,
        backgroundColor: '#000000',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.08)',
        gap: 12,
    },
    topRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    logoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    logo: {
        width: 26,
        height: 26,
    },
    appName: {
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '800',
        letterSpacing: -0.3,
    },
    avatarBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: '#18181B',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.12)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarInitials: {
        color: '#FAFAFA',
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 0.4,
    },
    avatarEmoji: {
        fontSize: 17,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: '#141416',
        borderRadius: 12,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
        paddingHorizontal: 14,
        height: 44,
    },
    searchPlaceholder: {
        flex: 1,
        fontSize: 14,
        color: '#71717A',
        fontWeight: '500',
    },
    pressed: {
        opacity: 0.78,
    },
});

export default HeaderWorkout;
