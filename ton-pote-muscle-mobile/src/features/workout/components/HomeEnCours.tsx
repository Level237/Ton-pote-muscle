import { COLORS } from '@/constants/colors';
import { fetchMyChallenges, type ApiChallenge } from '@/features/workout/challengesApi';
import { setActiveChallengeId, useJoinedChallenges } from '@/features/workout/data/challengeEnrollment';
import { buildChallengeJourney } from '@/features/workout/data/challengeJourney';
import {
    challengeById,
    challengeSeasons,
    challengeWeekCount,
    challengeWeekIndex,
    type ChallengeSeason,
    type Palier,
} from '@/features/workout/data/challenges';
import {
    formatIsoDate,
} from '@/features/workout/data/privateChallenges';
import { useProgramRuns } from '@/features/workout/data/programEnrollment';
import { programsById, programWorkoutCount } from '@/features/workout/data/programs';
import { fetchMyPrograms, type ApiProgramRun } from '@/features/workout/trainingApi';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

type EnCoursItem = {
    id: string;
    kind: 'Défi' | 'Programme';
    title: string;
    meta: string;
    percent: number;
    image: number | { uri: string };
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
    const [remoteChallenges, setRemoteChallenges] = useState<ApiChallenge[] | null>(null);
    const [remotePrograms, setRemotePrograms] = useState<ApiProgramRun[] | null>(null);

    useFocusEffect(
        useCallback(() => {
            let active = true;

            void Promise.allSettled([fetchMyChallenges(), fetchMyPrograms()]).then(
                ([challengesRes, programsRes]) => {
                    if (!active) {
                        return;
                    }
                    if (challengesRes.status === 'fulfilled' && Array.isArray(challengesRes.value)) {
                        for (const item of challengesRes.value) {
                            const key = item.slug ?? item.id;
                            const local = challengeById[key] ?? challengeById[item.id];
                            const programImg = programsById[item.program_id]?.image;
                            const season: ChallengeSeason = {
                                id: local?.id ?? key,
                                title: item.title,
                                description: item.description,
                                palier: (item.palier as Palier) || local?.palier || 'base',
                                programId: item.program_id,
                                startsOn: item.starts_on,
                                endsOn: item.ends_on,
                                image: local?.image ?? programImg ?? challengeSeasons[0].image,
                                joinedCount: item.joined_count || local?.joinedCount || 1,
                                open: local?.open ?? true,
                                isPrivate: item.is_private || local?.isPrivate,
                                inviteCode: item.invite_code ?? local?.inviteCode,
                                periodWeeks: item.period_weeks || local?.periodWeeks,
                                createdByMe: item.created_by_me || local?.createdByMe,
                            };
                            challengeById[season.id] = season;
                        }
                        setRemoteChallenges(challengesRes.value);
                    }
                    if (programsRes.status === 'fulfilled' && Array.isArray(programsRes.value)) {
                        setRemotePrograms(programsRes.value);
                    }
                },
            );

            return () => {
                active = false;
            };
        }, []),
    );

    const items = useMemo(() => {
        const next: EnCoursItem[] = [];
        const seenChallengeIds = new Set<string>();
        const todayIso = formatIsoDate(new Date());

        if (remoteChallenges) {
            for (const item of remoteChallenges) {
                if (item.is_private && item.ends_on < todayIso) {
                    continue;
                }
                const key = (item.slug && challengeById[item.slug] ? item.slug : undefined) ?? item.id;
                seenChallengeIds.add(key);
                if (item.slug) {
                    seenChallengeIds.add(item.slug);
                }
                seenChallengeIds.add(item.id);

                const local = (item.slug ? challengeById[item.slug] : undefined) ?? challengeById[item.id];
                const programImg = programsById[item.program_id]?.image;
                const total = item.total_sessions ?? 0;
                const done = Math.min(item.done_count ?? 0, total || (item.done_count ?? 0));
                const percent =
                    typeof item.progress_percent === 'number'
                        ? item.progress_percent
                        : clampPercent(done, total);

                const meta =
                    total > 0
                        ? `${done}/${total} séances`
                        : local
                          ? `Sem. ${challengeWeekIndex(local)}/${challengeWeekCount(local)}`
                          : `${item.period_weeks} sem.`;

                next.push({
                    id: `challenge-${key}`,
                    kind: 'Défi',
                    title: item.title,
                    meta,
                    percent,
                    image: local?.image ?? programImg ?? challengeSeasons[0].image,
                    onPress: () => {
                        setActiveChallengeId(key);
                        router.push('/(workout)/challenge');
                    },
                });
            }
        }

        for (const id of joined) {
            if (seenChallengeIds.has(id)) {
                continue;
            }
            const season = challengeById[id];
            if (!season || (season.isPrivate && season.endsOn < todayIso)) {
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

        const remoteProgramMap = new Map<string, ApiProgramRun>();
        if (remotePrograms) {
            for (const run of remotePrograms) {
                remoteProgramMap.set(run.program_id, run);
            }
        }

        const programIds = new Set<string>([
            ...(remotePrograms?.map((r) => r.program_id) ?? []),
            ...programRuns.map((r) => r.programId),
        ]);

        for (const programId of programIds) {
            const program = programsById[programId];
            if (!program?.image) {
                continue;
            }
            const remote = remoteProgramMap.get(programId);
            const local = programRuns.find((r) => r.programId === programId);

            const total =
                remote && typeof remote.total_sessions === 'number' && remote.total_sessions > 0
                    ? remote.total_sessions
                    : programWorkoutCount(program);
            const completed = remote
                ? remote.completed_sessions
                : (local?.completedSessions ?? 0);
            const percent =
                remote && typeof remote.progress_percent === 'number' && (remote.total_sessions ?? 0) > 0
                    ? remote.progress_percent
                    : clampPercent(completed, total);

            next.push({
                id: `program-${program.id}`,
                kind: 'Programme',
                title: program.title,
                meta: `${Math.min(completed, total)}/${total} séances`,
                percent,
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
    }, [joined, programRuns, remoteChallenges, remotePrograms]);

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
