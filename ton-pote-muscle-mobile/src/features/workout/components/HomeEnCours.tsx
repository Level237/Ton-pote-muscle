import { COLORS } from '@/constants/colors';
import { setActiveChallengeId, useJoinedChallenges } from '@/features/workout/data/challengeEnrollment';
import { buildChallengeJourney } from '@/features/workout/data/challengeJourney';
import { challengeById, challengeWeekCount, challengeWeekIndex } from '@/features/workout/data/challenges';
import { useProgramRuns } from '@/features/workout/data/programEnrollment';
import { programsById, programWorkoutCount } from '@/features/workout/data/programs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

type EnCoursItem = {
    id: string;
    kind: 'Défi' | 'Programme';
    title: string;
    meta: string;
    percent: number;
    image: number;
    onPress: () => void;
};

const GAP = 10;

function clampPercent(done: number, total: number): number {
    if (total <= 0) {
        return 0;
    }
    return Math.min(100, Math.round((done / total) * 100));
}

export default function HomeEnCours() {
    const { width } = useWindowDimensions();
    const joined = useJoinedChallenges();
    const programRuns = useProgramRuns();

    const items = useMemo(() => {
        const next: EnCoursItem[] = [];

        for (const id of joined) {
            const season = challengeById[id];
            if (!season) {
                continue;
            }
            const journey = buildChallengeJourney(season);
            const week = challengeWeekIndex(season);
            const weeks = challengeWeekCount(season);
            next.push({
                id: `challenge-${season.id}`,
                kind: 'Défi',
                title: season.title,
                meta: `Sem. ${week}/${weeks}`,
                percent: clampPercent(journey.doneCount, journey.totalSessions),
                image: season.image,
                onPress: () => {
                    setActiveChallengeId(season.id);
                    router.push('/(workout)/challenge');
                },
            });
        }

        for (const run of programRuns) {
            const program = programsById[run.programId];
            if (!program?.image) {
                continue;
            }
            const total = programWorkoutCount(program);
            next.push({
                id: `program-${program.id}`,
                kind: 'Programme',
                title: program.title,
                meta: `${run.completedSessions}/${total} séances`,
                percent: clampPercent(run.completedSessions, total),
                image: program.image,
                onPress: () => {
                    router.push({
                        pathname: '/(workout)/challenge-detail',
                        params: { id: program.id, kind: 'program', title: program.title },
                    });
                },
            });
        }

        return next;
    }, [joined, programRuns]);

    if (items.length === 0) {
        return null;
    }

    const isSingle = items.length === 1;
    const cardWidth = isSingle ? width - 40 : Math.round(width * 0.8);

    return (
        <View style={styles.section}>
            <Text style={styles.heading}>En cours</Text>
            <FlatList
                data={items}
                keyExtractor={(item) => item.id}
                horizontal
                scrollEnabled={!isSingle}
                nestedScrollEnabled
                showsHorizontalScrollIndicator={false}
                decelerationRate="fast"
                snapToInterval={cardWidth + GAP}
                snapToAlignment="start"
                contentContainerStyle={styles.list}
                renderItem={({ item, index }) => (
                    <Pressable
                        onPress={() => {
                            void Haptics.selectionAsync();
                            item.onPress();
                        }}
                        style={({ pressed }) => [
                            styles.card,
                            {
                                width: cardWidth,
                                marginRight: index === items.length - 1 ? 0 : GAP,
                            },
                            pressed && styles.pressed,
                        ]}
                    >
                        <Image
                            source={item.image}
                            style={styles.thumb}
                            contentFit="cover"
                            cachePolicy="memory-disk"
                        />

                        <View style={styles.copy}>
                            <Text style={styles.title} numberOfLines={1}>
                                {item.title}
                            </Text>
                            <Text style={styles.meta} numberOfLines={1}>
                                {item.kind} · {item.meta} · {item.percent} %
                            </Text>
                            <View style={styles.track}>
                                <View style={[styles.fill, { width: `${item.percent}%` }]} />
                            </View>
                        </View>

                        <MaterialCommunityIcons name="chevron-right" size={18} color="#71717A" />
                    </Pressable>
                )}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    section: {
        paddingTop: 14,
        paddingBottom: 4,
        gap: 10,
    },
    heading: {
        color: '#FAFAFA',
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: -0.2,
        paddingHorizontal: 20,
    },
    list: {
        paddingHorizontal: 20,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 10,
        paddingRight: 12,
        borderRadius: 14,
        backgroundColor: '#141416',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    pressed: {
        opacity: 0.78,
    },
    thumb: {
        width: 48,
        height: 48,
        borderRadius: 10,
        backgroundColor: '#1C1C20',
    },
    copy: {
        flex: 1,
        gap: 4,
    },
    title: {
        color: '#FAFAFA',
        fontSize: 14,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    meta: {
        color: '#8E8E93',
        fontSize: 12,
        fontWeight: '500',
        fontVariant: ['tabular-nums'],
    },
    track: {
        marginTop: 2,
        height: 3,
        borderRadius: 2,
        backgroundColor: '#27272A',
        overflow: 'hidden',
    },
    fill: {
        height: '100%',
        borderRadius: 2,
        backgroundColor: COLORS.primary,
    },
});
