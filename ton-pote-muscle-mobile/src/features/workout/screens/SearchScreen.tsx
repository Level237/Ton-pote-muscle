import { COLORS } from '@/constants/colors';
import { searchCatalog, type ApiSearchResponse } from '@/features/workout/catalogApi';
import ExerciseDetailSheet from '@/features/workout/components/ExerciseDetailSheet';
import { images } from '@/features/workout/constants/images';
import { challengeSeasons, type ChallengeSeason } from '@/features/workout/data/challenges';
import {
    exercises,
    type BodyPart,
    type ExerciseRecord,
} from '@/features/workout/data/exercises';
import { programs, type Program } from '@/features/workout/data/programs';
import {
    clearSearchHistory,
    recordSearchQuery,
    useSearchHistory,
} from '@/features/workout/data/searchHistory';
import {
    formatWorkoutClock,
    workoutPrescribedSeconds,
    workouts,
} from '@/features/workout/data/workouts';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
    FlatList,
    Keyboard,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type TargetOption = {
    id: BodyPart;
    label: string;
    image: number;
};

type TrainingTypeOption = {
    id: 'strength' | 'warmup' | 'burn' | 'equipment';
    label: string;
    icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
};

type LevelOption = {
    id: 'beginner' | 'intermediate' | 'advanced';
    label: string;
};

type DurationOption = {
    id: 'short' | 'medium' | 'long';
    label: string;
    unit: string;
};

const TARGETS: readonly TargetOption[] = [
    { id: 'full_body', label: 'Corps\ncomplet', image: images.corpscomplet },
    { id: 'abs', label: 'Abdos', image: images.abdos },
    { id: 'arms', label: 'Bras', image: images.bras },
    { id: 'glutes', label: 'Fessiers et\njambes', image: images.fessier },
    { id: 'chest', label: 'Poitrine', image: images.poitrine },
];

const TRAINING_TYPES: readonly TrainingTypeOption[] = [
    { id: 'strength', label: 'Renforcer vos muscles', icon: 'arm-flex-outline' },
    { id: 'warmup', label: 'Échauffement', icon: 'human-handsup' },
    { id: 'burn', label: 'Brûle-graisses', icon: 'fire' },
    { id: 'equipment', label: 'Avec équipement', icon: 'dumbbell' },
];

const LEVELS: readonly LevelOption[] = [
    { id: 'beginner', label: 'Débutant' },
    { id: 'intermediate', label: 'Intermédiaire' },
    { id: 'advanced', label: 'Avancé' },
];

const DURATIONS: readonly DurationOption[] = [
    { id: 'short', label: '≤ 10', unit: 'min' },
    { id: 'medium', label: '11–20', unit: 'min' },
    { id: 'long', label: '21–30', unit: 'min' },
];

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

type ActiveFilter =
    | { kind: 'target'; id: BodyPart; label: string }
    | { kind: 'type'; id: TrainingTypeOption['id']; label: string }
    | { kind: 'level'; id: LevelOption['id']; label: string }
    | { kind: 'duration'; id: DurationOption['id']; label: string };

