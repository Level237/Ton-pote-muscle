import { COLORS } from '@/constants/colors';
import {
    CHARACTER_AVATARS,
    encodeCharacterAvatar,
    parseCharacterAvatar,
} from '@/features/account/avatars';
import {
    updateAccountPreferences,
    useAccountPreferences,
    type WeightUnit,
} from '@/features/account/preferences';
import { fetchMe, updateMe } from '@/features/auth/authApi';
import { clearSession, readSession, type LocalSession } from '@/features/auth/session';
import {
    scheduleTestWorkoutNotification,
    syncWorkoutReminders,
} from '@/features/notifications/localNotifications';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function deriveNameFromEmail(email: string | null | undefined): string {
    if (!email) {
        return 'Athlète';
    }
    const local = email.split('@')[0]?.replace(/[._-]+/g, ' ').trim();
    if (!local) {
        return 'Athlète';
    }
    const firstWord = local.split(/\s+/)[0]?.replace(/\d+$/g, '') || local;
    const clean = firstWord.length >= 2 ? firstWord : local;
    return clean.charAt(0).toUpperCase() + clean.slice(1);
}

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

function formatRemainingSession(expiresAt: number): string {
    const diffMs = Math.max(0, expiresAt - Date.now());
    const hours = Math.max(1, Math.ceil(diffMs / (60 * 60 * 1000)));
    return `${hours} h restantes`;
}

