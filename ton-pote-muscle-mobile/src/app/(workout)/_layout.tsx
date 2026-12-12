import { Stack } from 'expo-router';
import React from 'react';

export default function WorkoutLayout() {
    return (
        <Stack
            screenOptions={{
                headerShown: false,
                animation: 'slide_from_right',
            }}
        >
            <Stack.Screen name="challenge" />
            <Stack.Screen name="challenge-map" options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="challenge-detail" />
            <Stack.Screen name="create-private-challenge" />
            <Stack.Screen name="join-private-challenge" />
            <Stack.Screen name="member-profile" />
            <Stack.Screen name="session-detail" />
            <Stack.Screen name="exercise-player" />
            <Stack.Screen name="session-complete" options={{ gestureEnabled: false }} />
            <Stack.Screen name="league-promotion" options={{ animation: 'fade_from_bottom' }} />
            <Stack.Screen name="league-upgrade" options={{ animation: 'fade_from_bottom' }} />
            <Stack.Screen name="history" />
            <Stack.Screen name="search" options={{ animation: 'fade' }} />
        </Stack>
    );
}
