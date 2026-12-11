import { COLORS } from '@/constants/colors';
import {
    createPrivateChallenge,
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
    const [created, setCreated] = useState<PrivateChallenge | null>(null);

    const startDate = useMemo(
        () => (startOption === 'today' ? new Date() : nextMondayDate()),
        [startOption],
    );
    const endDate = useMemo(() => addDays(startDate, program.days - 1), [startDate, program.days]);

    const handleCreate = () => {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        if (!joined) {
            joinProgram(program.id);
        }
        const challenge = createPrivateChallenge({
            programId: program.id,
            startsOn: formatIsoDate(startDate),
            title: salonTitle,
        });
        setCreated(challenge);
    };

    const handleShare = () => {
        if (!created) {
            return;
        }
        void Haptics.selectionAsync();
        void Share.share({
            message: `Rejoins mon défi "${created.title}" sur Ton Pote Musclé (${program.days} jours) avec le code : ${created.inviteCode}`,
        }).catch(() => undefined);
    };

    const handleOpenSalon = () => {
        if (!created) {
            return;
        }
        router.replace({
            pathname: '/(workout)/challenge-detail',
            params: { id: created.id, kind: 'challenge', title: created.title },
        });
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
                <Text style={styles.headerTitle}>Défi privé</Text>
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
                    <View style={styles.programRow}>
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
                                {program.days} jours · {sessions} séances · ~{minutes} min
                            </Text>
                        </View>
                    </View>

                    <View style={styles.divider} />

                    {created ? (
                        <View style={styles.readyWrap}>
                            <View style={styles.readyHeader}>
                                <Text style={styles.readyTitle}>Salon prêt</Text>
                                <Text style={styles.readySub}>
                                    Partage ce code à tes amis pour démarrer du{' '}
                                    {formatFrenchDate(startDate)} au {formatFrenchDate(endDate)}.
                                </Text>
                            </View>

                            <View style={styles.codeBlock}>
                                <Text style={styles.codeValue} selectable>
                                    {created.inviteCode}
                                </Text>
                                <Pressable
                                    onPress={handleShare}
                                    hitSlop={8}
                                    style={({ pressed }) => [styles.sharePill, pressed && styles.pressed]}
                                >
                                    <MaterialCommunityIcons
                                        name="share-variant-outline"
                                        size={16}
                                        color="#FAFAFA"
                                    />
                                    <Text style={styles.sharePillLabel}>Partager</Text>
                                </Pressable>
                            </View>
                        </View>
                    ) : (
                        <>
                            <View style={styles.field}>
                                <Text style={styles.fieldLabel}>Nom du salon</Text>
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

                            <View style={styles.field}>
                                <Text style={styles.fieldLabel}>Date de départ</Text>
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
                                <Text style={styles.fieldHint}>
                                    Du {formatFrenchDate(startDate)} au {formatFrenchDate(endDate)}
                                </Text>
                            </View>

                            <View style={styles.specList}>
                                <View style={styles.specRow}>
                                    <Text style={styles.specKey}>Durée</Text>
                                    <Text style={styles.specVal}>
                                        {program.days} jours ({weeks} semaines)
                                    </Text>
                                </View>
                                <View style={styles.specDivider} />
                                <View style={styles.specRow}>
                                    <Text style={styles.specKey}>Séances</Text>
                                    <Text style={styles.specVal}>{sessions}</Text>
                                </View>
                                <View style={styles.specDivider} />
                                <View style={styles.specRow}>
                                    <Text style={styles.specKey}>Accès</Text>
                                    <Text style={styles.specVal}>Privé sur invitation</Text>
                                </View>
                            </View>
                        </>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>

            <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
                <Pressable
                    onPress={created ? handleOpenSalon : handleCreate}
                    style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
                >
                    <Text style={styles.ctaLabel}>
                        {created ? 'Ouvrir le salon' : 'Créer le défi privé'}
                    </Text>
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
    },
    backBtn: {
        width: 36,
        height: 36,
        alignItems: 'flex-start',
        justifyContent: 'center',
    },
    headerTitle: {
        color: '#FAFAFA',
        fontSize: 17,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    headerSpacer: {
        width: 36,
    },
    scroll: {
        paddingHorizontal: 20,
        paddingTop: 8,
        gap: 24,
    },
    programRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    programThumb: {
        width: 52,
        height: 52,
        borderRadius: 12,
        backgroundColor: '#18181B',
    },
    programInfo: {
        flex: 1,
        gap: 3,
    },
    programTitle: {
        color: '#FAFAFA',
        fontSize: 18,
        fontWeight: '700',
        letterSpacing: -0.3,
    },
    programMeta: {
        color: '#8E8E93',
        fontSize: 13,
        fontWeight: '500',
        fontVariant: ['tabular-nums'],
    },
    divider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(255,255,255,0.08)',
    },
    field: {
        gap: 10,
    },
    fieldLabel: {
        color: '#A1A1AA',
        fontSize: 13,
        fontWeight: '600',
    },
    input: {
        backgroundColor: '#161618',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 14,
        color: '#FAFAFA',
        fontSize: 16,
        fontWeight: '600',
    },
    segmented: {
        flexDirection: 'row',
        backgroundColor: '#161618',
        borderRadius: 12,
        padding: 4,
        gap: 4,
    },
    segment: {
        flex: 1,
        paddingVertical: 11,
        borderRadius: 9,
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
    fieldHint: {
        color: '#71717A',
        fontSize: 13,
        fontVariant: ['tabular-nums'],
    },
    specList: {
        marginTop: 4,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    specRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 14,
    },
    specDivider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(255,255,255,0.08)',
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
    readyWrap: {
        gap: 20,
    },
    readyHeader: {
        gap: 6,
    },
    readyTitle: {
        color: '#FAFAFA',
        fontSize: 22,
        fontWeight: '700',
        letterSpacing: -0.4,
    },
    readySub: {
        color: '#8E8E93',
        fontSize: 14,
        lineHeight: 20,
    },
    codeBlock: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#161618',
        borderRadius: 14,
        paddingVertical: 14,
        paddingHorizontal: 16,
    },
    codeValue: {
        color: '#FAFAFA',
        fontSize: 20,
        fontWeight: '800',
        letterSpacing: 1.4,
        fontVariant: ['tabular-nums'],
    },
    sharePill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: '#27272A',
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: 20,
    },
    sharePillLabel: {
        color: '#FAFAFA',
        fontSize: 13,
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
