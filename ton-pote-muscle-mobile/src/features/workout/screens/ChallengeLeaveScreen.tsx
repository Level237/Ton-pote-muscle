import { leaveChallenge } from '@/features/workout/data/challengeEnrollment';
import { boardForChallenge, CURRENT_USER_ID } from '@/features/workout/data/challengeMembers';
import type { ChallengeSeason } from '@/features/workout/data/challenges';
import { findMemberLeague } from '@/features/workout/data/leagues';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ChallengeLeaveScreenProps = {
    season: ChallengeSeason;
};

export default function ChallengeLeaveScreen({ season }: ChallengeLeaveScreenProps) {
    const insets = useSafeAreaInsets();
    const board = boardForChallenge(season.id);
    const mine = findMemberLeague(board, CURRENT_USER_ID);
    const me = mine?.league.members.find((m) => m.isCurrentUser);

    const confirmLeave = () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        leaveChallenge(season.id);
        router.replace('/(home)');
    };

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <Pressable onPress={() => router.back()} hitSlop={10} style={styles.backBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={20} color="#F4F4F5" />
                </Pressable>
                <Text style={styles.headerTitle}>Abandonner</Text>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.body}
            >
                <Text style={styles.title}>Quitter {season.title}</Text>
                <Text style={styles.subtitle}>
                    Tu quittes la saison en cours et le classement de ta division. Tes séances déjà réalisées
                    restent enregistrées dans ton historique personnel.
                </Text>

                {mine ? (
                    <View style={styles.specList}>
                        <View style={styles.specRow}>
                            <Text style={styles.specKey}>Division actuelle</Text>
                            <Text style={styles.specVal}>{mine.league.label}</Text>
                        </View>
                        <View style={styles.specRow}>
                            <Text style={styles.specKey}>Position</Text>
                            <Text style={styles.specVal}>
                                {mine.rank}
                                {mine.rank === 1 ? 'er' : 'e'} / {mine.league.members.length}
                            </Text>
                        </View>
                        <View style={[styles.specRow, styles.specRowLast]}>
                            <Text style={styles.specKey}>Points saison</Text>
                            <Text style={styles.specVal}>{me?.seasonPoints ?? 0} pts</Text>
                        </View>
                    </View>
                ) : null}

                <Text style={styles.note}>
                    En cas de retour pendant la saison, ton entrée sera placée au lundi suivant, en division
                    la plus basse.
                </Text>

                <View style={styles.actions}>
                    <Pressable
                        onPress={() => router.push('/(workout)/challenge')}
                        style={({ pressed }) => [styles.stayBtn, pressed && styles.pressed]}
                    >
                        <Text style={styles.stayLabel}>Garder ma place</Text>
                    </Pressable>

                    <Pressable
                        onPress={confirmLeave}
                        style={({ pressed }) => [styles.leaveBtn, pressed && styles.pressed]}
                    >
                        <Text style={styles.leaveLabel}>Abandonner le défi</Text>
                    </Pressable>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#0D0D0E',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 14,
        gap: 12,
    },
    backBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#18181B',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        color: '#FAFAFA',
        fontSize: 20,
        fontWeight: '800',
        letterSpacing: -0.4,
    },
    body: {
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 32,
    },
    title: {
        color: '#FAFAFA',
        fontSize: 24,
        fontWeight: '800',
        letterSpacing: -0.5,
    },
    subtitle: {
        marginTop: 10,
        color: '#A1A1AA',
        fontSize: 15,
        lineHeight: 22,
    },
    specList: {
        marginTop: 24,
        backgroundColor: '#141416',
        borderRadius: 14,
        paddingHorizontal: 16,
    },
    specRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 14,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.07)',
    },
    specRowLast: {
        borderBottomWidth: 0,
    },
    specKey: {
        color: '#71717A',
        fontSize: 14,
        fontWeight: '500',
    },
    specVal: {
        color: '#F4F4F5',
        fontSize: 14,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
    },
    note: {
        marginTop: 18,
        color: '#71717A',
        fontSize: 13,
        lineHeight: 19,
    },
    actions: {
        marginTop: 32,
        gap: 10,
    },
    stayBtn: {
        minHeight: 50,
        borderRadius: 12,
        backgroundColor: '#1C1C1F',
        alignItems: 'center',
        justifyContent: 'center',
    },
    stayLabel: {
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '700',
    },
    leaveBtn: {
        minHeight: 50,
        borderRadius: 12,
        backgroundColor: '#DC2626',
        alignItems: 'center',
        justifyContent: 'center',
    },
    leaveLabel: {
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '700',
    },
    pressed: {
        opacity: 0.85,
    },
});
