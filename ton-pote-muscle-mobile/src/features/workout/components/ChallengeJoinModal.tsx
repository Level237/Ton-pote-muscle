import { COLORS } from '@/constants/colors';
import { defis } from '@/features/workout/constants/images';
import { joinChallenge } from '@/features/workout/data/challengeEnrollment';
import {
    challengeDurationLabel,
    type ChallengeSeason,
} from '@/features/workout/data/challenges';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React from 'react';
import {
    Modal,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const MEMBER_AVATARS = [defis.defis1, defis.defis2, defis.defis3] as const;
const AVATAR_SIZE = 34;
const AVATAR_OVERLAP = 12;

type ChallengeJoinModalProps = {
    challenge: ChallengeSeason | null;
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
                {count > 1 ? 'membres ont rejoint l’aventure' : 'membre a rejoint l’aventure'}
            </Text>
        </View>
    );
};

const ChallengeJoinModal = ({ challenge, onClose }: ChallengeJoinModalProps) => {
    const insets = useSafeAreaInsets();
    const visible = challenge !== null;

    const start = () => {
        if (!challenge?.open) {
            return;
        }
        joinChallenge(challenge.id);
        onClose();
        router.push('/(workout)/challenge');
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

                {challenge ? (
                    <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
                        <View style={styles.handle} />

                        <View style={styles.hero}>
                            <Image source={challenge.image} style={styles.heroImage} contentFit="cover" />
                            <View style={styles.heroScrim} />
                            <Pressable onPress={onClose} hitSlop={10} style={styles.close}>
                                <MaterialCommunityIcons name="close" size={18} color="#F2F2F0" />
                            </Pressable>
                            <View style={styles.durationChip}>
                                <Text style={styles.durationChipLabel}>
                                    {challengeDurationLabel(challenge).toLowerCase()}
                                </Text>
                            </View>
                        </View>

                        <View style={styles.body}>
                            <Text style={styles.title}>{challenge.title}</Text>
                            <Text style={styles.description}>{challenge.description}</Text>

                            <MemberStack count={challenge.joinedCount} />

                            <Pressable
                                onPress={start}
                                disabled={!challenge.open}
                                style={({ pressed }) => [
                                    styles.cta,
                                    !challenge.open && styles.ctaDisabled,
                                    pressed && challenge.open && styles.ctaPressed,
                                ]}
                            >
                                <Text style={[styles.ctaLabel, !challenge.open && styles.ctaLabelDisabled]}>
                                    {challenge.open ? 'Rejoindre le défi' : 'Bientôt ouvert'}
                                </Text>
                                {challenge.open ? (
                                    <MaterialCommunityIcons name="arrow-right" size={18} color="#111111" />
                                ) : null}
                            </Pressable>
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
    durationChip: {
        position: 'absolute',
        left: 12,
        bottom: 12,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 10,
        backgroundColor: 'rgba(0,0,0,0.7)',
    },
    durationChipLabel: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '700',
        textTransform: 'lowercase',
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
    ctaDisabled: {
        backgroundColor: '#2A2A2A',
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
    ctaLabelDisabled: {
        color: '#8A8A84',
    },
});

export default ChallengeJoinModal;
