import { useActiveChallengeId } from '@/features/workout/data/challengeEnrollment';
import { challengeById, challengeSeasons } from '@/features/workout/data/challenges';
import ChallengeRankingScreen from '@/features/workout/screens/ChallengeRankingScreen';
import React from 'react';

export default function ChallengeRankingTab() {
    const id = useActiveChallengeId();
    const season = challengeById[id] ?? challengeSeasons[0];
    return <ChallengeRankingScreen season={season} />;
}
