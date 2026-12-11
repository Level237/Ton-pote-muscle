import { setActiveChallengeId } from '@/features/workout/data/challengeEnrollment';
import { challengeById } from '@/features/workout/data/challenges';
import { programsById } from '@/features/workout/data/programs';
import ProgramDetailScreen from '@/features/workout/screens/ProgramDetailScreen';
import { Redirect, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function ChallengeDetailRoute() {
    const { id, kind, title } = useLocalSearchParams<{ id: string; kind?: string; title: string }>();
    const isProgram = kind === 'program';
    const season = !isProgram && id ? challengeById[id] : undefined;
    const program = season ? programsById[season.programId] : id ? programsById[id] : undefined;

    if (season) {
        setActiveChallengeId(season.id);
        return <Redirect href="/(workout)/challenge" />;
    }

    if (program) {
        return <ProgramDetailScreen program={program} fallbackTitle={title} />;
    }

    return (
        <View style={styles.missing}>
            <Text style={styles.missingCopy}>Introuvable.</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    missing: {
        flex: 1,
        backgroundColor: '#0A0A0A',
        alignItems: 'center',
        justifyContent: 'center',
    },
    missingCopy: {
        color: '#8A8A84',
        fontSize: 15,
    },
});
