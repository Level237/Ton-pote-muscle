import { consumePendingInviteCode } from '@/features/workout/data/inviteLinks';
import { leagueTier } from '@/features/workout/data/leagues';
import ChallengesSection from '@/features/workout/components/ChallengesSection';
import HeaderWorkout from '@/features/workout/components/HeaderWorkout';
import HeroSection from '@/features/workout/components/HeroSection';
import HomeCalendar from '@/features/workout/components/HomeCalendar';
import HomeEnCours from '@/features/workout/components/HomeEnCours';
import LeagueEmblem from '@/features/workout/components/LeagueEmblem';
import ProgramSection from '@/features/workout/components/ProgramSection';
import TargetedExerciseSection from '@/features/workout/components/TargetedExerciseSection';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const PREVIEW_TIER = leagueTier(1, 4);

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

                <View style={styles.simWrap}>
                    <Pressable
                        onPress={() => {
                            void Haptics.selectionAsync();
                            router.push('/(workout)/league-promotion');
                        }}
                        style={({ pressed }) => [styles.simBtn, pressed && styles.simBtnPressed]}
                    >
                        <LeagueEmblem tier={PREVIEW_TIER} size="2xs" />
                        <View style={styles.simCopy}>
                            <Text style={styles.simTitle}>Simuler une montée de ligue</Text>
                            <Text style={styles.simSub}>
                                Aperçu de la promotion (Obsidienne, Or, Bronze, Privé)
                            </Text>
                        </View>
                        <MaterialCommunityIcons name="chevron-right" size={18} color="#71717A" />
                    </Pressable>
                </View>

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
    simWrap: {
        paddingHorizontal: 20,
        paddingTop: 18,
    },
    simBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: '#141416',
        borderRadius: 14,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    simBtnPressed: {
        opacity: 0.78,
    },
    simCopy: {
        flex: 1,
        gap: 2,
    },
    simTitle: {
        color: '#FAFAFA',
        fontSize: 14,
        fontWeight: '700',
    },
    simSub: {
        color: '#71717A',
        fontSize: 12,
    },
});
