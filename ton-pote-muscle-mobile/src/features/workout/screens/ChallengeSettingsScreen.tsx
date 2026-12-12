import ChallengeShareModal from '@/features/workout/components/ChallengeShareModal';
import type { ChallengeSeason } from '@/features/workout/data/challenges';
import { challengeWeekCount, challengeWeekIndex } from '@/features/workout/data/challenges';
import {
    deletePrivateChallenge,
    isCreatedPrivateChallenge,
} from '@/features/workout/data/privateChallenges';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ChallengeSettingsScreenProps = {
    season: ChallengeSeason;
};

export default function ChallengeSettingsScreen({ season }: ChallengeSettingsScreenProps) {
    const insets = useSafeAreaInsets();
    const [reminders, setReminders] = useState(true);
    const [shareMode, setShareMode] = useState<'qr' | 'code' | null>(null);
    const week = challengeWeekIndex(season);
    const weeks = challengeWeekCount(season);
    const isCreator = isCreatedPrivateChallenge(season);

    const handleDeletePrivate = () => {
        Alert.alert(
            'Supprimer ce défi privé ?',
            `Le salon « ${season.title} » sera supprimé définitivement pour ton équipe.`,
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Supprimer',
                    style: 'destructive',
                    onPress: () => {
                        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                        deletePrivateChallenge(season.id);
                        router.replace('/(home)');
                    },
                },
            ],
        );
    };

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Paramètres</Text>
                <Text style={styles.headerSub}>
                    {season.title} · Sem. {week}/{weeks}
                </Text>
            </View>

            <View style={styles.group}>
                <View style={styles.row}>
                    <View style={styles.rowCopy}>
                        <Text style={styles.rowTitle}>Rappels de séance</Text>
                        <Text style={styles.rowSub}>Le matin des jours d’entraînement</Text>
                    </View>
                    <Switch
                        value={reminders}
                        onValueChange={setReminders}
                        trackColor={{ false: '#3F3F46', true: '#3F420B' }}
                        thumbColor={reminders ? '#e6f419' : '#A1A1AA'}
                    />
                </View>
                <View style={[styles.row, !isCreator && styles.rowLast]}>
                    <View style={styles.rowCopy}>
                        <Text style={styles.rowTitle}>Saison</Text>
                        <Text style={styles.rowSub}>
                            {season.startsOn.split('-').reverse().join('/')} –{' '}
                            {season.endsOn.split('-').reverse().join('/')}
                        </Text>
                    </View>
                </View>
                {isCreator ? (
                    <>
                        <Pressable
                            onPress={() => {
                                void Haptics.selectionAsync();
                                setShareMode('code');
                            }}
                            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                        >
                            <View style={styles.rowCopy}>
                                <Text style={styles.rowTitle}>Code d&apos;invitation</Text>
                                <Text style={styles.rowSub}>{season.inviteCode}</Text>
                            </View>
                            <MaterialCommunityIcons
                                name="share-variant-outline"
                                size={18}
                                color="#A1A1AA"
                            />
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                void Haptics.selectionAsync();
                                setShareMode('qr');
                            }}
                            style={({ pressed }) => [
                                styles.row,
                                styles.rowLast,
                                pressed && styles.pressed,
                            ]}
                        >
                            <View style={styles.rowCopy}>
                                <Text style={styles.rowTitle}>QR code du salon</Text>
                                <Text style={styles.rowSub}>Afficher pour faire scanner</Text>
                            </View>
                            <MaterialCommunityIcons name="qrcode" size={18} color="#A1A1AA" />
                        </Pressable>
                    </>
                ) : null}
            </View>

            {isCreator ? (
                <Pressable
                    onPress={handleDeletePrivate}
                    style={({ pressed }) => [styles.leaveRow, pressed && styles.pressed]}
                >
                    <Text style={styles.leaveText}>Supprimer ce défi privé</Text>
                    <MaterialCommunityIcons name="trash-can-outline" size={18} color="#EF4444" />
                </Pressable>
            ) : (
                <Pressable
                    onPress={() => router.push('/(workout)/challenge/leave')}
                    style={({ pressed }) => [styles.leaveRow, pressed && styles.pressed]}
                >
                    <Text style={styles.leaveText}>Abandonner ce défi</Text>
                    <MaterialCommunityIcons name="chevron-right" size={18} color="#EF4444" />
                </Pressable>
            )}
            <ChallengeShareModal
                visible={shareMode !== null}
                season={season}
                initialMode={shareMode ?? 'qr'}
                onClose={() => setShareMode(null)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#0D0D0E',
        paddingHorizontal: 16,
    },
    header: {
        paddingTop: 8,
        paddingBottom: 18,
        paddingHorizontal: 4,
    },
    headerTitle: {
        color: '#FAFAFA',
        fontSize: 22,
        fontWeight: '800',
        letterSpacing: -0.4,
    },
    headerSub: {
        marginTop: 4,
        color: '#71717A',
        fontSize: 13,
        fontWeight: '500',
        fontVariant: ['tabular-nums'],
    },
    group: {
        backgroundColor: '#141416',
        borderRadius: 14,
        paddingHorizontal: 16,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        paddingVertical: 14,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.07)',
    },
    rowLast: {
        borderBottomWidth: 0,
    },
    rowCopy: {
        flex: 1,
    },
    rowTitle: {
        color: '#F4F4F5',
        fontSize: 15,
        fontWeight: '600',
    },
    rowSub: {
        marginTop: 3,
        color: '#71717A',
        fontSize: 12,
        fontWeight: '500',
    },
    leaveRow: {
        marginTop: 22,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#141416',
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 16,
    },
    leaveText: {
        color: '#EF4444',
        fontSize: 15,
        fontWeight: '600',
    },
    pressed: {
        opacity: 0.78,
    },
});
