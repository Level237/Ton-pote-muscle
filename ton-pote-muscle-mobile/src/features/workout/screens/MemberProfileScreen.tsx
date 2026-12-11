import { COLORS } from '@/constants/colors';
import { boardForChallenge } from '@/features/workout/data/challengeMembers';
import type { ChallengeSeason } from '@/features/workout/data/challenges';
import LeagueEmblem from '@/features/workout/components/LeagueEmblem';
import { findMemberLeague, leagueTier, memberZone } from '@/features/workout/data/leagues';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type MemberProfileScreenProps = {
    season: ChallengeSeason;
    memberId: string;
};

function rankLabel(rank: number): string {
    return rank === 1 ? '1er' : `${rank}e`;
}

export default function MemberProfileScreen({ season, memberId }: MemberProfileScreenProps) {
    const insets = useSafeAreaInsets();
    const board = boardForChallenge(season.id);
    const found = findMemberLeague(board, memberId);
    const member = found?.league.members.find((item) => item.id === memberId);

    if (!found || !member) {
        return (
            <View style={[styles.root, { paddingTop: insets.top }]}>
                <Pressable onPress={() => router.back()} hitSlop={10} style={styles.backBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={20} color="#F4F4F5" />
                </Pressable>
                <Text style={styles.missing}>Ce membre n’est plus dans le défi.</Text>
            </View>
        );
    }

    const tier = leagueTier(found.league.division, board.length);
    const zone = memberZone(found.rank, found.league, board.length);
    const zoneLabel =
        zone === 'up' ? 'Zone de montée' : zone === 'down' ? 'Zone de relégation' : 'Maintien';

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <Pressable onPress={() => router.back()} hitSlop={10} style={styles.backBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={20} color="#F4F4F5" />
                </Pressable>
            </View>

            <View style={styles.identity}>
                <View style={[styles.avatar, { backgroundColor: member.avatarBg ?? '#1E1E22' }]}>
                    <Text style={styles.emoji}>{member.avatarEmoji ?? '⚡'}</Text>
                </View>
                <Text style={styles.name}>{member.displayName}</Text>
                <View style={styles.leagueBadge}>
                    <LeagueEmblem tier={tier} size="lg" />
                </View>
                <Text style={styles.place}>
                    {rankLabel(found.rank)} / {found.league.members.length}
                </Text>
                {member.isCurrentUser ? <Text style={styles.you}>C’est toi</Text> : null}
            </View>

            <View style={styles.metrics}>
                <View style={styles.metricCol}>
                    <Text style={styles.metricValue}>{member.seasonPoints}</Text>
                    <Text style={styles.metricLabel}>Points</Text>
                </View>
                <View style={styles.vDivider} />
                <View style={styles.metricCol}>
                    <Text style={styles.metricValue}>{member.weekPoints}</Text>
                    <Text style={styles.metricLabel}>Cette semaine</Text>
                </View>
                <View style={styles.vDivider} />
                <View style={styles.metricCol}>
                    <Text style={styles.metricValue}>{member.weekLives}</Text>
                    <Text style={styles.metricLabel}>Lives</Text>
                </View>
            </View>

            <View style={styles.specList}>
                <View style={styles.specRow}>
                    <Text style={styles.specKey}>Saison</Text>
                    <Text style={styles.specVal}>{season.title}</Text>
                </View>
                <View style={styles.specRow}>
                    <Text style={styles.specKey}>Position</Text>
                    <Text style={styles.specVal}>{zoneLabel}</Text>
                </View>
                <View style={[styles.specRow, styles.specRowLast]}>
                    <Text style={styles.specKey}>Semaine</Text>
                    <Text style={[styles.specVal, member.inactive && styles.specMuted]}>
                        {member.inactive ? 'Aucun live' : `${member.weekLives} lives validés`}
                    </Text>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#0D0D0E',
        paddingHorizontal: 20,
    },
    header: {
        paddingTop: 8,
        paddingBottom: 8,
    },
    backBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#18181B',
        alignItems: 'center',
        justifyContent: 'center',
    },
    missing: {
        marginTop: 24,
        color: '#A1A1AA',
        fontSize: 15,
    },
    identity: {
        alignItems: 'center',
        paddingTop: 12,
        paddingBottom: 22,
    },
    avatar: {
        width: 88,
        height: 88,
        borderRadius: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emoji: {
        fontSize: 42,
    },
    name: {
        marginTop: 14,
        color: '#FAFAFA',
        fontSize: 26,
        fontWeight: '800',
        letterSpacing: -0.5,
    },
    leagueBadge: {
        marginTop: 12,
    },
    place: {
        marginTop: 6,
        color: '#A1A1AA',
        fontSize: 14,
        fontWeight: '500',
        fontVariant: ['tabular-nums'],
    },
    you: {
        marginTop: 8,
        color: COLORS.primary,
        fontSize: 13,
        fontWeight: '700',
    },
    metrics: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        borderRadius: 14,
        backgroundColor: '#141416',
        marginBottom: 16,
    },
    metricCol: {
        flex: 1,
        alignItems: 'center',
        gap: 3,
    },
    metricValue: {
        color: '#FAFAFA',
        fontSize: 22,
        fontWeight: '800',
        fontVariant: ['tabular-nums'],
        letterSpacing: -0.4,
    },
    metricLabel: {
        color: '#71717A',
        fontSize: 11,
        fontWeight: '500',
    },
    vDivider: {
        width: StyleSheet.hairlineWidth,
        height: 28,
        backgroundColor: 'rgba(255,255,255,0.09)',
    },
    specList: {
        backgroundColor: '#141416',
        borderRadius: 14,
        paddingHorizontal: 16,
    },
    specRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 13,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.07)',
        gap: 12,
    },
    specRowLast: {
        borderBottomWidth: 0,
    },
    specKey: {
        color: '#71717A',
        fontSize: 13,
        fontWeight: '500',
    },
    specVal: {
        color: '#E4E4E7',
        fontSize: 13,
        fontWeight: '600',
        textAlign: 'right',
        flexShrink: 1,
    },
    specMuted: {
        color: '#A1A1AA',
    },
});
