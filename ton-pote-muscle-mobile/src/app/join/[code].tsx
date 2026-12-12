import { normalizeInviteCode } from '@/features/workout/data/inviteLinks';
import { Redirect, useLocalSearchParams } from 'expo-router';
import React from 'react';

export default function JoinChallengeDeepLink() {
    const params = useLocalSearchParams<{ code?: string }>();
    const raw = Array.isArray(params.code) ? params.code[0] : params.code;
    const code = raw ? normalizeInviteCode(raw) : '';

    return (
        <Redirect
            href={{
                pathname: '/(workout)/join-private-challenge',
                params: code ? { code } : undefined,
            }}
        />
    );
}
