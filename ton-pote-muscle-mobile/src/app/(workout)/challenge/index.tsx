import { useActiveChallengeId } from '@/features/workout/data/challengeEnrollment';
import { challengeById, challengeSeasons } from '@/features/workout/data/challenges';
import ChallengeHomeScreen from '@/features/workout/screens/ChallengeHomeScreen';
import React from 'react';

export default function ChallengeHomeTab() {
    const id = useActiveChallengeId();
    const season = challengeById[id] ?? challengeSeasons[0];
    return <ChallengeHomeScreen season={season} />;
}
