import { useActiveChallengeId } from '@/features/workout/data/challengeEnrollment';
import { challengeById, challengeSeasons } from '@/features/workout/data/challenges';
import ChallengeSettingsScreen from '@/features/workout/screens/ChallengeSettingsScreen';
import React from 'react';

export default function ChallengeSettingsTab() {
    const id = useActiveChallengeId();
    const season = challengeById[id] ?? challengeSeasons[0];
    return <ChallengeSettingsScreen season={season} />;
}
