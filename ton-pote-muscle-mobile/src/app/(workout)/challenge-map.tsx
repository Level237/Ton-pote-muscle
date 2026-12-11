import { useActiveChallengeId } from '@/features/workout/data/challengeEnrollment';
import { challengeById, challengeSeasons } from '@/features/workout/data/challenges';
import ChallengeMapScreen from '@/features/workout/screens/ChallengeMapScreen';
import React from 'react';

export default function ChallengeMapRoute() {
    const id = useActiveChallengeId();
    const season = challengeById[id] ?? challengeSeasons[0];
    return <ChallengeMapScreen season={season} />;
}
