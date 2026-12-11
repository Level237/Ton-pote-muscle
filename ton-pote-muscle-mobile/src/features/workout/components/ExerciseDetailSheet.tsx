import ExerciseLoopVideo from '@/features/workout/components/ExerciseLoopVideo';
import type { BodyPart, Equipment, ExerciseRecord } from '@/features/workout/data/exercises';
import { getExerciseAnimation } from '@/features/workout/data/exercises';
import type { WorkoutItem } from '@/features/workout/data/workouts';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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

const KIND_LABEL = {
    reps: 'Répétitions',
    hold: 'Maintien',
    cardio: 'Cardio',
} as const;

type ExerciseDetailSheetProps = {
    exercise: ExerciseRecord | null;
    item: WorkoutItem | null;
    onClose: () => void;
};

function workLabel(item: WorkoutItem): { key: string; value: string } {
    if (item.durationSeconds) {
        return { key: 'Durée', value: `${item.durationSeconds}s` };
    }
    if (item.reps) {
        return { key: 'Reps', value: String(item.reps) };
    }
    return { key: 'Travail', value: 'Libre' };
}

export default function ExerciseDetailSheet({ exercise, item, onClose }: ExerciseDetailSheetProps) {
    const insets = useSafeAreaInsets();
    const work = item ? workLabel(item) : null;
    const zones = exercise?.bodyParts.map((part) => PART_LABEL[part]) ?? [];
    const gear = exercise?.equipment.map((eq) => EQUIPMENT_LABEL[eq]) ?? [];

    return (
        <Modal
            visible={exercise !== null && item !== null}
            transparent
            animationType="slide"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <View style={styles.root}>
                {exercise && item && work ? (
                    <>
                <Pressable style={styles.backdrop} onPress={onClose} />
                <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
                    <View style={styles.stage}>
                        <ExerciseLoopVideo source={getExerciseAnimation(exercise.slug)} />
                    </View>
                    <View style={styles.header}>
                        <View style={styles.headerCopy}>
                            <Text style={styles.kind}>{KIND_LABEL[exercise.kind]}</Text>
                            <Text style={styles.title}>{exercise.title}</Text>
                        </View>
                        <Pressable onPress={onClose} hitSlop={10} style={styles.close}>
                            <MaterialCommunityIcons name="close" size={18} color="#D4D4D8" />
                        </Pressable>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
                        <View style={styles.metrics}>
                            <View style={styles.metricCol}>
                                <Text style={styles.metricValue}>{item.sets}</Text>
                                <Text style={styles.metricLabel}>Séries</Text>
                            </View>
                            <View style={styles.vDivider} />
                            <View style={styles.metricCol}>
                                <Text style={styles.metricValue}>{work.value}</Text>
                                <Text style={styles.metricLabel}>{work.key}</Text>
                            </View>
                            <View style={styles.vDivider} />
                            <View style={styles.metricCol}>
                                <Text style={styles.metricValue}>{item.restSeconds}s</Text>
                                <Text style={styles.metricLabel}>Repos</Text>
                            </View>
                        </View>

                        <Text style={styles.description}>{exercise.description}</Text>

                        <View style={styles.specList}>
                            <View style={styles.specRow}>
                                <Text style={styles.specKey}>Zones</Text>
                                <Text style={styles.specVal}>{zones.join(', ')}</Text>
                            </View>
                            <View style={[styles.specRow, styles.specRowLast]}>
                                <Text style={styles.specKey}>Matériel</Text>
                                <Text style={styles.specVal}>{gear.join(', ')}</Text>
                            </View>
                        </View>

                        <Text style={styles.blockTitle}>Mise en place</Text>
                        <Text style={styles.blockText}>{exercise.audioPrep}</Text>

                        <Text style={styles.blockTitle}>Consignes</Text>
                        {exercise.audioCues.map((cue, index) => (
                            <View key={cue} style={styles.cueRow}>
                                <Text style={styles.cueIndex}>{String(index + 1).padStart(2, '0')}</Text>
                                <Text style={styles.cueText}>{cue}</Text>
                            </View>
                        ))}
                    </ScrollView>
                </View>
                    </>
                ) : null}
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.55)',
    },
    sheet: {
        maxHeight: '88%',
        backgroundColor: '#141416',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        overflow: 'hidden',
    },
    stage: {
        height: 220,
        backgroundColor: '#000000',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 14,
    },
    headerCopy: {
        flex: 1,
    },
    kind: {
        color: '#71717A',
        fontSize: 12,
        fontWeight: '600',
    },
    title: {
        marginTop: 2,
        color: '#FAFAFA',
        fontSize: 22,
        fontWeight: '800',
        letterSpacing: -0.4,
    },
    close: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#222226',
        alignItems: 'center',
        justifyContent: 'center',
    },
    body: {
        paddingHorizontal: 20,
        paddingBottom: 12,
    },
    metrics: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderRadius: 14,
        backgroundColor: '#0D0D0E',
        marginBottom: 16,
    },
    metricCol: {
        flex: 1,
        alignItems: 'center',
        gap: 2,
    },
    metricValue: {
        color: '#FAFAFA',
        fontSize: 18,
        fontWeight: '800',
        fontVariant: ['tabular-nums'],
    },
    metricLabel: {
        color: '#71717A',
        fontSize: 11,
        fontWeight: '500',
    },
    vDivider: {
        width: StyleSheet.hairlineWidth,
        height: 24,
        backgroundColor: 'rgba(255,255,255,0.09)',
    },
    description: {
        color: '#D4D4D8',
        fontSize: 15,
        lineHeight: 22,
    },
    specList: {
        marginTop: 16,
        borderRadius: 14,
        backgroundColor: '#0D0D0E',
        paddingHorizontal: 14,
    },
    specRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(255,255,255,0.07)',
    },
    specRowLast: {
        borderBottomWidth: 0,
    },
    specKey: {
        color: '#71717A',
        fontSize: 13,
        fontWeight: '500',
    },
    specVal: {
        flex: 1,
        color: '#E4E4E7',
        fontSize: 13,
        fontWeight: '600',
        textAlign: 'right',
    },
    blockTitle: {
        marginTop: 20,
        marginBottom: 8,
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '700',
    },
    blockText: {
        color: '#D4D4D8',
        fontSize: 14,
        lineHeight: 21,
    },
    cueRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        paddingVertical: 8,
    },
    cueIndex: {
        width: 22,
        color: '#52525B',
        fontSize: 12,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
        marginTop: 2,
    },
    cueText: {
        flex: 1,
        color: '#E4E4E7',
        fontSize: 14,
        lineHeight: 20,
    },
});
