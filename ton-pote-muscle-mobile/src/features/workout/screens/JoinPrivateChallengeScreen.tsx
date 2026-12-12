import { COLORS } from '@/constants/colors';
import ProgramCard from '@/features/workout/components/ProgramCard';
import { programmes } from '@/features/workout/constants/images';
import { normalizeInviteCode } from '@/features/workout/data/inviteLinks';
import {
    joinPrivateChallengeByCodeAsync,
    usePrivateChallenges,
} from '@/features/workout/data/privateChallenges';
import { useProgramRuns } from '@/features/workout/data/programEnrollment';
import {
    programSessionMinutes,
    programWorkoutCount,
    soloPrograms,
} from '@/features/workout/data/programs';
import { ApiError } from '@/lib/api';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const FALLBACK = [programmes.program1, programmes.program2, programmes.program3] as const;

const JoinPrivateChallengeScreen = () => {
    const insets = useSafeAreaInsets();
    const params = useLocalSearchParams<{ code?: string }>();
    const incomingCode = useMemo(() => {
        const raw = Array.isArray(params.code) ? params.code[0] : params.code;
        return raw ? normalizeInviteCode(raw) : '';
    }, [params.code]);

    const runs = useProgramRuns();
    const privateChallenges = usePrivateChallenges();
    const availablePrograms = useMemo(() => {
        const usedIds = new Set(privateChallenges.map((c) => c.programId));
        return soloPrograms.filter((program) => !usedIds.has(program.id));
    }, [privateChallenges]);
    const [codeInput, setCodeInput] = useState(incomingCode);
    const [codeError, setCodeError] = useState<string | null>(null);
    const [joining, setJoining] = useState(false);

    useEffect(() => {
        if (incomingCode) {
            setCodeInput(incomingCode);
            setCodeError(null);
        }
    }, [incomingCode]);

    const handleJoin = async () => {
        if (joining) {
            return;
        }
        setJoining(true);
        try {
            const joinedChallenge = await joinPrivateChallengeByCodeAsync(codeInput);
            if (!joinedChallenge) {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                setCodeError('Entre un code valide (4 caractères minimum).');
                return;
            }
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            setCodeError(null);
            router.replace('/(workout)/challenge');
        } catch (error) {
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            setCodeError(
                error instanceof ApiError
                    ? error.message
                    : 'Impossible de rejoindre ce salon pour le moment.',
            );
        } finally {
            setJoining(false);
        }
    };

    const handleCreateForProgram = (programId: string) => {
        void Haptics.selectionAsync();
        router.push({
            pathname: '/(workout)/create-private-challenge',
            params: { programId },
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
                <Text style={styles.headerTitle}>Rejoindre un salon</Text>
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
                        { paddingBottom: Math.max(insets.bottom + 24, 36) },
                    ]}
                >
                    <View style={styles.heroBlock}>
                        <Text style={styles.title}>Entre ton code d&apos;invitation</Text>
                        <Text style={styles.subtitle}>
                            Saisis le code partagé par ton ami pour accéder au même programme et suivre votre
                            progression ensemble.
                        </Text>
                    </View>

                    <View style={styles.formBlock}>
                        <Text style={styles.fieldLabel}>Code du salon</Text>
                        <TextInput
                            value={codeInput}
                            onChangeText={(value) => {
                                setCodeInput(value);
                                if (codeError) {
                                    setCodeError(null);
                                }
                            }}
                            placeholder="TPM-4F9K"
                            placeholderTextColor="#52525B"
                            autoCapitalize="characters"
                            autoCorrect={false}
                            maxLength={12}
                            returnKeyType="go"
                            onSubmitEditing={handleJoin}
                            style={styles.input}
                        />
                        {incomingCode ? (
                            <Text style={styles.detectedHint}>
                                Code détecté depuis le lien d&apos;invitation
                            </Text>
                        ) : null}
                        {codeError ? <Text style={styles.errorText}>{codeError}</Text> : null}

                        <Pressable
                            onPress={() => {
                                void handleJoin();
                            }}
                            disabled={joining}
                            style={({ pressed }) => [
                                styles.cta,
                                pressed && styles.ctaPressed,
                                joining && styles.ctaDisabled,
                            ]}
                        >
                            {joining ? (
                                <ActivityIndicator color="#111111" />
                            ) : (
                                <Text style={styles.ctaLabel}>Rejoindre le salon</Text>
                            )}
                        </Pressable>
                    </View>

                    {availablePrograms.length > 0 ? (
                        <>
                            <View style={styles.orRow}>
                                <View style={styles.orLine} />
                                <Text style={styles.orLabel}>ou</Text>
                                <View style={styles.orLine} />
                            </View>

                            <View style={styles.createBlock}>
                                <Text style={styles.createTitle}>Tu n&apos;as pas encore de code ?</Text>
                                <Text style={styles.createSub}>
                                    Choisis un programme ci-dessous pour créer ton propre salon privé et inviter tes amis.
                                </Text>

                                <FlatList
                                    data={availablePrograms}
                                    keyExtractor={(item) => item.id}
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    style={styles.carousel}
                                    contentContainerStyle={styles.carouselContent}
                                    renderItem={({ item, index }) => (
                                        <ProgramCard
                                            title={item.title}
                                            badge={`${item.days} jours`}
                                            joined={runs.some((run) => run.programId === item.id)}
                                            subtitle={`${programWorkoutCount(item)} séances · ~${programSessionMinutes(item)} min`}
                                            imageSource={item.image ?? FALLBACK[index % FALLBACK.length]}
                                            onPress={() => handleCreateForProgram(item.id)}
                                        />
                                    )}
                                />
                            </View>
                        </>
                    ) : null}
                </ScrollView>
            </KeyboardAvoidingView>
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
        paddingTop: 10,
        gap: 28,
    },
    heroBlock: {
        gap: 8,
    },
    title: {
        color: '#FAFAFA',
        fontSize: 24,
        fontWeight: '800',
        letterSpacing: -0.5,
    },
    subtitle: {
        color: '#8E8E93',
        fontSize: 14,
        lineHeight: 20,
    },
    formBlock: {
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
        paddingHorizontal: 16,
        paddingVertical: 15,
        color: '#FAFAFA',
        fontSize: 18,
        fontWeight: '700',
        letterSpacing: 1.4,
        fontVariant: ['tabular-nums'],
    },
    detectedHint: {
        color: '#A1A1AA',
        fontSize: 12,
        fontWeight: '600',
    },
    errorText: {
        color: '#F87171',
        fontSize: 13,
        fontWeight: '600',
    },
    cta: {
        marginTop: 6,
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
    orRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    orLine: {
        flex: 1,
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    orLabel: {
        color: '#71717A',
        fontSize: 13,
        fontWeight: '600',
    },
    createBlock: {
        gap: 10,
    },
    createTitle: {
        color: '#FAFAFA',
        fontSize: 17,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    createSub: {
        color: '#8E8E93',
        fontSize: 14,
        lineHeight: 20,
        marginBottom: 4,
    },
    carousel: {
        marginHorizontal: -20,
    },
    carouselContent: {
        paddingHorizontal: 20,
        paddingRight: 40,
    },
    pressed: {
        opacity: 0.72,
    },
});

export default JoinPrivateChallengeScreen;
