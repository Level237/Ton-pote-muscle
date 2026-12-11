import { COLORS } from '@/constants/colors';
import ExerciseDetailSheet from '@/features/workout/components/ExerciseDetailSheet';
import GradientScrim from '@/features/workout/components/GradientScrim';
import SessionExerciseRow from '@/features/workout/components/SessionExerciseRow';
import { challengeById } from '@/features/workout/data/challenges';
import {
    exercisesBySlug,
    type BodyPart,
    type Equipment,
    type ExerciseRecord,
} from '@/features/workout/data/exercises';
import { programsById } from '@/features/workout/data/programs';
import {
    formatWorkoutClock,
    workoutEstimatedKcal,
    workoutPrescribedSeconds,
    workoutsById,
    type WorkoutItem,
} from '@/features/workout/data/workouts';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
    Dimensions,
    FlatList,
    Platform,
    Pressable,
    StatusBar,
    StyleSheet,
    Text,
    View,
    type ListRenderItemInfo,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { height: SCREEN_H } = Dimensions.get('window');
const HERO_H = Math.min(Math.max(Math.round(SCREEN_H * 0.41), 300), 380);
const FALLBACK_HERO = require('@/assets/images/workout1.jpg');

const PART_LABEL: Record<BodyPart, string> = {
    chest: 'Poitrine',
    back: 'Dos',
    shoulders: 'Épaules',
    arms: 'Bras',
    abs: 'Abdos',
    legs: 'Jambes',
    glutes: 'Fessiers',
    full_body: 'Corps complet',
};

const EQUIPMENT_LABEL: Record<Equipment, string> = {
    bodyweight: 'Poids du corps',
    dumbbells: 'Haltères',
    kettlebell: 'Kettlebell',
    band: 'Élastique',
    bench: 'Banc',
};

