import { COLORS } from '@/constants/colors';
import { programsById } from '@/features/workout/data/programs';
import {
    dayKeyFromDate,
    useAllTracedSessions,
    type TracedSession,
} from '@/features/workout/data/workoutHistory';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const WEEKDAYS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'] as const;
const MONTHS_FULL = [
    'Janvier',
    'Février',
    'Mars',
    'Avril',
    'Mai',
    'Juin',
    'Juillet',
    'Août',
    'Septembre',
    'Octobre',
    'Novembre',
    'Décembre',
] as const;
const MONTHS_SHORT = [
    'janv.',
    'févr.',
    'mars',
    'avr.',
    'mai',
    'juin',
    'juil.',
    'août',
    'sept.',
    'oct.',
    'nov.',
    'déc.',
] as const;

const pad = (value: number) => String(Math.max(0, value)).padStart(2, '0');

function formatClock(totalSeconds: number): string {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${pad(mins)}:${pad(secs)}`;
}

function startOfWeekSunday(date: Date): Date {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() - d.getDay());
    return d;
}

function formatWeekRange(start: Date): string {
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    const startLabel = `${start.getDate()} ${MONTHS_SHORT[start.getMonth()]}`;
    const endLabel = `${end.getDate()} ${MONTHS_SHORT[end.getMonth()]}`;
    return `${startLabel} – ${endLabel}`;
}

function formatEntryDate(entry: TracedSession): string {
    if (entry.recordedExact) {
        const d = new Date(entry.completedAt);
        return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
    return entry.programTitle
        ? `${entry.programTitle} · Jour ${entry.dayNumber ?? 1}`
        : `Jour ${entry.dayNumber ?? 1}`;
}

type WeekBucket = {
    key: string;
    label: string;
    totalSeconds: number;
    totalKcal: number;
    totalExercises: number;
    items: TracedSession[];
};

export default function HistoryScreen() {
    const insets = useSafeAreaInsets();
    const allSessions = useAllTracedSessions();

    const today = useMemo(() => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    }, []);

    const [cursorMonth, setCursorMonth] = useState(
        () => new Date(today.getFullYear(), today.getMonth(), 1),
    );
    const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

    const activeDayKeys = useMemo(() => {
        const set = new Set<string>();
        for (const entry of allSessions) {
            set.add(dayKeyFromDate(new Date(entry.completedAt)));
        }
        return set;
    }, [allSessions]);

    const calendarCells = useMemo(() => {
        const year = cursorMonth.getFullYear();
        const month = cursorMonth.getMonth();
        const firstWeekday = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const cells: ({ day: number; key: string; isToday: boolean; isFuture: boolean } | null)[] =
            [];

        for (let i = 0; i < firstWeekday; i += 1) {
            cells.push(null);
        }
        for (let day = 1; day <= daysInMonth; day += 1) {
            const cellDate = new Date(year, month, day);
            const key = dayKeyFromDate(cellDate);
            cells.push({
                day,
                key,
                isToday: key === dayKeyFromDate(today),
                isFuture: cellDate.getTime() > today.getTime(),
            });
        }
        while (cells.length % 7 !== 0) {
            cells.push(null);
        }
        return cells;
    }, [cursorMonth, today]);

    const weeks = useMemo<WeekBucket[]>(() => {
        const source = selectedDayKey
            ? allSessions.filter((entry) => dayKeyFromDate(new Date(entry.completedAt)) === selectedDayKey)
            : allSessions;

        const map = new Map<string, WeekBucket>();
        for (const entry of source) {
            const d = new Date(entry.completedAt);
            const start = startOfWeekSunday(d);
            const key = dayKeyFromDate(start);
            let bucket = map.get(key);
            if (!bucket) {
                bucket = {
                    key,
                    label: formatWeekRange(start),
                    totalSeconds: 0,
                    totalKcal: 0,
                    totalExercises: 0,
                    items: [],
                };
                map.set(key, bucket);
            }
            bucket.totalSeconds += entry.durationSeconds;
            bucket.totalKcal += entry.kcal;
            bucket.totalExercises += entry.exercisesCount;
            bucket.items.push(entry);
        }
        return Array.from(map.values());
    }, [allSessions, selectedDayKey]);

    const shiftMonth = (delta: number) => {
        void Haptics.selectionAsync();
        setCursorMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
    };

    const handleDayPress = (key: string, hasActivity: boolean) => {
        if (!hasActivity && selectedDayKey !== key) {
            return;
        }
        void Haptics.selectionAsync();
        setSelectedDayKey((prev) => (prev === key ? null : key));
    };

    const openWorkout = (entry: TracedSession) => {
        if (!entry.programId) {
            return;
        }
        void Haptics.selectionAsync();
        router.push({
            pathname: '/(workout)/session-detail',
            params: {
                programId: entry.programId,
                workoutId: entry.workoutId,
                day: String(entry.dayNumber ?? 1),
            },
        });
    };

    const monthTitle = `${MONTHS_FULL[cursorMonth.getMonth()]} ${cursorMonth.getFullYear()}`;

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <StatusBar barStyle="light-content" />

            <View style={styles.topBar}>
                <Pressable
                    onPress={() => {
                        void Haptics.selectionAsync();
                        router.back();
                    }}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Retour"
                    style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
                >
                    <MaterialCommunityIcons name="arrow-left" size={20} color="#FAFAFA" />
                </Pressable>
                <Text style={styles.headerTitle} accessibilityRole="header">
                    Historique
                </Text>
                <Text style={styles.headerCount}>
                    {allSessions.length} {allSessions.length > 1 ? 'séances' : 'séance'}
                </Text>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                    styles.scrollContent,
                    { paddingBottom: Math.max(insets.bottom, 20) + 16 },
                ]}
            >
                <View style={styles.calendarSection}>
                    <View style={styles.monthBar}>
                        <Pressable
                            onPress={() => shiftMonth(-1)}
                            hitSlop={10}
                            accessibilityRole="button"
                            accessibilityLabel="Mois précédent"
                            style={({ pressed }) => [styles.monthNavBtn, pressed && styles.pressed]}
                        >
                            <MaterialCommunityIcons name="chevron-left" size={20} color="#A1A1AA" />
                        </Pressable>

                        <Text style={styles.monthLabel}>{monthTitle}</Text>

                        <Pressable
                            onPress={() => shiftMonth(1)}
                            hitSlop={10}
                            accessibilityRole="button"
                            accessibilityLabel="Mois suivant"
                            style={({ pressed }) => [styles.monthNavBtn, pressed && styles.pressed]}
                        >
                            <MaterialCommunityIcons name="chevron-right" size={20} color="#A1A1AA" />
                        </Pressable>
                    </View>

                    <View style={styles.weekdaysRow}>
                        {WEEKDAYS.map((day) => (
                            <Text key={day} style={styles.weekdayLabel}>
                                {day}
                            </Text>
                        ))}
                    </View>

                    <View style={styles.daysGrid}>
                        {calendarCells.map((cell, idx) => {
                            if (!cell) {
                                return <View key={`empty-${idx}`} style={styles.dayCell} />;
                            }
                            const hasActivity = activeDayKeys.has(cell.key);
                            const isSelected = selectedDayKey === cell.key;

                            return (
                                <Pressable
                                    key={cell.key}
                                    onPress={() => handleDayPress(cell.key, hasActivity)}
                                    disabled={!hasActivity && !isSelected}
                                    style={styles.dayCell}
                                >
                                    <View
                                        style={[
                                            styles.dayBubble,
                                            hasActivity && styles.dayBubbleActive,
                                            cell.isToday && !hasActivity && styles.dayBubbleToday,
                                            isSelected && styles.dayBubbleSelected,
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.dayText,
                                                cell.isFuture && !hasActivity && styles.dayTextFuture,
                                                hasActivity && styles.dayTextActive,
                                            ]}
                                        >
                                            {cell.day}
                                        </Text>
                                    </View>
                                </Pressable>
                            );
                        })}
                    </View>
                </View>

                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Résumé hebdomadaire</Text>
                    {selectedDayKey ? (
                        <Pressable onPress={() => setSelectedDayKey(null)} hitSlop={8}>
                            <Text style={styles.clearFilter}>Tout afficher</Text>
                        </Pressable>
                    ) : null}
                </View>

                {weeks.length === 0 ? (
                    <View style={styles.emptyBlock}>
                        <Text style={styles.emptyTitle}>Aucune séance enregistrée</Text>
                        <Text style={styles.emptySub}>
                            Termine une séance pour retrouver ton suivi ici.
                        </Text>
                    </View>
                ) : (
                    weeks.map((week) => (
                        <View key={week.key} style={styles.weekBlock}>
                            <View style={styles.weekHeader}>
                                <View>
                                    <Text style={styles.weekRange}>{week.label}</Text>
                                    <Text style={styles.weekSub}>
                                        {week.items.length}{' '}
                                        {week.items.length > 1 ? 'séances' : 'séance'} ·{' '}
                                        {week.totalExercises} exercices
                                    </Text>
                                </View>

                                <View style={styles.weekTotals}>
                                    <View style={styles.inlineStat}>
                                        <MaterialCommunityIcons
                                            name="clock-outline"
                                            size={14}
                                            color="#A1A1AA"
                                        />
                                        <Text style={styles.inlineStatText}>
                                            {formatClock(week.totalSeconds)}
                                        </Text>
                                    </View>
                                    <View style={styles.inlineStat}>
                                        <MaterialCommunityIcons
                                            name="fire"
                                            size={14}
                                            color="#FB923C"
                                        />
                                        <Text style={styles.inlineStatText}>{week.totalKcal} kcal</Text>
                                    </View>
                                </View>
                            </View>

                            <View style={styles.entriesList}>
                                {week.items.map((entry, idx) => {
                                    const program = entry.programId
                                        ? programsById[entry.programId]
                                        : undefined;
                                    const thumb =
                                        program?.image ?? require('@/assets/images/workout1.jpg');
                                    const isLast = idx === week.items.length - 1;

                                    return (
                                        <Pressable
                                            key={entry.id}
                                            onPress={() => openWorkout(entry)}
                                            disabled={!entry.programId}
                                            style={({ pressed }) => [
                                                styles.entryRow,
                                                isLast && styles.entryRowLast,
                                                pressed && entry.programId && styles.pressed,
                                            ]}
                                        >
                                            <Image
                                                source={thumb}
                                                style={styles.entryThumb}
                                                contentFit="cover"
                                            />

                                            <View style={styles.entryCopy}>
                                                <Text style={styles.entryDate} numberOfLines={1}>
                                                    {formatEntryDate(entry)}
                                                </Text>
                                                <Text style={styles.entryTitle} numberOfLines={1}>
                                                    {entry.workoutTitle}
                                                </Text>
                                                <View style={styles.entryStats}>
                                                    <View style={styles.inlineStat}>
                                                        <MaterialCommunityIcons
                                                            name="clock-outline"
                                                            size={13}
                                                            color="#71717A"
                                                        />
                                                        <Text style={styles.entryStatText}>
                                                            {formatClock(entry.durationSeconds)}
                                                        </Text>
                                                    </View>
                                                    <View style={styles.inlineStat}>
                                                        <MaterialCommunityIcons
                                                            name="fire"
                                                            size={13}
                                                            color="#FB923C"
                                                        />
                                                        <Text style={styles.entryStatText}>
                                                            {entry.kcal} kcal
                                                        </Text>
                                                    </View>
                                                </View>
                                            </View>

                                            {entry.programId ? (
                                                <MaterialCommunityIcons
                                                    name="chevron-right"
                                                    size={18}
                                                    color="#52525B"
                                                />
                                            ) : null}
                                        </Pressable>
                                    );
                                })}
                            </View>
                        </View>
                    ))
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#0D0D0E',
    },
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 14,
        gap: 12,
        backgroundColor: '#0D0D0E',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.08)',
    },
    backBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: '#161619',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        flex: 1,
        color: '#FAFAFA',
        fontSize: 22,
        fontWeight: '800',
        letterSpacing: -0.4,
    },
    headerCount: {
        color: '#71717A',
        fontSize: 13,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    scrollContent: {
        paddingHorizontal: 20,
    },
    calendarSection: {
        paddingBottom: 18,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.08)',
        marginBottom: 22,
    },
    monthBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 14,
    },
    monthNavBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: '#161619',
        alignItems: 'center',
        justifyContent: 'center',
    },
    monthLabel: {
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    weekdaysRow: {
        flexDirection: 'row',
        marginBottom: 8,
    },
    weekdayLabel: {
        flex: 1,
        textAlign: 'center',
        color: '#71717A',
        fontSize: 12,
        fontWeight: '600',
    },
    daysGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    dayCell: {
        width: '14.2857%',
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dayBubble: {
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dayBubbleActive: {
        backgroundColor: COLORS.primary,
    },
    dayBubbleToday: {
        borderWidth: 1.5,
        borderColor: '#FAFAFA',
    },
    dayBubbleSelected: {
        borderWidth: 2,
        borderColor: '#FAFAFA',
    },
    dayText: {
        color: '#E4E4E7',
        fontSize: 14,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    dayTextFuture: {
        color: '#52525B',
    },
    dayTextActive: {
        color: '#111111',
        fontWeight: '800',
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        marginBottom: 14,
    },
    sectionTitle: {
        color: '#FAFAFA',
        fontSize: 18,
        fontWeight: '800',
        letterSpacing: -0.3,
    },
    clearFilter: {
        color: COLORS.primary,
        fontSize: 13,
        fontWeight: '600',
    },
    emptyBlock: {
        paddingVertical: 28,
        alignItems: 'center',
        gap: 6,
    },
    emptyTitle: {
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '700',
    },
    emptySub: {
        color: '#71717A',
        fontSize: 13,
        lineHeight: 19,
        textAlign: 'center',
        maxWidth: 250,
    },
    weekBlock: {
        marginBottom: 22,
    },
    weekHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        marginBottom: 10,
    },
    weekRange: {
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
    },
    weekSub: {
        marginTop: 2,
        color: '#71717A',
        fontSize: 12,
        fontWeight: '500',
    },
    weekTotals: {
        alignItems: 'flex-end',
        gap: 3,
    },
    inlineStat: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    inlineStatText: {
        color: '#D4D4D8',
        fontSize: 12,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    entriesList: {
        borderTopWidth: StyleSheet.hairlineWidth,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    entryRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.06)',
    },
    entryRowLast: {
        borderBottomWidth: 0,
    },
    entryThumb: {
        width: 52,
        height: 52,
        borderRadius: 10,
        backgroundColor: '#18181B',
    },
    entryCopy: {
        flex: 1,
        gap: 2,
    },
    entryDate: {
        color: '#71717A',
        fontSize: 11,
        fontWeight: '500',
        fontVariant: ['tabular-nums'],
    },
    entryTitle: {
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '700',
    },
    entryStats: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginTop: 2,
    },
    entryStatText: {
        color: '#A1A1AA',
        fontSize: 12,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    pressed: {
        opacity: 0.78,
    },
});
