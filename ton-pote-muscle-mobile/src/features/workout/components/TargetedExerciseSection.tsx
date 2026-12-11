import { COLORS } from '@/constants/colors';
import {
    targetedCategories,
    type TargetedCategory,
    type TargetedWorkout,
} from '@/features/workout/data/targetedWorkouts';
import { workoutPrescribedSeconds } from '@/features/workout/data/workouts';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    FlatList,
    NativeScrollEvent,
    NativeSyntheticEvent,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
    useWindowDimensions,
    type ViewToken,
} from 'react-native';

const COLUMN_GAP = 16;

const TargetedExerciseSection = () => {
    const { width } = useWindowDimensions();
    const columnWidth = Math.round(width - 52);
    const snapStep = columnWidth + COLUMN_GAP;

    const listRef = useRef<FlatList<TargetedCategory>>(null);
    const chipsScrollRef = useRef<ScrollView>(null);
    const chipLayouts = useRef<Record<number, { x: number; width: number }>>({});
    const [activeIndex, setActiveIndex] = useState(0);

    const scrollChipIntoView = useCallback(
        (index: number) => {
            const layout = chipLayouts.current[index];
            if (!layout) {
                return;
            }
            const targetX = Math.max(0, layout.x - (width - layout.width) / 2);
            chipsScrollRef.current?.scrollTo({ x: targetX, animated: true });
        },
        [width],
    );

    useEffect(() => {
        scrollChipIntoView(activeIndex);
    }, [activeIndex, scrollChipIntoView]);

    const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 55 }).current;
    const onViewableItemsChanged = useRef(
        ({ viewableItems }: { viewableItems: ViewToken<TargetedCategory>[] }) => {
            const first = viewableItems[0];
            if (first && typeof first.index === 'number') {
                setActiveIndex(first.index);
            }
        },
    ).current;

    const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        const offsetX = e.nativeEvent.contentOffset.x;
        const idx = Math.max(
            0,
            Math.min(targetedCategories.length - 1, Math.round(offsetX / snapStep)),
        );
        setActiveIndex(idx);
    };

    const selectCategory = (index: number) => {
        void Haptics.selectionAsync();
        setActiveIndex(index);
        scrollChipIntoView(index);
        listRef.current?.scrollToIndex({
            index,
            animated: true,
        });
    };

    const openTargetedWorkout = (workout: TargetedWorkout) => {
        void Haptics.selectionAsync();
        router.push({
            pathname: '/(workout)/session-detail',
            params: {
                programId: '',
                workoutId: workout.id,
                day: '1',
            },
        });
    };

    const renderCategoryColumn = ({ item }: { item: TargetedCategory }) => (
        <View style={[styles.column, { width: columnWidth, marginRight: COLUMN_GAP }]}>
            {item.workouts.map((workout, idx) => {
                const mins = Math.max(1, Math.round(workoutPrescribedSeconds(workout) / 60));
                const isLast = idx === item.workouts.length - 1;

                return (
                    <Pressable
                        key={workout.id}
                        onPress={() => openTargetedWorkout(workout)}
                        style={({ pressed }) => [
                            styles.workoutRow,
                            isLast && styles.workoutRowLast,
                            pressed && styles.pressed,
                        ]}
                    >
                        <Image
                            source={workout.image}
                            style={styles.thumb}
                            contentFit="cover"
                        />

                        <View style={styles.copy}>
                            <Text style={styles.workoutTitle} numberOfLines={1}>
                                {workout.title}
                            </Text>
                            <Text style={styles.workoutMeta}>
                                {mins} min · {workout.items.length} exercices
                            </Text>
                            <View style={styles.boltsRow}>
                                {[1, 2, 3].map((bolt) => (
                                    <MaterialCommunityIcons
                                        key={bolt}
                                        name="lightning-bolt"
                                        size={15}
                                        color={bolt <= workout.level ? COLORS.primary : '#3F3F46'}
                                    />
                                ))}
                            </View>
                        </View>
                    </Pressable>
                );
            })}
        </View>
    );

    return (
        <View style={styles.container}>
            <Text style={styles.sectionTitle}>Exercices ciblés</Text>

            {/* Catégories horizontales synchronisées */}
            <ScrollView
                ref={chipsScrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsRow}
            >
                {targetedCategories.map((cat, idx) => {
                    const active = idx === activeIndex;
                    return (
                        <Pressable
                            key={cat.id}
                            onLayout={(e) => {
                                chipLayouts.current[idx] = {
                                    x: e.nativeEvent.layout.x,
                                    width: e.nativeEvent.layout.width,
                                };
                            }}
                            onPress={() => selectCategory(idx)}
                            style={({ pressed }) => [
                                styles.chip,
                                active && styles.chipActive,
                                pressed && styles.pressed,
                            ]}
                        >
                            <Text style={[styles.chipText, active && styles.chipTextActive]}>
                                {cat.label}
                            </Text>
                        </Pressable>
                    );
                })}
            </ScrollView>

            {/* Carrousel horizontal de colonnes (Débutant / Intermédiaire / Avancé) */}
            <FlatList
                ref={listRef}
                data={targetedCategories}
                keyExtractor={(item) => item.id}
                renderItem={renderCategoryColumn}
                horizontal
                nestedScrollEnabled
                showsHorizontalScrollIndicator={false}
                decelerationRate="fast"
                snapToInterval={snapStep}
                snapToAlignment="start"
                getItemLayout={(_, index) => ({
                    length: snapStep,
                    offset: snapStep * index,
                    index,
                })}
                onMomentumScrollEnd={handleMomentumEnd}
                onViewableItemsChanged={onViewableItemsChanged}
                viewabilityConfig={viewabilityConfig}
                contentContainerStyle={styles.carouselList}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginTop: 12,
        marginBottom: 22,
    },
    sectionTitle: {
        color: '#FAFAFA',
        fontSize: 18,
        fontWeight: '700',
        letterSpacing: -0.2,
        paddingHorizontal: 20,
        marginBottom: 14,
    },
    chipsRow: {
        paddingHorizontal: 20,
        gap: 8,
        marginBottom: 16,
    },
    chip: {
        paddingHorizontal: 15,
        paddingVertical: 7,
        borderRadius: 999,
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.14)',
    },
    chipActive: {
        backgroundColor: 'rgba(230,244,25,0.12)',
        borderColor: COLORS.primary,
    },
    chipText: {
        color: '#A1A1AA',
        fontSize: 13,
        fontWeight: '600',
    },
    chipTextActive: {
        color: COLORS.primary,
        fontWeight: '700',
    },
    carouselList: {
        paddingHorizontal: 20,
    },
    column: {
        justifyContent: 'flex-start',
    },
    workoutRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingVertical: 10,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.07)',
    },
    workoutRowLast: {
        borderBottomWidth: 0,
    },
    thumb: {
        width: 72,
        height: 72,
        borderRadius: 14,
        backgroundColor: '#18181B',
    },
    copy: {
        flex: 1,
        gap: 4,
    },
    workoutTitle: {
        color: '#FAFAFA',
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    workoutMeta: {
        color: '#71717A',
        fontSize: 13,
        fontWeight: '500',
        fontVariant: ['tabular-nums'],
    },
    boltsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        marginTop: 2,
    },
    pressed: {
        opacity: 0.78,
    },
});

export default TargetedExerciseSection;
