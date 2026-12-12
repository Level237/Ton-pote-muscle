import type { LeagueTierMeta } from '@/features/workout/data/leagues';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View } from 'react-native';

type LeagueEmblemProps = {
    tier: LeagueTierMeta;
    size?: '2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
    active?: boolean;
};

const DIMENSIONS = {
    '2xs': { box: 28, icon: 15 },
    xs: { box: 52, icon: 22 },
    sm: { box: 76, icon: 28 },
    md: { box: 68, icon: 26 },
    lg: { box: 96, icon: 36 },
    xl: { box: 156, icon: 58 },
} as const;

const LEAGUE_IMAGES: Partial<Record<LeagueTierMeta['name'], number>> = {
    Obsidienne: require('@/assets/images/leagues/league-obsidienne.svg'),
    'Ligue Unique': require('@/assets/images/leagues/league-obsidienne.svg'),
    Or: require('@/assets/images/leagues/league-or.svg'),
    Argent: require('@/assets/images/leagues/league-argent.svg'),
    Bronze: require('@/assets/images/leagues/league-bronze.svg'),
};

const LeagueEmblem = ({ tier, size = 'md', active = true }: LeagueEmblemProps) => {
    const dim = DIMENSIONS[size];
    const source = LEAGUE_IMAGES[tier.name];

    if (source) {
        return (
            <Image
                source={source}
                style={{ width: dim.box, height: dim.box, opacity: active ? 1 : 0.45 }}
                contentFit="contain"
                accessibilityLabel={tier.fullName}
            />
        );
    }

    return (
        <View
            style={[
                styles.fallback,
                {
                    width: dim.box,
                    height: dim.box,
                    borderRadius: dim.box / 2,
                    backgroundColor: active ? tier.surface : '#161619',
                },
            ]}
        >
            <MaterialCommunityIcons
                name={tier.icon}
                size={dim.icon}
                color={active ? tier.accent : '#52525B'}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    fallback: {
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default LeagueEmblem;
