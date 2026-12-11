import { COLORS } from '@/constants/colors';
import { programmes } from '@/features/workout/constants/images';
import { usePrivateChallengeForProgram } from '@/features/workout/data/privateChallenges';
import { joinProgram, useIsProgramJoined, useProgramRuns } from '@/features/workout/data/programEnrollment';
import {
    programSessionMinutes,
    programWorkoutCount,
    type Program,
} from '@/features/workout/data/programs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const MEMBER_AVATARS = [programmes.program1, programmes.program2, programmes.program3] as const;
const AVATAR_SIZE = 34;
const AVATAR_OVERLAP = 12;

type ProgramJoinModalProps = {
    program: Program | null;
    onClose: () => void;
};

const MemberStack = ({ count }: { count: number }) => {
    const faces = MEMBER_AVATARS.slice(0, Math.min(3, Math.max(count, 1)));
    const extra = Math.max(0, count - faces.length);

    return (
        <View style={styles.membersRow}>
            <View style={styles.avatarStack}>
                {faces.map((source, index) => (
                    <Image
                        key={`${index}`}
                        source={source}
                        style={[
                            styles.avatar,
                            { marginLeft: index === 0 ? 0 : -AVATAR_OVERLAP, zIndex: faces.length - index },
                        ]}
                        contentFit="cover"
                    />
                ))}
                {extra > 0 ? (
                    <View style={[styles.avatar, styles.avatarMore, { marginLeft: -AVATAR_OVERLAP }]}>
                        <Text style={styles.avatarMoreLabel}>+{extra > 99 ? '99' : extra}</Text>
                    </View>
                ) : null}
            </View>
            <Text style={styles.membersCopy}>
                <Text style={styles.membersCount}>{count}</Text>
                {' '}
                {count > 1 ? 'personnes ont terminé le programme' : 'personne a terminé le programme'}
            </Text>
        </View>
    );
};

