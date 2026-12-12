import { fetchPrograms } from '@/features/workout/catalogApi';
import { programmes } from '@/features/workout/constants/images';
import { useProgramRuns } from '@/features/workout/data/programEnrollment';
import {
    programSessionMinutes,
    programsById,
    programWorkoutCount,
    soloPrograms,
    type Program,
} from '@/features/workout/data/programs';
import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import ProgramCard from './ProgramCard';
import ProgramJoinModal from './ProgramJoinModal';

const FALLBACK = [programmes.program1, programmes.program2, programmes.program3] as const;

const ProgramSection = () => {
    const [selected, setSelected] = useState<Program | null>(null);
    const [items, setItems] = useState<Program[]>(soloPrograms);
    const runs = useProgramRuns();

    useEffect(() => {
        let active = true;
        void fetchPrograms()
            .then((remote) => {
                if (!active || !Array.isArray(remote) || remote.length === 0) {
                    return;
                }
                const soloSlugs = new Set(soloPrograms.map((p) => p.id));
                const mapped = remote
                    .filter((item) => soloSlugs.has(item.slug))
                    .map((item): Program => {
                        const local = programsById[item.slug];
                        return {
                            ...local,
                            title: item.title || local.title,
                            description: item.description || local.description,
                            completedCount: item.completed_count ?? local.completedCount,
                        };
                    });
                if (mapped.length > 0) {
                    setItems(mapped);
                }
            })
            .catch(() => undefined);
        return () => {
            active = false;
        };
    }, []);

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Programmes</Text>
                <TouchableOpacity>
                    <Text style={styles.link}>Voir plus</Text>
                </TouchableOpacity>
            </View>

            <FlatList
                data={items}
                keyExtractor={(item) => item.id}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.listContent}
                renderItem={({ item, index }) => (
                    <ProgramCard
                        title={item.title}
                        badge={`${item.days} jours`}
                        joined={runs.some((run) => run.programId === item.id)}
                        subtitle={`${programWorkoutCount(item)} séances · ~${programSessionMinutes(item)} min`}
                        imageSource={item.image ?? FALLBACK[index % FALLBACK.length]}
                        onPress={() => setSelected(item)}
                    />
                )}
            />

            <ProgramJoinModal program={selected} onClose={() => setSelected(null)} />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginTop: 10,
        marginBottom: 30,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 15,
    },
    title: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: 'bold',
    },
    link: {
        color: '#F4D03F',
        fontSize: 14,
        fontWeight: '500',
    },
    listContent: {
        paddingHorizontal: 20,
    },
});

export default ProgramSection;
