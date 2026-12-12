import { COLORS } from '@/constants/colors';
import QrCodeMatrix from '@/features/workout/components/QrCodeMatrix';
import type { ChallengeSeason } from '@/features/workout/data/challenges';
import {
    buildPrivateInviteShareMessage,
    buildPrivateInviteUrl,
    buildPrivateQrUrl,
} from '@/features/workout/data/inviteLinks';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ShareMode = 'qr' | 'code';

type ChallengeShareModalProps = {
    visible: boolean;
    season: ChallengeSeason;
    initialMode?: ShareMode;
    onClose: () => void;
};

export function hasPrivateInvite(season: ChallengeSeason): boolean {
    return Boolean(season.isPrivate && season.inviteCode);
}

export default function ChallengeShareModal({
    visible,
    season,
    initialMode = 'qr',
    onClose,
}: ChallengeShareModalProps) {
    const insets = useSafeAreaInsets();
    const [mode, setMode] = useState<ShareMode>(initialMode);
    const inviteCode = season.inviteCode ?? '';
    const qrUrl = useMemo(
        () => (inviteCode ? buildPrivateQrUrl(inviteCode) : ''),
        [inviteCode],
    );
    const inviteUrl = useMemo(
        () => (inviteCode ? buildPrivateInviteUrl(inviteCode) : ''),
        [inviteCode],
    );

    useEffect(() => {
        if (visible) {
            setMode(initialMode);
        }
    }, [visible, initialMode]);

    const handleNativeShare = () => {
        if (!inviteCode) {
            return;
        }
        void Haptics.selectionAsync();
        void Share.share({
            message: buildPrivateInviteShareMessage({
                title: season.title,
                inviteCode,
            }),
        }).catch(() => undefined);
    };

    if (!inviteCode) {
        return null;
    }

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <View style={styles.backdrop}>
                <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

                <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom + 16, 24) }]}>
                    <View style={styles.handle} />

                    <View style={styles.header}>
                        <View style={styles.headerCopy}>
                            <Text style={styles.title}>Partager le salon</Text>
                            <Text style={styles.subtitle} numberOfLines={1}>
                                {season.title}
                            </Text>
                        </View>
                        <Pressable
                            onPress={onClose}
                            hitSlop={10}
                            accessibilityRole="button"
                            accessibilityLabel="Fermer"
                            style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
                        >
                            <MaterialCommunityIcons name="close" size={18} color="#A1A1AA" />
                        </Pressable>
                    </View>

                    <View style={styles.segmented}>
                        {(
                            [
                                { id: 'qr', label: 'Code QR', icon: 'qrcode' },
                                { id: 'code', label: "Code d'invitation", icon: 'key-variant' },
                            ] as const
                        ).map((tab) => {
                            const active = mode === tab.id;
                            return (
                                <Pressable
                                    key={tab.id}
                                    onPress={() => {
                                        void Haptics.selectionAsync();
                                        setMode(tab.id);
                                    }}
                                    style={[styles.segment, active && styles.segmentActive]}
                                >
                                    <MaterialCommunityIcons
                                        name={tab.icon}
                                        size={15}
                                        color={active ? '#FAFAFA' : '#71717A'}
                                    />
                                    <Text
                                        style={[
                                            styles.segmentLabel,
                                            active && styles.segmentLabelActive,
                                        ]}
                                    >
                                        {tab.label}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>

                    {mode === 'qr' ? (
                        <View style={styles.qrSection}>
                            <View style={styles.qrPaper}>
                                <QrCodeMatrix value={qrUrl} size={188} frameless />
                                <Text style={styles.qrPaperCode} selectable>
                                    {inviteCode}
                                </Text>
                            </View>
                            <Text style={styles.helper}>
                                Scanne avec la caméra du téléphone pour rejoindre le salon.
                            </Text>
                        </View>
                    ) : (
                        <View style={styles.codeSection}>
                            <View style={styles.codeCard}>
                                <View style={styles.codeBlock}>
                                    <Text style={styles.blockLabel}>CODE DU SALON</Text>
                                    <Text style={styles.codeBig} selectable>
                                        {inviteCode}
                                    </Text>
                                </View>
                                <View style={styles.hairline} />
                                <View style={styles.codeBlock}>
                                    <Text style={styles.blockLabel}>LIEN DIRECT</Text>
                                    <Text style={styles.linkValue} selectable numberOfLines={1}>
                                        {inviteUrl}
                                    </Text>
                                </View>
                            </View>
                            <Text style={styles.helper}>
                                Envoie ce code ou ce lien à tes amis sur WhatsApp ou par SMS.
                            </Text>
                        </View>
                    )}

                    <Pressable
                        onPress={handleNativeShare}
                        style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
                    >
                        <MaterialCommunityIcons
                            name="share-variant-outline"
                            size={18}
                            color="#111111"
                        />
                        <Text style={styles.ctaLabel}>
                            {mode === 'qr' ? 'Partager le lien' : "Envoyer l'invitation"}
                        </Text>
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.68)',
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: '#141416',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(255,255,255,0.1)',
        paddingHorizontal: 20,
        paddingTop: 10,
        gap: 18,
    },
    handle: {
        alignSelf: 'center',
        width: 36,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#3F3F46',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
    },
    headerCopy: {
        flex: 1,
        gap: 2,
    },
    title: {
        color: '#FAFAFA',
        fontSize: 18,
        fontWeight: '700',
        letterSpacing: -0.3,
    },
    subtitle: {
        color: '#8E8E93',
        fontSize: 13,
        fontWeight: '500',
    },
    closeBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#222226',
        alignItems: 'center',
        justifyContent: 'center',
    },
    segmented: {
        flexDirection: 'row',
        backgroundColor: '#0D0D0E',
        borderRadius: 13,
        padding: 4,
        gap: 4,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.06)',
    },
    segment: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 10,
        borderRadius: 10,
    },
    segmentActive: {
        backgroundColor: '#242428',
    },
    segmentLabel: {
        color: '#71717A',
        fontSize: 13,
        fontWeight: '600',
    },
    segmentLabelActive: {
        color: '#FAFAFA',
    },
    qrSection: {
        alignItems: 'center',
        gap: 14,
        paddingVertical: 4,
    },
    qrPaper: {
        backgroundColor: '#FFFFFF',
        borderRadius: 22,
        padding: 18,
        paddingBottom: 14,
        alignItems: 'center',
        gap: 12,
    },
    qrPaperCode: {
        color: '#0D0D0E',
        fontSize: 16,
        fontWeight: '800',
        letterSpacing: 2.2,
        fontVariant: ['tabular-nums'],
    },
    codeSection: {
        gap: 12,
    },
    codeCard: {
        backgroundColor: '#1C1C20',
        borderRadius: 16,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
        paddingHorizontal: 16,
    },
    codeBlock: {
        paddingVertical: 14,
        gap: 4,
    },
    blockLabel: {
        color: '#71717A',
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.7,
    },
    codeBig: {
        color: '#FAFAFA',
        fontSize: 24,
        fontWeight: '800',
        letterSpacing: 2.2,
        fontVariant: ['tabular-nums'],
    },
    linkValue: {
        color: '#D4D4D8',
        fontSize: 13,
        fontWeight: '500',
    },
    hairline: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(255,255,255,0.08)',
    },
    helper: {
        color: '#8E8E93',
        fontSize: 13,
        lineHeight: 18,
        textAlign: 'center',
    },
    cta: {
        minHeight: 52,
        borderRadius: 26,
        backgroundColor: COLORS.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    ctaPressed: {
        transform: [{ scale: 0.985 }],
        opacity: 0.92,
    },
    ctaLabel: {
        color: '#111111',
        fontSize: 15,
        fontWeight: '800',
    },
    pressed: {
        opacity: 0.72,
    },
});
