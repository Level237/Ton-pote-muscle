import { COLORS } from '@/constants/colors';
import QrCodeMatrix from '@/features/workout/components/QrCodeMatrix';
import {
    buildPrivateInviteShareMessage,
    buildPrivateInviteUrl,
} from '@/features/workout/data/inviteLinks';
import {
    createPrivateChallengeAsync,
    formatIsoDate,
    nextMondayDate,
    type PrivateChallenge,
} from '@/features/workout/data/privateChallenges';
import { joinProgram, useIsProgramJoined } from '@/features/workout/data/programEnrollment';
import {
    programSessionMinutes,
    programs,
    programsById,
    programWorkoutCount,
} from '@/features/workout/data/programs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type StartOption = 'today' | 'monday';

function addDays(date: Date, days: number): Date {
    const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    copy.setDate(copy.getDate() + days);
    return copy;
}

function formatFrenchDate(date: Date): string {
    return date.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
    });
}

const CreatePrivateChallengeScreen = () => {
    const insets = useSafeAreaInsets();
    const params = useLocalSearchParams<{ programId?: string }>();
    const program = (params.programId ? programsById[params.programId] : undefined) ?? programs[0];
    const joined = useIsProgramJoined(program.id);

    const sessions = programWorkoutCount(program);
    const minutes = programSessionMinutes(program);
    const weeks = Math.max(1, Math.round(program.days / 7));

    const [salonTitle, setSalonTitle] = useState(`${program.title} · Amis`);
    const [startOption, setStartOption] = useState<StartOption>('monday');
    const [creating, setCreating] = useState(false);
    const [created, setCreated] = useState<PrivateChallenge | null>(null);

    const startDate = useMemo(
        () => (startOption === 'today' ? new Date() : nextMondayDate()),
        [startOption],
    );
    const endDate = useMemo(() => addDays(startDate, program.days - 1), [startDate, program.days]);

    const inviteUrl = useMemo(
        () => (created ? buildPrivateInviteUrl(created.inviteCode) : ''),
        [created],
    );

    const handleCreate = async () => {
        if (creating) {
            return;
        }
        setCreating(true);
        try {
            if (!joined) {
                joinProgram(program.id);
            }
            const challenge = await createPrivateChallengeAsync({
                programId: program.id,
                startsOn: formatIsoDate(startDate),
                title: salonTitle,
            });
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            setCreated(challenge);
        } finally {
            setCreating(false);
        }
    };

    const handleShare = () => {
        if (!created) {
            return;
        }
        void Haptics.selectionAsync();
        void Share.share({
            message: buildPrivateInviteShareMessage({
                title: created.title,
                inviteCode: created.inviteCode,
                days: program.days,
            }),
        }).catch(() => undefined);
    };

    const handleOpenSalon = () => {
        if (!created) {
            return;
        }
        void Haptics.selectionAsync();
        router.replace('/(workout)/challenge');
    };

    return (
        <View style={styles.root}>
            <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
                <Pressable
                    onPress={() => router.back()}
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel="Retour"
                    style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
                >
                    <MaterialCommunityIcons name="arrow-left" size={22} color="#FAFAFA" />
                </Pressable>
                <Text style={styles.headerTitle}>
                    {created ? 'Invitation privée' : 'Créer un défi privé'}
                </Text>
                <View style={styles.headerSpacer} />
            </View>

            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={[
                        styles.scroll,
                        { paddingBottom: insets.bottom + 110 },
                    ]}
                >
                    {created ? (
                        <View style={styles.passContainer}>
                            <View style={styles.passIdentity}>
                                {program.image ? (
                                    <Image
                                        source={program.image}
                                        style={styles.passAvatar}
                                        contentFit="cover"
                                    />
                                ) : null}
                                <Text style={styles.passTitle} numberOfLines={2}>
                                    {created.title}
                                </Text>
                                <Text style={styles.passMeta}>
                                    Du {formatFrenchDate(startDate)} au {formatFrenchDate(endDate)} ·{' '}
                                    {program.days} jours
                                </Text>
                            </View>

                            <View style={styles.qrPaper}>
                                <QrCodeMatrix value={inviteUrl} size={196} frameless />
                                <Text style={styles.qrPaperCode} selectable>
                                    {created.inviteCode}
                                </Text>
                            </View>

                            <Text style={styles.passCaption}>
                                Scanne ce QR code avec la caméra pour rejoindre le salon.
                            </Text>

                            <Pressable
                                onPress={handleShare}
                                style={({ pressed }) => [
                                    styles.shareSecondaryBtn,
                                    pressed && styles.pressed,
                                ]}
                            >
                                <MaterialCommunityIcons
                                    name="share-variant-outline"
                                    size={17}
                                    color="#FAFAFA"
                                />
                                <Text style={styles.shareSecondaryLabel}>
                                    Partager le code et le lien
                                </Text>
                            </Pressable>
                        </View>
                    ) : (
                        <>
                            <View style={styles.programCard}>
                                {program.image ? (
                                    <Image
                                        source={program.image}
                                        style={styles.programThumb}
                                        contentFit="cover"
                                    />
                                ) : null}
                                <View style={styles.programInfo}>
                                    <Text style={styles.programTitle} numberOfLines={1}>
                                        {program.title}
                                    </Text>
                                    <Text style={styles.programMeta}>
                                        {sessions} séances · ~{minutes} min
                                    </Text>
                                </View>
                                <View style={styles.durationTag}>
                                    <Text style={styles.durationTagText}>{program.days} j</Text>
                                </View>
                            </View>

                            <View style={styles.section}>
                                <View style={styles.sectionHeaderRow}>
                                    <Text style={styles.sectionLabel}>NOM DU SALON</Text>
                                    <Text style={styles.charCount}>{salonTitle.length}/48</Text>
                                </View>
                                <TextInput
                                    value={salonTitle}
                                    onChangeText={setSalonTitle}
                                    placeholder={`${program.title} · Amis`}
                                    placeholderTextColor="#52525B"
                                    style={styles.input}
                                    maxLength={48}
                                    returnKeyType="done"
                                />
                            </View>

                            <View style={styles.section}>
                                <Text style={styles.sectionLabel}>CALENDRIER</Text>
                                <View style={styles.segmented}>
                                    {(
                                        [
                                            { id: 'today', label: "Aujourd'hui" },
                                            { id: 'monday', label: 'Lundi prochain' },
                                        ] as const
                                    ).map((opt) => {
                                        const active = startOption === opt.id;
                                        return (
                                            <Pressable
                                                key={opt.id}
                                                onPress={() => {
                                                    void Haptics.selectionAsync();
                                                    setStartOption(opt.id);
                                                }}
                                                style={[
                                                    styles.segment,
                                                    active && styles.segmentActive,
                                                ]}
                                            >
                                                <Text
                                                    style={[
                                                        styles.segmentText,
                                                        active && styles.segmentTextActive,
                                                    ]}
                                                >
                                                    {opt.label}
                                                </Text>
                                            </Pressable>
                                        );
                                    })}
                                </View>

                                <View style={styles.dateRangeCard}>
                                    <View style={styles.dateCol}>
                                        <Text style={styles.dateKey}>Début</Text>
                                        <Text style={styles.dateVal}>
                                            {formatFrenchDate(startDate)}
                                        </Text>
                                    </View>
                                    <MaterialCommunityIcons
                                        name="arrow-right"
                                        size={16}
                                        color="#52525B"
                                    />
                                    <View style={[styles.dateCol, styles.dateColEnd]}>
                                        <Text style={styles.dateKey}>Fin</Text>
                                        <Text style={styles.dateVal}>
                                            {formatFrenchDate(endDate)}
                                        </Text>
                                    </View>
                                </View>
                            </View>

                            <View style={styles.section}>
                                <Text style={styles.sectionLabel}>RÉCAPITULATIF</Text>
                                <View style={styles.specCard}>
                                    <View style={styles.specRow}>
                                        <Text style={styles.specKey}>Durée</Text>
                                        <Text style={styles.specVal}>
                                            {program.days} jours ({weeks} sem.)
                                        </Text>
                                    </View>
                                    <View style={styles.specDivider} />
                                    <View style={styles.specRow}>
                                        <Text style={styles.specKey}>Séances prévues</Text>
                                        <Text style={styles.specVal}>{sessions}</Text>
                                    </View>
                                    <View style={styles.specDivider} />
                                    <View style={styles.specRow}>
                                        <Text style={styles.specKey}>Accès</Text>
                                        <Text style={styles.specVal}>QR code & code privé</Text>
                                    </View>
                                </View>
                            </View>
                        </>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>

            <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
                <Pressable
                    onPress={created ? handleOpenSalon : handleCreate}
                    disabled={creating}
                    style={({ pressed }) => [
                        styles.cta,
                        pressed && styles.ctaPressed,
                        creating && styles.ctaDisabled,
                    ]}
                >
                    {creating ? (
                        <ActivityIndicator color="#111111" />
                    ) : (
                        <Text style={styles.ctaLabel}>
                            {created ? 'Ouvrir le salon' : 'Créer le salon privé'}
                        </Text>
                    )}
                </Pressable>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#0D0D0E',
    },
    flex: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 14,
        backgroundColor: '#0D0D0E',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.06)',
    },
    backBtn: {
        width: 36,
        height: 36,
        alignItems: 'flex-start',
        justifyContent: 'center',
    },
    headerTitle: {
        color: '#FAFAFA',
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    headerSpacer: {
        width: 36,
    },
    scroll: {
        paddingHorizontal: 20,
        paddingTop: 18,
        gap: 24,
    },
    programCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: '#141416',
        borderRadius: 16,
        padding: 12,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    programThumb: {
        width: 52,
        height: 52,
        borderRadius: 11,
        backgroundColor: '#1C1C20',
    },
    programInfo: {
        flex: 1,
        gap: 3,
    },
    programTitle: {
        color: '#FAFAFA',
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    programMeta: {
        color: '#8E8E93',
        fontSize: 13,
        fontWeight: '500',
        fontVariant: ['tabular-nums'],
    },
    durationTag: {
        backgroundColor: '#1F1F23',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 8,
    },
    durationTagText: {
        color: '#D4D4D8',
        fontSize: 12,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
    },
    section: {
        gap: 10,
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    sectionLabel: {
        color: '#71717A',
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.8,
    },
    charCount: {
        color: '#52525B',
        fontSize: 11,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    input: {
        backgroundColor: '#141416',
        borderRadius: 14,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
        paddingHorizontal: 14,
        paddingVertical: 14,
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '600',
    },
    segmented: {
        flexDirection: 'row',
        backgroundColor: '#141416',
        borderRadius: 14,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
        padding: 4,
        gap: 4,
    },
    segment: {
        flex: 1,
        paddingVertical: 11,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    segmentActive: {
        backgroundColor: '#27272A',
    },
    segmentText: {
        color: '#8E8E93',
        fontSize: 14,
        fontWeight: '600',
    },
    segmentTextActive: {
        color: '#FAFAFA',
    },
    dateRangeCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#141416',
        borderRadius: 14,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    dateCol: {
        gap: 2,
    },
    dateColEnd: {
        alignItems: 'flex-end',
    },
    dateKey: {
        color: '#71717A',
        fontSize: 11,
        fontWeight: '600',
    },
    dateVal: {
        color: '#FAFAFA',
        fontSize: 14,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
    },
    specCard: {
        backgroundColor: '#141416',
        borderRadius: 16,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
        paddingHorizontal: 16,
    },
    specRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 14,
    },
    specDivider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(255,255,255,0.07)',
    },
    specKey: {
        color: '#8E8E93',
        fontSize: 14,
    },
    specVal: {
        color: '#FAFAFA',
        fontSize: 14,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    passContainer: {
        alignItems: 'center',
        paddingTop: 12,
        gap: 20,
    },
    passIdentity: {
        alignItems: 'center',
        gap: 6,
    },
    passAvatar: {
        width: 60,
        height: 60,
        borderRadius: 16,
        backgroundColor: '#1C1C20',
        marginBottom: 4,
    },
    passTitle: {
        color: '#FAFAFA',
        fontSize: 20,
        fontWeight: '800',
        letterSpacing: -0.4,
        textAlign: 'center',
    },
    passMeta: {
        color: '#8E8E93',
        fontSize: 13,
        fontWeight: '500',
        fontVariant: ['tabular-nums'],
    },
    qrPaper: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 20,
        paddingBottom: 16,
        alignItems: 'center',
        gap: 14,
    },
    qrPaperCode: {
        color: '#0D0D0E',
        fontSize: 17,
        fontWeight: '800',
        letterSpacing: 2.4,
        fontVariant: ['tabular-nums'],
    },
    passCaption: {
        color: '#8E8E93',
        fontSize: 13,
        lineHeight: 19,
        textAlign: 'center',
        maxWidth: 260,
    },
    shareSecondaryBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: '#1A1A1E',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.12)',
        paddingHorizontal: 20,
        paddingVertical: 13,
        borderRadius: 24,
    },
    shareSecondaryLabel: {
        color: '#FAFAFA',
        fontSize: 14,
        fontWeight: '600',
    },
    footer: {
        paddingHorizontal: 20,
        paddingTop: 12,
        backgroundColor: '#0D0D0E',
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(255,255,255,0.08)',
    },
    cta: {
        minHeight: 54,
        borderRadius: 27,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    ctaPressed: {
        transform: [{ scale: 0.985 }],
        opacity: 0.92,
    },
    ctaDisabled: {
        opacity: 0.7,
    },
    ctaLabel: {
        color: '#111111',
        fontSize: 16,
        fontWeight: '800',
    },
    pressed: {
        opacity: 0.72,
    },
});

export default CreatePrivateChallengeScreen;
