import { COLORS } from '@/constants/colors';
import type { LeagueMember, LeagueZone } from '@/features/workout/data/leagues';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type LeagueRankRowProps = {
    rank: number;
    member: LeagueMember;
    zone?: LeagueZone;
    onPress?: () => void;
};

const LeagueRankRow = ({ rank, member, zone = 'none', onPress }: LeagueRankRowProps) => {
    const rankColor =
        zone === 'up'
            ? '#4ADE80'
            : zone === 'down'
              ? '#F87171'
              : member.isCurrentUser
                ? COLORS.primary
                : '#71717A';

    return (
        <Pressable
            onPress={onPress}
            disabled={!onPress}
            style={({ pressed }) => [
                styles.row,
                member.isCurrentUser && styles.rowMine,
                pressed && onPress ? styles.pressed : null,
            ]}
        >
            <Text style={[styles.rank, { color: rankColor }]}>{rank}</Text>

            <View
                style={[
                    styles.avatar,
                    { backgroundColor: member.avatarBg ?? '#1E1E22' },
                ]}
            >
                <Text style={styles.emoji}>{member.avatarEmoji ?? '⚡'}</Text>
            </View>

            <View style={styles.copy}>
                <View style={styles.nameRow}>
                    <Text
                        style={[styles.name, member.isCurrentUser && styles.nameMine]}
                        numberOfLines={1}
                    >
                        {member.displayName}
                    </Text>
                    {member.isCurrentUser ? (
                        <Text style={styles.meLabel}>Toi</Text>
                    ) : null}
                </View>
                <Text style={styles.meta}>
                    {member.inactive
                        ? 'Aucun live cette semaine'
                        : `${member.weekLives} live${member.weekLives > 1 ? 's' : ''} · ${member.weekPoints} pts`}
                </Text>
            </View>

            <Text style={[styles.points, member.isCurrentUser && styles.pointsMine]}>
                {member.seasonPoints}
            </Text>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 20,
        gap: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.06)',
    },
    rowMine: {
        backgroundColor: '#171912',
    },
    rank: {
        width: 24,
        textAlign: 'right',
        fontSize: 13,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emoji: {
        fontSize: 20,
    },
    copy: {
        flex: 1,
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    name: {
        color: '#F4F4F5',
        fontSize: 15,
        fontWeight: '600',
        flexShrink: 1,
    },
    nameMine: {
        color: '#FFFFFF',
        fontWeight: '800',
    },
    meLabel: {
        color: COLORS.primary,
        fontSize: 11,
        fontWeight: '700',
    },
    meta: {
        marginTop: 2,
        color: '#71717A',
        fontSize: 12,
        fontWeight: '500',
        fontVariant: ['tabular-nums'],
    },
    points: {
        color: '#E4E4E7',
        fontSize: 15,
        fontWeight: '700',
        minWidth: 36,
        textAlign: 'right',
        fontVariant: ['tabular-nums'],
    },
    pointsMine: {
        color: COLORS.primary,
    },
    pressed: {
        opacity: 0.72,
    },
});

export default LeagueRankRow;
