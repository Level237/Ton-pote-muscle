import { resolveBootTarget } from '@/features/auth/session';
import {
    normalizeInviteCode,
    setPendingInviteCode,
} from '@/features/workout/data/inviteLinks';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

export default function JoinChallengeDeepLink() {
    const params = useLocalSearchParams<{ code?: string }>();
    const raw = Array.isArray(params.code) ? params.code[0] : params.code;
    const code = raw ? normalizeInviteCode(raw) : '';

    useEffect(() => {
        let active = true;

        void (async () => {
            const target = await resolveBootTarget();
            if (!active) {
                return;
            }

            if (target === 'dashboard') {
                router.replace({
                    pathname: '/(workout)/join-private-challenge',
                    params: code ? { code } : undefined,
                });
                return;
            }

            if (code) {
                await setPendingInviteCode(code);
            }
            if (!active) {
                return;
            }
            router.replace('/(auth)/register');
        })();

        return () => {
            active = false;
        };
    }, [code]);

    return (
        <View style={styles.root}>
            <ActivityIndicator color="#FAFAFA" />
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#0D0D0E',
        alignItems: 'center',
        justifyContent: 'center',
    },
});