const ProgramJoinModal = ({ program, onClose }: ProgramJoinModalProps) => {
    const insets = useSafeAreaInsets();
    const visible = program !== null;
    const joined = useIsProgramJoined(program?.id);
    const existingSalon = usePrivateChallengeForProgram(program?.id);
    const runs = useProgramRuns();
    const sessions = program ? programWorkoutCount(program) : 0;
    const minutes = program ? programSessionMinutes(program) : 0;
    const completed = program ? (runs.find((run) => run.programId === program.id)?.completedSessions ?? 0) : 0;
    const percent = sessions > 0 ? Math.min(100, Math.round((completed / sessions) * 100)) : 0;

    const openProgram = () => {
        if (!program) {
            return;
        }
        if (!joined) {
            joinProgram(program.id);
        }
        onClose();
        router.push({
            pathname: '/(workout)/challenge-detail',
            params: { id: program.id, kind: 'program', title: program.title },
        });
    };

    const openInviteOrSalon = () => {
        if (!program) {
            return;
        }
        onClose();
        if (existingSalon) {
            router.push({
                pathname: '/(workout)/challenge-detail',
                params: { id: existingSalon.id, kind: 'challenge', title: existingSalon.title },
            });
            return;
        }
        router.push({
            pathname: '/(workout)/create-private-challenge',
            params: { programId: program.id },
        });
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <View style={styles.root}>
                <Pressable onPress={onClose} style={styles.backdrop}>
                    <BlurView
                        intensity={72}
                        tint="dark"
                        blurMethod="dimezisBlurView"
                        style={StyleSheet.absoluteFill}
                    />
                    <View style={styles.dim} pointerEvents="none" />
                </Pressable>

                {program ? (
                    <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
                        <View style={styles.handle} />

                        <View style={styles.hero}>
                            <Image source={program.image} style={styles.heroImage} contentFit="cover" />
                            <View style={styles.heroScrim} />
                            <Pressable onPress={onClose} hitSlop={10} style={styles.close}>
                                <MaterialCommunityIcons name="close" size={18} color="#F2F2F0" />
                            </Pressable>
                        </View>

                        <View style={styles.body}>
                            <Text style={styles.title}>{program.title}</Text>
                            <Text style={styles.description}>{program.description}</Text>

                            <View style={styles.statsRow}>
                                <View style={styles.statChip}>
                                    <Text style={styles.statValue}>{sessions}</Text>
                                    <Text style={styles.statLabel}>séances</Text>
                                </View>
                                <View style={styles.statChip}>
                                    <Text style={styles.statValue}>{program.days}</Text>
                                    <Text style={styles.statLabel}>jours</Text>
                                </View>
                                <View style={styles.statChip}>
                                    <Text style={styles.statValue}>~{minutes}</Text>
                                    <Text style={styles.statLabel}>min / séance</Text>
                                </View>
                            </View>

                            <MemberStack count={program.completedCount ?? 0} />

                            {joined ? (
                                <Text style={styles.progressLine}>
                                    {completed}/{sessions} séances · {percent} %
                                </Text>
                            ) : null}

                            <View style={styles.actionRow}>
                                <Pressable
                                    onPress={openInviteOrSalon}
                                    style={({ pressed }) => [styles.secondaryBtn, pressed && styles.ctaPressed]}
                                >
                                    <Text style={styles.secondaryBtnLabel}>
                                        {existingSalon ? 'Voir le salon' : 'Inviter des amis'}
                                    </Text>
                                </Pressable>
                                <Pressable
                                    onPress={openProgram}
                                    style={({ pressed }) => [styles.cta, styles.actionPrimary, pressed && styles.ctaPressed]}
                                >
                                    <Text style={styles.ctaLabel}>{joined ? 'Continuer' : 'En solo'}</Text>
                                    <MaterialCommunityIcons name="arrow-right" size={18} color="#111111" />
                                </Pressable>
                            </View>
                        </View>
                    </View>
                ) : null}
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    root: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
    },
    dim: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.42)',
    },
    sheet: {
        backgroundColor: '#111111',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        overflow: 'hidden',
    },
    handle: {
        alignSelf: 'center',
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.22)',
        marginTop: 10,
        marginBottom: 8,
        zIndex: 2,
    },
    hero: {
        height: 220,
        marginHorizontal: 16,
        borderRadius: 20,
        overflow: 'hidden',
    },
    heroImage: {
        width: '100%',
        height: '100%',
    },
    heroScrim: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.22)',
    },
    close: {
        position: 'absolute',
        top: 12,
        right: 12,
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(0,0,0,0.55)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    body: {
        paddingHorizontal: 22,
        paddingTop: 20,
        gap: 12,
    },
    title: {
        color: COLORS.primary,
        fontSize: 28,
        lineHeight: 32,
        fontWeight: '900',
    },
    description: {
        color: '#C8C8C0',
        fontSize: 15,
        lineHeight: 22,
        fontWeight: '400',
    },
    statsRow: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 4,
    },
    statChip: {
        flex: 1,
        backgroundColor: '#1A1A1A',
        borderRadius: 16,
        paddingVertical: 12,
        alignItems: 'center',
    },
    statValue: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: '800',
    },
    statLabel: {
        marginTop: 2,
        color: '#8A8A84',
        fontSize: 11,
        fontWeight: '600',
        textTransform: 'lowercase',
    },
    membersRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginTop: 6,
        marginBottom: 6,
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderRadius: 16,
        backgroundColor: '#1A1A1A',
    },
    avatarStack: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatar: {
        width: AVATAR_SIZE,
        height: AVATAR_SIZE,
        borderRadius: AVATAR_SIZE / 2,
        borderWidth: 2,
        borderColor: '#111111',
    },
    avatarMore: {
        backgroundColor: '#2A2A2A',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarMoreLabel: {
        color: '#F2F2F0',
        fontSize: 10,
        fontWeight: '800',
    },
    membersCopy: {
        flex: 1,
        color: '#B8B8B0',
        fontSize: 13,
        lineHeight: 18,
        fontWeight: '500',
    },
    membersCount: {
        color: '#FFFFFF',
        fontWeight: '800',
    },
    progressLine: {
        color: '#A1A1AA',
        fontSize: 13,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    cta: {
        minHeight: 54,
        borderRadius: 27,
        backgroundColor: COLORS.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginTop: 4,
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
    actionRow: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 4,
    },
    actionPrimary: {
        flex: 1,
        marginTop: 0,
    },
    secondaryBtn: {
        flex: 1,
        minHeight: 54,
        paddingHorizontal: 16,
        borderRadius: 27,
        backgroundColor: '#1C1C1E',
        alignItems: 'center',
        justifyContent: 'center',
    },
    secondaryBtnLabel: {
        color: '#F2F2F0',
        fontSize: 15,
        fontWeight: '700',
    },
});

export default ProgramJoinModal;
