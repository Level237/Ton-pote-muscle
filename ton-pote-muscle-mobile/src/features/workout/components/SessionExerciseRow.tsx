import type { Equipment } from '@/features/workout/data/exercises';
import { exercisesBySlug } from '@/features/workout/data/exercises';
import type { WorkoutItem } from '@/features/workout/data/workouts';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

const EQUIPMENT_LABEL: Partial<Record<Equipment, string>> = {
    dumbbells: 'Haltères',
    kettlebell: 'Kettlebell',
    band: 'Élastique',
    bench: 'Banc',
};

function prescription(item: WorkoutItem): string {
    const work = item.durationSeconds
        ? item.sets > 1
            ? `${item.sets} × ${item.durationSeconds}s`
            : `${item.durationSeconds}s`
        : item.reps
          ? item.sets > 1
              ? `${item.sets} × ${item.reps} reps`
              : `${item.reps} reps`
          : `${item.sets} séries`;

    if (item.restSeconds > 0) {
        return `${work} · ${item.restSeconds}s repos`;
    }
    return work;
}

type SessionExerciseRowProps = {
    index: number;
    item: WorkoutItem;
    isLast?: boolean;
    onPress?: () => void;
    onSelect?: (item: WorkoutItem) => void;
};

const SessionExerciseRow = ({
    index,
    item,
    isLast = false,
    onPress,
    onSelect,
}: SessionExerciseRowProps) => {
    const exercise = exercisesBySlug[item.exerciseSlug];
    const gear = exercise?.equipment.find((eq) => eq !== 'bodyweight');
    const gearLabel = gear ? EQUIPMENT_LABEL[gear] : undefined;

    const handlePress = () => {
        if (onSelect) {
            onSelect(item);
            return;
        }
        onPress?.();
    };

    return (
        <Pressable
            onPress={handlePress}
            style={({ pressed }) => [
                styles.row,
                isLast && styles.rowLast,
                pressed && styles.rowPressed,
            ]}
        >
            <Text style={styles.index}>{String(index + 1).padStart(2, '0')}</Text>

            <View style={styles.thumbWrap}>
                <MaterialCommunityIcons name="play" size={18} color="#A1A1AA" />
            </View>

            <View style={styles.copy}>
                <Text style={styles.title} numberOfLines={1}>
                    {exercise?.title ?? item.exerciseSlug}
                </Text>
                <Text style={styles.meta} numberOfLines={1}>
                    {prescription(item)}
                    {gearLabel ? ` · ${gearLabel}` : ''}
                </Text>
            </View>

            <MaterialCommunityIcons name="chevron-right" size={18} color="#52525B" />
        </Pressable>
    );
};

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 13,
        gap: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.07)',
    },
    rowLast: {
        borderBottomWidth: 0,
    },
    rowPressed: {
        opacity: 0.72,
    },
    index: {
        width: 22,
        color: '#52525B',
        fontSize: 12,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
    },
    thumbWrap: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: '#161618',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    copy: {
        flex: 1,
    },
    title: {
        color: '#F4F4F5',
        fontSize: 15,
        fontWeight: '600',
    },
    meta: {
        marginTop: 3,
        color: '#71717A',
        fontSize: 12,
        fontWeight: '500',
        fontVariant: ['tabular-nums'],
    },
});

export default memo(SessionExerciseRow);
