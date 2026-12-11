import { useColorScheme } from '@/hooks/use-color-scheme';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function GoalLayout() {
    const colorScheme = useColorScheme();

    return (
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
            <Stack screenOptions={{
                headerShown: false,
                animation: 'slide_from_right',
                headerTintColor: '#E67E22',
                headerBackTitle: 'Retour',
            }}>
                <Stack.Screen
                    name="gender"
                    options={{
                        title: 'Genre',
                    }}
                />
                <Stack.Screen
                    name="weight"
                    options={{
                        title: 'Poids',
                    }}
                />
                <Stack.Screen
                    name="height"
                    options={{
                        title: 'Taille',
                    }}
                />
                <Stack.Screen
                    name="objective"
                    options={{
                        title: 'Objectif',
                    }}
                />
                <Stack.Screen
                    name="level-training"
                    options={{
                        title: 'Niveau',
                    }}
                />
                <Stack.Screen
                    name="level-activity"
                    options={{
                        title: 'Activité',
                    }}
                />
                <Stack.Screen
                    name="motivation"
                    options={{
                        title: 'Motivation',
                    }}
                />
                <Stack.Screen
                    name="preparing"
                    options={{
                        title: 'Préparation',
                        animation: 'fade',
                        gestureEnabled: false,
                    }}
                />

            </Stack>
            <StatusBar style="dark" />
        </ThemeProvider>
    );
}