const SessionDetailScreen = () => {
    const insets = useSafeAreaInsets();
    const { programId, workoutId, day, challengeId } = useLocalSearchParams<{
        programId: string;
        workoutId: string;
        day: string;
        challengeId?: string;
    }>();

    const program = programId ? programsById[programId] : undefined;
    const workout = workoutId ? workoutsById[workoutId] : undefined;
    const season = challengeId ? challengeById[challengeId] : undefined;
    const dayNumber = Number(day) || 1;

    const [selected, setSelected] = useState<{ exercise: ExerciseRecord; item: WorkoutItem } | null>(null);

    const { equipmentList, muscleList, totalSets, seconds, kcal } = useMemo(() => {
        if (!workout) {
            return {
                equipmentList: [] as string[],
                muscleList: [] as string[],
                totalSets: 0,
                seconds: 0,
                kcal: 0,
            };
        }
        const eq = new Set<Equipment>();
        const parts = new Set<BodyPart>();
        let sets = 0;

        workout.items.forEach((entry) => {
            sets += entry.sets;
            const ex = exercisesBySlug[entry.exerciseSlug];
            if (!ex) {
                return;
            }
            ex.equipment.forEach((e) => eq.add(e));
            if (ex.bodyParts[0]) {
                parts.add(ex.bodyParts[0]);
            }
        });

        const nonBodyweight = Array.from(eq).filter((e) => e !== 'bodyweight');
        const eqLabels =
            nonBodyweight.length > 0
                ? nonBodyweight.map((e) => EQUIPMENT_LABEL[e])
                : ['Aucun matériel'];

        return {
            equipmentList: eqLabels,
            muscleList: Array.from(parts)
                .slice(0, 3)
                .map((p) => PART_LABEL[p]),
            totalSets: sets,
            seconds: workoutPrescribedSeconds(workout),
            kcal: workoutEstimatedKcal(workout),
        };
    }, [workout]);

    const handleSelectExercise = useCallback((entry: WorkoutItem) => {
        const exercise = exercisesBySlug[entry.exerciseSlug];
        if (!exercise) {
            return;
        }
        setSelected({ exercise, item: entry });
    }, []);

    const handleCloseSheet = useCallback(() => {
        setSelected(null);
    }, []);

    const totalItems = workout?.items.length ?? 0;

    const keyExtractor = useCallback(
        (item: WorkoutItem, index: number) => `${item.exerciseSlug}-${index}`,
        [],
    );

    const renderItem = useCallback(
        ({ item, index }: ListRenderItemInfo<WorkoutItem>) => (
            <View style={styles.rowWrap}>
                <SessionExerciseRow
                    index={index}
                    item={item}
                    isLast={index === totalItems - 1}
                    onSelect={handleSelectExercise}
                />
            </View>
        ),
        [handleSelectExercise, totalItems],
    );

    const heroSource = season?.image || program?.image || FALLBACK_HERO;
    const contextLabel = season
        ? `${season.title} · Jour ${dayNumber}`
        : program
          ? `${program.title} · Jour ${dayNumber}`
          : 'Séance ciblée';

    const listHeader = useMemo(() => {
        if (!workout) {
            return null;
        }
        return (
            <>
                <View style={[styles.hero, { height: HERO_H }]}>
                    <Image
                        source={heroSource}
                        style={StyleSheet.absoluteFill}
                        contentFit="cover"
                        cachePolicy="memory-disk"
                    />
                    <GradientScrim rgb="13,13,14" direction="top" heightPercent="34%" maxAlpha={0.62} />
                    <GradientScrim rgb="13,13,14" direction="bottom" heightPercent="74%" />

                    <View style={[styles.topBar, { paddingTop: insets.top + 10 }]}>
                        <Pressable
                            onPress={() => router.back()}
                            hitSlop={12}
                            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
                        >
                            <MaterialCommunityIcons name="arrow-left" size={20} color="#FAFAFA" />
                        </Pressable>
                    </View>

                    <View style={styles.heroCopy}>
                        <Text style={styles.context} numberOfLines={1}>
                            {contextLabel}
                        </Text>
                        <Text style={styles.title}>{workout.title}</Text>
                    </View>
                </View>

                <View style={styles.content}>
                    <View style={styles.metricsRow}>
                        <View style={styles.metricItem}>
                            <MaterialCommunityIcons name="clock-outline" size={17} color="#A1A1AA" />
                            <Text style={styles.metricText}>{formatWorkoutClock(seconds)}</Text>
                        </View>

                        <View style={styles.metricItem}>
                            <MaterialCommunityIcons name="layers-triple-outline" size={17} color="#A1A1AA" />
                            <Text style={styles.metricText}>{totalSets} séries</Text>
                        </View>

                        <View style={styles.metricItem}>
                            <MaterialCommunityIcons name="fire" size={17} color="#FB923C" />
                            <Text style={styles.metricText}>{kcal} kcal</Text>
                        </View>
                    </View>

                    <View style={styles.metaList}>
                        <View style={styles.metaRow}>
                            <Text style={styles.metaKey}>Matériel</Text>
                            <Text style={styles.metaVal} numberOfLines={1}>
                                {equipmentList.join(', ')}
                            </Text>
                        </View>
                        <View style={[styles.metaRow, !season && styles.metaRowLast]}>
                            <Text style={styles.metaKey}>Zones ciblées</Text>
                            <Text style={styles.metaVal} numberOfLines={1}>
                                {muscleList.join(', ')}
                            </Text>
                        </View>
                        {season ? (
                            <View style={[styles.metaRow, styles.metaRowLast]}>
                                <Text style={styles.metaKey}>Validation</Text>
                                <Text style={styles.metaVal}>Live ≥ 60 % · ≤ 30 % skip</Text>
                            </View>
                        ) : null}
                    </View>

                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Déroulé</Text>
                        <Text style={styles.sectionCount}>{workout.items.length} exercices</Text>
                    </View>
                </View>
            </>
        );
    }, [
        contextLabel,
        equipmentList,
        heroSource,
        insets.top,
        kcal,
        muscleList,
        season,
        seconds,
        totalSets,
        workout,
    ]);

    if (!workout) {
        return (
            <View style={[styles.fallback, { paddingTop: insets.top + 16 }]}>
                <StatusBar barStyle="light-content" />
                <Pressable onPress={() => router.back()} style={styles.backBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={20} color="#F4F4F5" />
                </Pressable>
                <Text style={styles.fallbackText}>Séance introuvable.</Text>
            </View>
        );
    }

    const openPlayer = (startIndex = 0) => {
        router.push({
            pathname: '/(workout)/exercise-player',
            params: {
                programId: program?.id ?? '',
                workoutId: workout.id,
                day: String(dayNumber),
                index: String(startIndex),
            },
        });
    };

    return (
        <View style={styles.root}>
            <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

            <FlatList
                data={workout.items}
                keyExtractor={keyExtractor}
                renderItem={renderItem}
                ListHeaderComponent={listHeader}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 104 }]}
                initialNumToRender={10}
                maxToRenderPerBatch={8}
                windowSize={5}
                removeClippedSubviews={Platform.OS === 'android'}
            />

            <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 14) }]}>
                <Pressable
                    onPress={() => openPlayer(0)}
                    style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
                >
                    <Text style={styles.ctaLabel}>Commencer la séance</Text>
                    <MaterialCommunityIcons name="arrow-right" size={20} color="#111111" />
                </Pressable>
            </View>

            {selected ? (
                <ExerciseDetailSheet
                    exercise={selected.exercise}
                    item={selected.item}
                    onClose={handleCloseSheet}
                />
            ) : null}
        </View>
    );
};

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#0D0D0E',
    },
    fallback: {
        flex: 1,
        backgroundColor: '#0D0D0E',
        paddingHorizontal: 20,
    },
    fallbackText: {
        marginTop: 48,
        color: '#A1A1AA',
        fontSize: 15,
    },
    scroll: {
        flexGrow: 1,
    },
    rowWrap: {
        paddingHorizontal: 20,
    },
    hero: {
        width: '100%',
        backgroundColor: '#141416',
        justifyContent: 'space-between',
        overflow: 'hidden',
    },
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        zIndex: 4,
    },
    backBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: 'rgba(13,13,14,0.52)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    heroCopy: {
        paddingHorizontal: 20,
        paddingBottom: 20,
        zIndex: 4,
    },
    context: {
        color: '#D4D4D8',
        fontSize: 13,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
        marginBottom: 6,
    },
    title: {
        color: '#FAFAFA',
        fontSize: 30,
        lineHeight: 34,
        fontWeight: '800',
        letterSpacing: -0.7,
    },
    content: {
        paddingHorizontal: 20,
        paddingTop: 2,
    },
    metricsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 14,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
        marginBottom: 16,
    },
    metricItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    metricText: {
        color: '#FAFAFA',
        fontSize: 14,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
    },
    metaList: {
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.08)',
        marginBottom: 24,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 13,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.06)',
        gap: 12,
    },
    metaRowLast: {
        borderBottomWidth: 0,
    },
    metaKey: {
        color: '#71717A',
        fontSize: 13,
        fontWeight: '500',
    },
    metaVal: {
        flex: 1,
        color: '#E4E4E7',
        fontSize: 13,
        fontWeight: '600',
        textAlign: 'right',
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    sectionTitle: {
        color: '#FAFAFA',
        fontSize: 17,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    sectionCount: {
        color: '#71717A',
        fontSize: 12,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    footer: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: 20,
        paddingTop: 12,
        backgroundColor: '#0D0D0E',
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(255,255,255,0.08)',
    },
    cta: {
        minHeight: 52,
        borderRadius: 14,
        backgroundColor: COLORS.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    ctaPressed: {
        opacity: 0.9,
        transform: [{ scale: 0.99 }],
    },
    ctaLabel: {
        color: '#111111',
        fontSize: 16,
        fontWeight: '800',
    },
    pressed: {
        opacity: 0.78,
    },
});

export default SessionDetailScreen;
