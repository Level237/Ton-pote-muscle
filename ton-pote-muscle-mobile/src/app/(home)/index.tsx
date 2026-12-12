import { consumePendingInviteCode } from '@/features/workout/data/inviteLinks';
import ChallengesSection from '@/features/workout/components/ChallengesSection';
import HeaderWorkout from '@/features/workout/components/HeaderWorkout';
import HeroSection from '@/features/workout/components/HeroSection';
import HomeCalendar from '@/features/workout/components/HomeCalendar';
import HomeEnCours from '@/features/workout/components/HomeEnCours';
import ProgramSection from '@/features/workout/components/ProgramSection';
import TargetedExerciseSection from '@/features/workout/components/TargetedExerciseSection';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function HomeScreen() {
    const insets = useSafeAreaInsets();

    useEffect(() => {
        let active = true;
        void consumePendingInviteCode().then((code) => {
            if (!active || !code) {
                return;
            }
            router.push({
                pathname: '/(workout)/join-private-challenge',
                params: { code },
            });
        });
        return () => {
            active = false;
        };
    }, []);

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <StatusBar style="light" hidden={true} />
            {/* Static Header */}
            <HeaderWorkout />

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <HomeEnCours />
                <HomeCalendar />

                <ChallengesSection />
                <ProgramSection />
                <TargetedExerciseSection />
                <HeroSection />


                {/* Adding padding at the bottom to account for the custom floating bottom tab bar */}
                <View style={{ height: 120 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000000',
    },
    scrollContent: {
        flexGrow: 1,
    },
});
