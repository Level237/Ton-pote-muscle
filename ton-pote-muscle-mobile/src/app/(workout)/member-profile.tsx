import { useActiveChallengeId } from '@/features/workout/data/challengeEnrollment';
import { challengeById, challengeSeasons } from '@/features/workout/data/challenges';
import MemberProfileScreen from '@/features/workout/screens/MemberProfileScreen';
import { useLocalSearchParams } from 'expo-router';
import React from 'react';

export default function MemberProfileRoute() {
    const { memberId } = useLocalSearchParams<{ memberId?: string }>();
    const activeId = useActiveChallengeId();
    const season = challengeById[activeId] ?? challengeSeasons[0];

    return <MemberProfileScreen season={season} memberId={memberId ?? ''} />;
}
