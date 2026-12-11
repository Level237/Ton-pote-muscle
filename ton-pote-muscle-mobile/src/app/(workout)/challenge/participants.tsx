import { useActiveChallengeId } from '@/features/workout/data/challengeEnrollment';
import { challengeById, challengeSeasons } from '@/features/workout/data/challenges';
import ChallengeParticipantsScreen from '@/features/workout/screens/ChallengeParticipantsScreen';
import React from 'react';

export default function ChallengeParticipantsTab() {
    const id = useActiveChallengeId();
    const season = challengeById[id] ?? challengeSeasons[0];
    return <ChallengeParticipantsScreen season={season} />;
}