export default function AccountScreen() {
    const insets = useSafeAreaInsets();
    const preferences = useAccountPreferences();

    const [session, setSession] = useState<LocalSession | null>(null);
    const [editVisible, setEditVisible] = useState(false);
    const [draftName, setDraftName] = useState('');
    const [draftAvatarUrl, setDraftAvatarUrl] = useState('');

    useEffect(() => {
        let active = true;
        void readSession().then((current) => {
            if (active) {
                setSession(current);
                if (current) {
                    void fetchMe().catch(() => undefined);
                }
            }
        });
        return () => {
            active = false;
        };
    }, []);

    const displayName = useMemo(() => {
        const custom = preferences.displayName.trim();
        return custom.length > 0 ? custom : deriveNameFromEmail(session?.email);
    }, [preferences.displayName, session?.email]);

    const initials = useMemo(() => getInitials(displayName), [displayName]);
    const characterAvatar = useMemo(
        () => parseCharacterAvatar(preferences.avatarUrl),
        [preferences.avatarUrl],
    );
    const appVersion = Constants.expoConfig?.version ?? '1.0.0';
    const providerLabel = session?.provider === 'google' ? 'Google' : 'Email';

    const triggerSelectionHaptic = () => {
        if (preferences.haptics) {
            void Haptics.selectionAsync();
        }
    };

    const openEditModal = () => {
        triggerSelectionHaptic();
        setDraftName(displayName);
        setDraftAvatarUrl(preferences.avatarUrl);
        setEditVisible(true);
    };

    const saveDisplayName = () => {
        const trimmed = draftName.trim();
        if (preferences.haptics) {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        updateAccountPreferences({
            displayName: trimmed,
            avatarUrl: draftAvatarUrl,
        });
        setEditVisible(false);
        void updateMe({
            display_name: trimmed || null,
            avatar_url: draftAvatarUrl || null,
        }).catch(() => undefined);
    };

    const togglePreference = (
        key: 'soundEffects' | 'voiceCoach' | 'haptics' | 'reminders',
        value: boolean
    ) => {
        if (key === 'haptics' ? value : preferences.haptics) {
            void Haptics.selectionAsync();
        }
        updateAccountPreferences({ [key]: value });

        if (key === 'reminders') {
            void updateMe({ reminders_enabled: value }).catch(() => undefined);
            void syncWorkoutReminders(value).then((granted) => {
                if (value && !granted) {
                    updateAccountPreferences({ reminders: false });
                    void updateMe({ reminders_enabled: false }).catch(() => undefined);
                    if (Platform.OS !== 'web') {
                        Alert.alert(
                            'Notifications désactivées',
                            'Autorise les notifications dans les réglages de ton téléphone pour recevoir les rappels de séance.',
                        );
                    }
                }
            });
        }
    };

    const handleTestNotification = () => {
        triggerSelectionHaptic();
        void scheduleTestWorkoutNotification()
            .then((ok) => {
                if (Platform.OS === 'web') {
                    return;
                }
                if (!ok) {
                    Alert.alert(
                        'Notifications indisponibles',
                        'Autorise les notifications sur ton appareil pour tester le rappel.',
                    );
                }
            })
            .catch((err: unknown) => {
                if (Platform.OS !== 'web') {
                    const message = err instanceof Error ? err.message : 'Erreur inconnue';
                    Alert.alert('Échec du test', message);
                }
            });
    };

    const selectWeightUnit = (unit: WeightUnit) => {
        if (preferences.weightUnit === unit) {
            return;
        }
        triggerSelectionHaptic();
        updateAccountPreferences({ weightUnit: unit });
        void updateMe({ weight_unit: unit }).catch(() => undefined);
    };

    const openGoalFlow = () => {
        triggerSelectionHaptic();
        router.push('/(goal)/gender');
    };

    const performLogout = async () => {
        if (preferences.haptics) {
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        }
        await clearSession();
        router.replace('/(auth)');
    };

    const handleLogoutPress = () => {
        triggerSelectionHaptic();
        if (Platform.OS === 'web') {
            const confirmed =
                typeof globalThis.confirm === 'function'
                    ? globalThis.confirm('Se déconnecter de ton compte ?')
                    : true;
            if (confirmed) {
                void performLogout();
            }
            return;
        }

        Alert.alert(
            'Se déconnecter',
            'Tu pourras te reconnecter à tout moment avec ton compte.',
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Se déconnecter',
                    style: 'destructive',
                    onPress: () => {
                        void performLogout();
                    },
                },
            ]
        );
    };

    return (
        <View style={styles.root}>
            <StatusBar style="light" />

            <View style={[styles.fixedHeader, { paddingTop: insets.top + 8 }]}>
                <Text style={styles.headerTitle}>Compte</Text>
                <Pressable
                    onPress={openEditModal}
                    hitSlop={10}
                    style={({ pressed }) => [pressed && styles.pressed]}
                >
                    <Text style={styles.editAction}>Modifier</Text>
                </Pressable>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                    styles.scrollContent,
                    { paddingBottom: Math.max(insets.bottom, 20) + 112 },
                ]}
            >
                <Pressable
                    onPress={openEditModal}
                    style={({ pressed }) => [styles.profileRow, pressed && styles.pressed]}
                >
                    <View
                        style={[
                            styles.avatar,
                            characterAvatar && { backgroundColor: characterAvatar.bg },
                        ]}
                    >
                        {characterAvatar ? (
                            <Text style={styles.avatarEmoji}>{characterAvatar.emoji}</Text>
                        ) : (
                            <Text style={styles.avatarText}>{initials}</Text>
                        )}
                    </View>
                    <View style={styles.profileCopy}>
                        <Text style={styles.profileName} numberOfLines={1}>
                            {displayName}
                        </Text>
                        <Text style={styles.profileSub} numberOfLines={1}>
                            {session?.email ?? `Compte ${providerLabel.toLowerCase()}`}
                        </Text>
                    </View>
                </Pressable>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Entraînement</Text>
                    <View style={styles.list}>
                        <View style={styles.row}>
                            <View style={styles.rowCopy}>
                                <Text style={styles.rowTitle}>Sons du player</Text>
                                <Text style={styles.rowSub}>Sifflet de départ et fin de décompte</Text>
                            </View>
                            <Switch
                                value={preferences.soundEffects}
                                onValueChange={(value) => togglePreference('soundEffects', value)}
                                trackColor={{ false: '#27272A', true: '#3F420B' }}
                                thumbColor={preferences.soundEffects ? COLORS.primary : '#A1A1AA'}
                            />
                        </View>

                        <View style={styles.rowDivider} />

                        <View style={styles.row}>
                            <View style={styles.rowCopy}>
                                <Text style={styles.rowTitle}>Coach vocal</Text>
                                <Text style={styles.rowSub}>Annonces des exercices et consignes</Text>
                            </View>
                            <Switch
                                value={preferences.voiceCoach}
                                onValueChange={(value) => togglePreference('voiceCoach', value)}
                                trackColor={{ false: '#27272A', true: '#3F420B' }}
                                thumbColor={preferences.voiceCoach ? COLORS.primary : '#A1A1AA'}
                            />
                        </View>

                        <View style={styles.rowDivider} />

                        <View style={styles.row}>
                            <View style={styles.rowCopy}>
                                <Text style={styles.rowTitle}>Retours haptiques</Text>
                                <Text style={styles.rowSub}>Vibrations aux transitions et actions</Text>
                            </View>
                            <Switch
                                value={preferences.haptics}
                                onValueChange={(value) => togglePreference('haptics', value)}
                                trackColor={{ false: '#27272A', true: '#3F420B' }}
                                thumbColor={preferences.haptics ? COLORS.primary : '#A1A1AA'}
                            />
                        </View>

                        <View style={styles.rowDivider} />

                        <View style={styles.row}>
                            <View style={styles.rowCopy}>
                                <Text style={styles.rowTitle}>Rappels de séance</Text>
                                <Text style={styles.rowSub}>Chaque matin à 08h30</Text>
                            </View>
                            <Switch
                                value={preferences.reminders}
                                onValueChange={(value) => togglePreference('reminders', value)}
                                trackColor={{ false: '#27272A', true: '#3F420B' }}
                                thumbColor={preferences.reminders ? COLORS.primary : '#A1A1AA'}
                            />
                        </View>

                        {preferences.reminders && Platform.OS !== 'web' ? (
                            <>
                                <View style={styles.rowDivider} />
                                <Pressable
                                    onPress={handleTestNotification}
                                    style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                                >
                                    <View style={styles.rowCopy}>
                                        <Text style={styles.rowTitle}>Tester le rappel</Text>
                                        <Text style={styles.rowSub}>Envoie une notification dans 2 secondes</Text>
                                    </View>
                                    <MaterialCommunityIcons name="bell-ring-outline" size={18} color="#A1A1AA" />
                                </Pressable>
                            </>
                        ) : null}

                        <View style={styles.rowDivider} />

                        <View style={styles.row}>
                            <View style={styles.rowCopy}>
                                <Text style={styles.rowTitle}>Unité de charge</Text>
                                <Text style={styles.rowSub}>Affichage des poids</Text>
                            </View>
                            <View style={styles.segmented}>
                                {(['kg', 'lb'] as const).map((unit) => {
                                    const active = preferences.weightUnit === unit;
                                    return (
                                        <Pressable
                                            key={unit}
                                            onPress={() => selectWeightUnit(unit)}
                                            style={[
                                                styles.segmentItem,
                                                active && styles.segmentItemActive,
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.segmentLabel,
                                                    active && styles.segmentLabelActive,
                                                ]}
                                            >
                                                {unit}
                                            </Text>
                                        </Pressable>
                                    );
                                })}
                            </View>
                        </View>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Profil et session</Text>
                    <View style={styles.list}>
                        <Pressable
                            onPress={openGoalFlow}
                            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                        >
                            <View style={styles.rowCopy}>
                                <Text style={styles.rowTitle}>Objectif sportif</Text>
                                <Text style={styles.rowSub}>Ajuster ton profil d’entraînement</Text>
                            </View>
                            <MaterialCommunityIcons name="chevron-right" size={20} color="#71717A" />
                        </Pressable>

                        <View style={styles.rowDivider} />

                        <View style={styles.row}>
                            <Text style={styles.rowTitle}>Session</Text>
                            <Text style={styles.rowValue}>
                                {session ? formatRemainingSession(session.expiresAt) : 'Active'}
                            </Text>
                        </View>

                        <View style={styles.rowDivider} />

                        <View style={styles.row}>
                            <Text style={styles.rowTitle}>Version</Text>
                            <Text style={styles.rowValue}>{appVersion}</Text>
                        </View>
                    </View>
                </View>

                <Pressable
                    onPress={handleLogoutPress}
                    style={({ pressed }) => [styles.logoutButton, pressed && styles.pressed]}
                >
                    <Text style={styles.logoutText}>Se déconnecter</Text>
                </Pressable>
            </ScrollView>

            <Modal
                visible={editVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setEditVisible(false)}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.modalBackdrop}
                >
                    <Pressable
                        style={styles.modalDismissArea}
                        onPress={() => setEditVisible(false)}
                    />
                    <View
                        style={[
                            styles.sheet,
                            { paddingBottom: Math.max(insets.bottom, 20) },
                        ]}
                    >
                        <View style={styles.sheetHandle} />
                        <Text style={styles.sheetTitle}>Modifier le profil</Text>
                        <Text style={styles.sheetSub}>
                            Nom affiché sur ton espace d’entraînement.
                        </Text>

                        <Text style={styles.inputLabel}>Personnage</Text>
                        <View style={styles.avatarGrid}>
                            {CHARACTER_AVATARS.map((item) => {
                                const encoded = encodeCharacterAvatar(item);
                                const selected = draftAvatarUrl === encoded;
                                return (
                                    <Pressable
                                        key={item.label}
                                        onPress={() => {
                                            triggerSelectionHaptic();
                                            setDraftAvatarUrl(encoded);
                                        }}
                                        style={[
                                            styles.avatarChoice,
                                            { backgroundColor: item.bg },
                                            selected && styles.avatarChoiceSelected,
                                        ]}
                                    >
                                        <Text style={styles.avatarChoiceEmoji}>{item.emoji}</Text>
                                    </Pressable>
                                );
                            })}
                        </View>

                        <Text style={styles.inputLabel}>Prénom ou pseudo</Text>
                        <TextInput
                            value={draftName}
                            onChangeText={setDraftName}
                            placeholder="Ton prénom"
                            placeholderTextColor="#52525B"
                            autoFocus
                            maxLength={32}
                            returnKeyType="done"
                            onSubmitEditing={saveDisplayName}
                            style={styles.input}
                        />

                        <View style={styles.sheetActions}>
                            <Pressable
                                onPress={() => setEditVisible(false)}
                                style={({ pressed }) => [
                                    styles.secondaryBtn,
                                    pressed && styles.pressed,
                                ]}
                            >
                                <Text style={styles.secondaryBtnLabel}>Annuler</Text>
                            </Pressable>
                            <Pressable
                                onPress={saveDisplayName}
                                style={({ pressed }) => [
                                    styles.primaryBtn,
                                    pressed && styles.pressed,
                                ]}
                            >
                                <Text style={styles.primaryBtnLabel}>Enregistrer</Text>
                            </Pressable>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#0D0D0E',
    },
    fixedHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 14,
        backgroundColor: '#0D0D0E',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.08)',
    },
    headerTitle: {
        color: '#FAFAFA',
        fontSize: 20,
        fontWeight: '700',
        letterSpacing: -0.3,
    },
    editAction: {
        color: '#A1A1AA',
        fontSize: 15,
        fontWeight: '600',
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingTop: 20,
        gap: 28,
    },
    profileRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    avatar: {
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: '#18181B',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: {
        color: '#FAFAFA',
        fontSize: 18,
        fontWeight: '700',
        letterSpacing: 0.4,
    },
    avatarEmoji: {
        fontSize: 26,
    },
    avatarGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        marginBottom: 16,
    },
    avatarChoice: {
        width: 46,
        height: 46,
        borderRadius: 23,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: 'transparent',
    },
    avatarChoiceSelected: {
        borderColor: COLORS.primary,
    },
    avatarChoiceEmoji: {
        fontSize: 22,
    },
    profileCopy: {
        flex: 1,
        gap: 2,
    },
    profileName: {
        color: '#FAFAFA',
        fontSize: 19,
        fontWeight: '700',
        letterSpacing: -0.3,
    },
    profileSub: {
        color: '#8E8E93',
        fontSize: 14,
    },
    section: {
        gap: 8,
    },
    sectionTitle: {
        color: '#8E8E93',
        fontSize: 13,
        fontWeight: '600',
    },
    list: {
        borderTopWidth: StyleSheet.hairlineWidth,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 14,
        gap: 12,
    },
    rowDivider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(255,255,255,0.08)',
    },
    rowCopy: {
        flex: 1,
        gap: 2,
    },
    rowTitle: {
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '600',
    },
    rowSub: {
        color: '#8E8E93',
        fontSize: 13,
    },
    rowValue: {
        color: '#8E8E93',
        fontSize: 14,
        fontWeight: '500',
        fontVariant: ['tabular-nums'],
    },
    segmented: {
        flexDirection: 'row',
        backgroundColor: '#161618',
        borderRadius: 10,
        padding: 3,
        gap: 3,
    },
    segmentItem: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 7,
    },
    segmentItemActive: {
        backgroundColor: '#27272A',
    },
    segmentLabel: {
        color: '#8E8E93',
        fontSize: 13,
        fontWeight: '600',
    },
    segmentLabelActive: {
        color: '#FAFAFA',
    },
    logoutButton: {
        paddingVertical: 15,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
        alignItems: 'center',
    },
    logoutText: {
        color: '#EF4444',
        fontSize: 15,
        fontWeight: '600',
    },
    modalBackdrop: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0,0,0,0.68)',
    },
    modalDismissArea: {
        flex: 1,
    },
    sheet: {
        backgroundColor: '#141416',
        borderTopLeftRadius: 22,
        borderTopRightRadius: 22,
        paddingHorizontal: 20,
        paddingTop: 10,
    },
    sheetHandle: {
        width: 38,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#3F3F46',
        alignSelf: 'center',
        marginBottom: 18,
    },
    sheetTitle: {
        color: '#FAFAFA',
        fontSize: 19,
        fontWeight: '700',
        letterSpacing: -0.3,
    },
    sheetSub: {
        marginTop: 4,
        marginBottom: 18,
        color: '#8E8E93',
        fontSize: 13,
    },
    inputLabel: {
        color: '#A1A1AA',
        fontSize: 13,
        fontWeight: '600',
        marginBottom: 8,
    },
    input: {
        backgroundColor: '#1C1C20',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 13,
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '600',
    },
    sheetActions: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 20,
    },
    secondaryBtn: {
        flex: 1,
        minHeight: 48,
        borderRadius: 24,
        backgroundColor: '#27272A',
        alignItems: 'center',
        justifyContent: 'center',
    },
    secondaryBtnLabel: {
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '600',
    },
    primaryBtn: {
        flex: 1,
        minHeight: 48,
        borderRadius: 24,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    primaryBtnLabel: {
        color: '#111111',
        fontSize: 15,
        fontWeight: '800',
    },
    pressed: {
        opacity: 0.72,
    },
});