export default function SearchScreen() {
    const insets = useSafeAreaInsets();
    const searchHistory = useSearchHistory();

    const [query, setQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState<ActiveFilter | null>(null);
    const [selectedExercise, setSelectedExercise] = useState<ExerciseRecord | null>(null);
    const [, setRemoteResults] = useState<ApiSearchResponse | null>(null);

    const hasSearchOrFilter = query.trim().length > 0 || activeFilter !== null;

    useEffect(() => {
        const clean = query.trim();
        if (clean.length < 2) {
            setRemoteResults(null);
            return;
        }
        const controller = new AbortController();
        const timer = setTimeout(() => {
            void searchCatalog(clean, controller.signal)
                .then((res) => setRemoteResults(res))
                .catch(() => undefined);
        }, 250);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query]);

    const results = useMemo(() => {
        if (!hasSearchOrFilter) {
            return {
                programs: [] as Program[],
                challenges: [] as ChallengeSeason[],
                exercises: [] as ExerciseRecord[],
            };
        }

        const q = query.trim().toLowerCase();

        const filteredExercises = exercises.filter((ex) => {
            if (q) {
                const hay = `${ex.title} ${ex.description}`.toLowerCase();
                if (!hay.includes(q)) {
                    return false;
                }
            }
            if (!activeFilter) {
                return true;
            }
            if (activeFilter.kind === 'target') {
                if (activeFilter.id === 'glutes') {
                    return ex.bodyParts.includes('glutes') || ex.bodyParts.includes('legs');
                }
                return ex.bodyParts.includes(activeFilter.id);
            }
            if (activeFilter.kind === 'type') {
                if (activeFilter.id === 'strength') {
                    return ex.kind === 'reps';
                }
                if (activeFilter.id === 'warmup') {
                    return ex.kind === 'hold' || ex.slug.includes('cobra') || ex.slug.includes('posture');
                }
                if (activeFilter.id === 'burn') {
                    return ex.kind === 'cardio';
                }
                if (activeFilter.id === 'equipment') {
                    return ex.equipment.some((eq) => eq !== 'bodyweight');
                }
            }
            return true;
        });

        const filteredPrograms = programs.filter((prog) => {
            if (q) {
                const hay = `${prog.title} ${prog.description}`.toLowerCase();
                if (!hay.includes(q)) {
                    return false;
                }
            }
            if (!activeFilter) {
                return true;
            }
            if (activeFilter.kind === 'level') {
                if (activeFilter.id === 'beginner') return prog.id === 'reprise';
                if (activeFilter.id === 'intermediate') return prog.id === 'full-body';
                if (activeFilter.id === 'advanced') return prog.id === 'bas-du-corps';
            }
            if (activeFilter.kind === 'duration') {
                const firstId = prog.schedule.find((s) => s.workoutId)?.workoutId;
                const w = workouts.find((item) => item.id === firstId);
                const mins = w ? Math.round(workoutPrescribedSeconds(w) / 60) : 15;
                if (activeFilter.id === 'short') return mins <= 10;
                if (activeFilter.id === 'medium') return mins >= 11 && mins <= 20;
                if (activeFilter.id === 'long') return mins >= 21;
            }
            if (activeFilter.kind === 'target' || activeFilter.kind === 'type') {
                return q.length > 0;
            }
            return true;
        });

        const filteredChallenges = challengeSeasons.filter((season) => {
            if (activeFilter && activeFilter.kind !== 'level') {
                return q.length > 0;
            }
            if (q) {
                const hay = `${season.title} ${season.description} ${season.palier}`.toLowerCase();
                if (!hay.includes(q)) {
                    return false;
                }
            }
            if (activeFilter?.kind === 'level') {
                if (activeFilter.id === 'beginner') return season.palier === 'Base';
                if (activeFilter.id === 'intermediate') return season.palier === 'Relève';
                if (activeFilter.id === 'advanced') return season.palier === 'Cime';
            }
            return true;
        });

        return {
            programs: filteredPrograms,
            challenges: filteredChallenges,
            exercises: filteredExercises,
        };
    }, [activeFilter, hasSearchOrFilter, query]);

    const commitSearch = (text: string) => {
        const clean = text.trim();
        if (clean.length >= 2) {
            recordSearchQuery(clean);
        }
        Keyboard.dismiss();
    };

    const applyHistoryItem = (term: string) => {
        void Haptics.selectionAsync();
        setActiveFilter(null);
        setQuery(term);
        recordSearchQuery(term);
    };

    const selectFilter = (filter: ActiveFilter) => {
        void Haptics.selectionAsync();
        Keyboard.dismiss();
        setActiveFilter(filter);
    };

    const openProgram = (prog: Program) => {
        if (query.trim().length >= 2) {
            recordSearchQuery(query);
        }
        void Haptics.selectionAsync();
        router.push({
            pathname: '/(workout)/challenge-detail',
            params: { id: prog.id, kind: 'program', title: prog.title },
        });
    };

    const openChallenge = (season: ChallengeSeason) => {
        if (query.trim().length >= 2) {
            recordSearchQuery(query);
        }
        void Haptics.selectionAsync();
        router.push({
            pathname: '/(workout)/challenge-detail',
            params: { id: season.id, kind: 'challenge', title: season.title },
        });
    };

    const openExercise = (ex: ExerciseRecord) => {
        if (query.trim().length >= 2) {
            recordSearchQuery(query);
        }
        void Haptics.selectionAsync();
        setSelectedExercise(ex);
    };

    const totalResults =
        results.programs.length + results.challenges.length + results.exercises.length;

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <StatusBar barStyle="light-content" />

            {/* Barre de recherche fixe */}
            <View style={styles.searchHeader}>
                <View style={styles.inputWrap}>
                    <MaterialCommunityIcons name="magnify" size={18} color="#71717A" />
                    <TextInput
                        value={query}
                        onChangeText={setQuery}
                        onSubmitEditing={() => commitSearch(query)}
                        placeholder="Rechercher exercices, programmes..."
                        placeholderTextColor="#71717A"
                        returnKeyType="search"
                        autoFocus
                        style={styles.input}
                    />
                    {query.length > 0 ? (
                        <Pressable
                            onPress={() => {
                                void Haptics.selectionAsync();
                                setQuery('');
                            }}
                            hitSlop={8}
                        >
                            <MaterialCommunityIcons name="close-circle" size={17} color="#71717A" />
                        </Pressable>
                    ) : null}
                </View>

                <Pressable
                    onPress={() => {
                        void Haptics.selectionAsync();
                        Keyboard.dismiss();
                        router.back();
                    }}
                    hitSlop={8}
                    style={({ pressed }) => [styles.cancelBtn, pressed && styles.pressed]}
                >
                    <Text style={styles.cancelText}>Annuler</Text>
                </Pressable>
            </View>

            <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                    styles.scrollContent,
                    { paddingBottom: Math.max(insets.bottom, 20) + 20 },
                ]}
            >
                {!hasSearchOrFilter ? (
                    <>
                        {/* 1. Historique de recherche */}
                        {searchHistory.length > 0 ? (
                            <View style={styles.section}>
                                <View style={[styles.sectionHeader, styles.padded]}>
                                    <Text style={styles.sectionTitle}>Historique de recherche</Text>
                                    <Pressable
                                        onPress={() => {
                                            void Haptics.selectionAsync();
                                            clearSearchHistory();
                                        }}
                                        hitSlop={8}
                                    >
                                        <Text style={styles.clearAction}>Effacer</Text>
                                    </Pressable>
                                </View>

                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    contentContainerStyle={styles.historyRow}
                                >
                                    {searchHistory.map((term) => (
                                        <Pressable
                                            key={term}
                                            onPress={() => applyHistoryItem(term)}
                                            style={({ pressed }) => [
                                                styles.historyChip,
                                                pressed && styles.pressed,
                                            ]}
                                        >
                                            <MaterialCommunityIcons
                                                name="history"
                                                size={14}
                                                color="#71717A"
                                            />
                                            <Text style={styles.historyText}>{term}</Text>
                                        </Pressable>
                                    ))}
                                </ScrollView>
                            </View>
                        ) : null}

                        {/* 2. Carrousel horizontal Exercices ciblés */}
                        <View style={styles.section}>
                            <Text style={[styles.sectionTitle, styles.padded, styles.sectionGap]}>
                                Exercices ciblés
                            </Text>
                            <FlatList
                                data={TARGETS}
                                keyExtractor={(item) => item.id}
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.targetsList}
                                renderItem={({ item }) => (
                                    <Pressable
                                        onPress={() =>
                                            selectFilter({
                                                kind: 'target',
                                                id: item.id,
                                                label: item.label.replace('\n', ' '),
                                            })
                                        }
                                        style={({ pressed }) => [
                                            styles.targetItem,
                                            pressed && styles.pressed,
                                        ]}
                                    >
                                        <View style={styles.targetAvatar}>
                                            <Image
                                                source={item.image}
                                                style={styles.targetImg}
                                                contentFit="cover"
                                            />
                                        </View>
                                        <Text style={styles.targetLabel} numberOfLines={2}>
                                            {item.label}
                                        </Text>
                                    </Pressable>
                                )}
                            />
                        </View>

                        {/* 3. Type d'entraînement */}
                        <View style={[styles.section, styles.padded]}>
                            <Text style={[styles.sectionTitle, styles.sectionGap]}>
                                Type d’entraînement
                            </Text>
                            <View style={styles.typeGrid}>
                                {TRAINING_TYPES.map((item) => (
                                    <Pressable
                                        key={item.id}
                                        onPress={() =>
                                            selectFilter({
                                                kind: 'type',
                                                id: item.id,
                                                label: item.label,
                                            })
                                        }
                                        style={({ pressed }) => [
                                            styles.typeCard,
                                            pressed && styles.pressed,
                                        ]}
                                    >
                                        <Text style={styles.typeLabel} numberOfLines={2}>
                                            {item.label}
                                        </Text>
                                        <MaterialCommunityIcons
                                            name={item.icon}
                                            size={22}
                                            color="#D4D4D8"
                                        />
                                    </Pressable>
                                ))}
                            </View>
                        </View>

                        {/* 4. Niveau */}
                        <View style={[styles.section, styles.padded]}>
                            <Text style={[styles.sectionKicker, styles.sectionGap]}>NIVEAU</Text>
                            <View style={styles.levelRow}>
                                {LEVELS.map((lvl) => (
                                    <Pressable
                                        key={lvl.id}
                                        onPress={() =>
                                            selectFilter({
                                                kind: 'level',
                                                id: lvl.id,
                                                label: lvl.label,
                                            })
                                        }
                                        style={({ pressed }) => [
                                            styles.levelPill,
                                            pressed && styles.pressed,
                                        ]}
                                    >
                                        <Text style={styles.levelText}>{lvl.label}</Text>
                                    </Pressable>
                                ))}
                            </View>
                        </View>

                        {/* 5. Durée */}
                        <View style={[styles.section, styles.padded]}>
                            <Text style={[styles.sectionTitle, styles.sectionGap]}>Durée</Text>
                            <View style={styles.durationRow}>
                                {DURATIONS.map((dur) => (
                                    <Pressable
                                        key={dur.id}
                                        onPress={() =>
                                            selectFilter({
                                                kind: 'duration',
                                                id: dur.id,
                                                label: `${dur.label} ${dur.unit}`,
                                            })
                                        }
                                        style={({ pressed }) => [
                                            styles.durationCard,
                                            pressed && styles.pressed,
                                        ]}
                                    >
                                        <Text style={styles.durationValue}>{dur.label}</Text>
                                        <Text style={styles.durationUnit}>{dur.unit}</Text>
                                    </Pressable>
                                ))}
                            </View>
                        </View>
                    </>
                ) : (
                    <View style={styles.padded}>
                        {activeFilter ? (
                            <View style={styles.activeFilterBar}>
                                <Pressable
                                    onPress={() => {
                                        void Haptics.selectionAsync();
                                        setActiveFilter(null);
                                    }}
                                    style={styles.activeFilterChip}
                                >
                                    <Text style={styles.activeFilterText}>
                                        {activeFilter.label}
                                    </Text>
                                    <MaterialCommunityIcons
                                        name="close"
                                        size={14}
                                        color="#111111"
                                    />
                                </Pressable>
                                <Text style={styles.resultsCount}>
                                    {totalResults} {totalResults > 1 ? 'résultats' : 'résultat'}
                                </Text>
                            </View>
                        ) : null}

                        {totalResults === 0 ? (
                            <View style={styles.emptyWrap}>
                                <Text style={styles.emptyTitle}>Aucun résultat</Text>
                                <Text style={styles.emptySub}>
                                    Essaie un autre mot-clé ou retire le filtre actif.
                                </Text>
                            </View>
                        ) : (
                            <>
                                {results.programs.length > 0 ? (
                                    <View style={styles.resultSection}>
                                        <Text style={styles.resultHeading}>Programmes</Text>
                                        {results.programs.map((prog) => {
                                            const firstId = prog.schedule.find((s) => s.workoutId)?.workoutId;
                                            const w = workouts.find((item) => item.id === firstId);
                                            const clock = w
                                                ? formatWorkoutClock(workoutPrescribedSeconds(w))
                                                : '';
                                            return (
                                                <Pressable
                                                    key={prog.id}
                                                    onPress={() => openProgram(prog)}
                                                    style={({ pressed }) => [
                                                        styles.resultRow,
                                                        pressed && styles.pressed,
                                                    ]}
                                                >
                                                    <Image
                                                        source={prog.image ?? images.hero}
                                                        style={styles.resultThumb}
                                                        contentFit="cover"
                                                    />
                                                    <View style={styles.resultCopy}>
                                                        <Text style={styles.resultTitle}>
                                                            {prog.title}
                                                        </Text>
                                                        <Text style={styles.resultMeta} numberOfLines={1}>
                                                            Programme{clock ? ` · ${clock}` : ''}
                                                        </Text>
                                                    </View>
                                                    <MaterialCommunityIcons
                                                        name="chevron-right"
                                                        size={18}
                                                        color="#52525B"
                                                    />
                                                </Pressable>
                                            );
                                        })}
                                    </View>
                                ) : null}

                                {results.challenges.length > 0 ? (
                                    <View style={styles.resultSection}>
                                        <Text style={styles.resultHeading}>Défis</Text>
                                        {results.challenges.map((season) => (
                                            <Pressable
                                                key={season.id}
                                                onPress={() => openChallenge(season)}
                                                style={({ pressed }) => [
                                                    styles.resultRow,
                                                    pressed && styles.pressed,
                                                ]}
                                            >
                                                <Image
                                                    source={season.image}
                                                    style={styles.resultThumb}
                                                    contentFit="cover"
                                                />
                                                <View style={styles.resultCopy}>
                                                    <Text style={styles.resultTitle}>
                                                        {season.title}
                                                    </Text>
                                                    <Text style={styles.resultMeta}>
                                                        Défi · Palier {season.palier}
                                                    </Text>
                                                </View>
                                                <MaterialCommunityIcons
                                                    name="chevron-right"
                                                    size={18}
                                                    color="#52525B"
                                                />
                                            </Pressable>
                                        ))}
                                    </View>
                                ) : null}

                                {results.exercises.length > 0 ? (
                                    <View style={styles.resultSection}>
                                        <Text style={styles.resultHeading}>Exercices</Text>
                                        {results.exercises.map((ex) => (
                                            <Pressable
                                                key={ex.slug}
                                                onPress={() => openExercise(ex)}
                                                style={({ pressed }) => [
                                                    styles.resultRow,
                                                    pressed && styles.pressed,
                                                ]}
                                            >
                                                <View style={styles.exerciseBadge}>
                                                    <MaterialCommunityIcons
                                                        name="dumbbell"
                                                        size={18}
                                                        color="#A1A1AA"
                                                    />
                                                </View>
                                                <View style={styles.resultCopy}>
                                                    <Text style={styles.resultTitle}>
                                                        {ex.title}
                                                    </Text>
                                                    <Text style={styles.resultMeta} numberOfLines={1}>
                                                        {ex.bodyParts
                                                            .slice(0, 2)
                                                            .map((p) => PART_LABEL[p])
                                                            .join(' · ')}
                                                    </Text>
                                                </View>
                                                <MaterialCommunityIcons
                                                    name="chevron-right"
                                                    size={18}
                                                    color="#52525B"
                                                />
                                            </Pressable>
                                        ))}
                                    </View>
                                ) : null}
                            </>
                        )}
                    </View>
                )}
            </ScrollView>

            <ExerciseDetailSheet
                exercise={selectedExercise}
                item={
                    selectedExercise
                        ? {
                              exerciseSlug: selectedExercise.slug,
                              sets: 3,
                              reps: selectedExercise.kind === 'reps' ? 12 : undefined,
                              durationSeconds:
                                  selectedExercise.kind !== 'reps' ? 30 : undefined,
                              restSeconds: 30,
                          }
                        : null
                }
                onClose={() => setSelectedExercise(null)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#0D0D0E',
    },
    searchHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 12,
        gap: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.08)',
    },
    inputWrap: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#161619',
        paddingHorizontal: 14,
    },
    input: {
        flex: 1,
        color: '#FAFAFA',
        fontSize: 14,
        fontWeight: '500',
    },
    cancelBtn: {
        paddingVertical: 6,
    },
    cancelText: {
        color: COLORS.primary,
        fontSize: 14,
        fontWeight: '700',
    },
    scrollContent: {
        paddingTop: 18,
    },
    padded: {
        paddingHorizontal: 20,
    },
    section: {
        marginBottom: 26,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    sectionTitle: {
        color: '#FAFAFA',
        fontSize: 18,
        fontWeight: '800',
        letterSpacing: -0.3,
    },
    sectionKicker: {
        color: '#71717A',
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 0.9,
    },
    sectionGap: {
        marginBottom: 14,
    },
    clearAction: {
        color: '#71717A',
        fontSize: 13,
        fontWeight: '600',
    },
    historyRow: {
        paddingHorizontal: 20,
        gap: 8,
    },
    historyChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 999,
        backgroundColor: '#161619',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    historyText: {
        color: '#E4E4E7',
        fontSize: 13,
        fontWeight: '600',
    },
    targetsList: {
        paddingHorizontal: 20,
        gap: 16,
    },
    targetItem: {
        width: 72,
        alignItems: 'center',
        gap: 8,
    },
    targetAvatar: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#18181B',
        overflow: 'hidden',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    targetImg: {
        width: '100%',
        height: '100%',
    },
    targetLabel: {
        color: '#D4D4D8',
        fontSize: 12,
        fontWeight: '600',
        textAlign: 'center',
        lineHeight: 16,
    },
    typeGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    typeCard: {
        width: '48.4%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        backgroundColor: '#141416',
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 16,
        minHeight: 72,
    },
    typeLabel: {
        flex: 1,
        color: '#FAFAFA',
        fontSize: 14,
        fontWeight: '700',
        lineHeight: 19,
    },
    levelRow: {
        flexDirection: 'row',
        gap: 10,
    },
    levelPill: {
        flex: 1,
        height: 44,
        borderRadius: 12,
        backgroundColor: '#141416',
        alignItems: 'center',
        justifyContent: 'center',
    },
    levelText: {
        color: '#E4E4E7',
        fontSize: 13,
        fontWeight: '700',
    },
    durationRow: {
        flexDirection: 'row',
        gap: 10,
    },
    durationCard: {
        flex: 1,
        backgroundColor: '#141416',
        borderRadius: 14,
        paddingVertical: 14,
        paddingHorizontal: 14,
        gap: 2,
    },
    durationValue: {
        color: '#FAFAFA',
        fontSize: 16,
        fontWeight: '800',
        fontVariant: ['tabular-nums'],
    },
    durationUnit: {
        color: '#71717A',
        fontSize: 12,
        fontWeight: '500',
    },
    activeFilterBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 18,
    },
    activeFilterChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: COLORS.primary,
    },
    activeFilterText: {
        color: '#111111',
        fontSize: 12,
        fontWeight: '800',
    },
    resultsCount: {
        color: '#71717A',
        fontSize: 12,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    resultSection: {
        marginBottom: 24,
    },
    resultHeading: {
        color: '#71717A',
        fontSize: 12,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.8,
        marginBottom: 8,
    },
    resultRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 11,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.07)',
    },
    resultThumb: {
        width: 48,
        height: 48,
        borderRadius: 10,
        backgroundColor: '#18181B',
    },
    exerciseBadge: {
        width: 48,
        height: 48,
        borderRadius: 10,
        backgroundColor: '#161619',
        alignItems: 'center',
        justifyContent: 'center',
    },
    resultCopy: {
        flex: 1,
        gap: 2,
    },
    resultTitle: {
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '600',
    },
    resultMeta: {
        color: '#71717A',
        fontSize: 12,
        fontWeight: '500',
    },
    emptyWrap: {
        paddingVertical: 40,
        alignItems: 'center',
        gap: 6,
    },
    emptyTitle: {
        color: '#FAFAFA',
        fontSize: 16,
        fontWeight: '700',
    },
    emptySub: {
        color: '#71717A',
        fontSize: 13,
        textAlign: 'center',
    },
    pressed: {
        opacity: 0.78,
    },
});
