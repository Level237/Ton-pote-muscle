import { useActiveChallengeId } from '@/features/workout/data/challengeEnrollment';
import { challengeById, challengeSeasons } from '@/features/workout/data/challenges';
import ChallengeLeaveScreen from '@/features/workout/screens/ChallengeLeaveScreen';
import React from 'react';

export default function ChallengeLeaveTab() {
    const id = useActiveChallengeId();
    const season = challengeById[id] ?? challengeSeasons[0];
    return <ChallengeLeaveScreen season={season} />;
}
