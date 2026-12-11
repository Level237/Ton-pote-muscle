import { COLORS } from '@/constants/colors';
import {
    useActiveChallengeId,
    useJoinedChallenges,
} from '@/features/workout/data/challengeEnrollment';
import { buildChallengeJourney } from '@/features/workout/data/challengeJourney';
import { challengeById } from '@/features/workout/data/challenges';
import {
    dayKeyFromDate,
    useAllTracedSessions,
} from '@/features/workout/data/workoutHistory';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

const TRAINING = new Set([0, 2, 4, 5]);
const DAY_INITIALS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as const;

type DayCell = {
    key: string;
    initial: string;
    date: number;
    today: boolean;
    rest: boolean;
    done: boolean;
};

function startOfDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number): Date {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
}

function mondayOf(date: Date): Date {
    const day = date.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    return addDays(date, diff);
}

function sameDay(a: Date, b: Date): boolean {
    return (
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate()
    );
}

export default function HomeCalendar() {
    const joined = useJoinedChallenges();
    const activeId = useActiveChallengeId();
    const sessions = useAllTracedSessions();
    const seasonId = joined.has(activeId) ? activeId : [...joined][0];
    const season = seasonId ? challengeById[seasonId] : undefined;

    const { days, doneCount, plannedCount } = useMemo(() => {
        const today = startOfDay(new Date());
        const start = mondayOf(today);
        const journey = season ? buildChallengeJourney(season, today) : undefined;
        const week = journey?.weeks.find((item) => item.state === 'current');

        const activeDayKeys = new Set<string>();
        for (const entry of sessions) {
            activeDayKeys.add(dayKeyFromDate(new Date(entry.completedAt)));
        }

        const cells: DayCell[] = Array.from({ length: 7 }, (_, offset) => {
            const date = addDays(start, offset);
            const node = week?.nodes.find((item) => sameDay(item.date, date));
            const rest = node ? node.kind === 'rest' : !TRAINING.has(offset);
            const key = dayKeyFromDate(date);
            const done =
                activeDayKeys.has(key) ||
                (node?.kind === 'session' && node.status === 'done');

            return {
                key,
                initial: DAY_INITIALS[offset],
                date: date.getDate(),
                today: sameDay(date, today),
                rest,
                done,
            };
        });

        return {
            days: cells,
            doneCount: cells.filter((cell) => cell.done).length,
            plannedCount: cells.filter((cell) => !cell.rest).length,
        };
    }, [season, sessions]);

    const openHistory = () => {
        void Haptics.selectionAsync();
        router.push('/(workout)/history');
    };

    return (
        <Pressable
            onPress={openHistory}
            accessibilityRole="button"
            accessibilityLabel="Ouvrir l'historique d'activité"
            style={({ pressed }) => [styles.section, pressed && styles.pressed]}
        >
            <View style={styles.header}>
                <Text style={styles.heading}>Calendrier</Text>
                <View style={styles.headerRight}>
                    <Text style={styles.tally}>
                        {doneCount}/{plannedCount}
                    </Text>
                    <MaterialCommunityIcons name="chevron-right" size={17} color="#71717A" />
                </View>
            </View>

            <View style={styles.strip}>
                {days.map((day) => (
                    <View key={day.key} style={styles.cell}>
                        <Text style={[styles.initial, day.today && styles.initialToday]}>
                            {day.initial}
                        </Text>
                        <View
                            style={[
                                styles.mark,
                                day.done && styles.markDone,
                                day.today && !day.done && styles.markToday,
                            ]}
                        >
                            {day.done ? (
                                <MaterialCommunityIcons name="check" size={15} color="#111111" />
                            ) : (
                                <Text
                                    style={[
                                        styles.date,
                                        day.rest && !day.today && styles.dateQuiet,
                                        day.today && styles.dateToday,
                                    ]}
                                >
                                    {day.date}
                                </Text>
                            )}
                        </View>
                    </View>
                ))}
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    section: {
        paddingHorizontal: 20,
        paddingTop: 14,
        paddingBottom: 18,
    },
    pressed: {
        opacity: 0.78,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 14,
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
    },
    heading: {
        color: '#FAFAFA',
        fontSize: 18,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    tally: {
        color: '#71717A',
        fontSize: 13,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    strip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.09)',
    },
    cell: {
        flex: 1,
        alignItems: 'center',
        gap: 8,
    },
    initial: {
        color: '#71717A',
        fontSize: 11,
        fontWeight: '600',
    },
    initialToday: {
        color: '#FAFAFA',
    },
    mark: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    markDone: {
        backgroundColor: COLORS.primary,
    },
    markToday: {
        borderWidth: 1.5,
        borderColor: '#FAFAFA',
    },
    date: {
        color: '#D4D4D8',
        fontSize: 13,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    dateToday: {
        color: '#FAFAFA',
        fontWeight: '800',
    },
    dateQuiet: {
        color: '#52525B',
    },
});
