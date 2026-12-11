import { COLORS } from '@/constants/colors';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type TabIconProps = {
    focused: boolean;
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    label: string;
};

const ChallengeTabIcon = ({ focused, icon, label }: TabIconProps) => {
    const color = focused ? COLORS.primary : '#71717A';

    return (
        <View style={styles.item}>
            <MaterialCommunityIcons name={icon} size={22} color={color} />
            <Text style={[styles.label, { color }, focused && styles.labelFocused]} numberOfLines={1}>
                {label}
            </Text>
        </View>
    );
};

export default function ChallengeTabsLayout() {
    const insets = useSafeAreaInsets();
    const bottomPad = Math.max(insets.bottom, 10);

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarShowLabel: false,
                sceneStyle: { backgroundColor: '#0D0D0E' },
                tabBarStyle: {
                    backgroundColor: '#111113',
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: 'rgba(255,255,255,0.09)',
                    height: 58 + bottomPad,
                    paddingTop: 6,
                    paddingBottom: bottomPad,
                    elevation: 0,
                },
                tabBarItemStyle: {
                    justifyContent: 'center',
                    alignItems: 'center',
                },
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Accueil',
                    tabBarIcon: ({ focused }) => (
                        <ChallengeTabIcon
                            focused={focused}
                            icon={focused ? 'home-variant' : 'home-variant-outline'}
                            label="Accueil"
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="ranking"
                options={{
                    title: 'Classements',
                    tabBarIcon: ({ focused }) => (
                        <ChallengeTabIcon
                            focused={focused}
                            icon="format-list-numbered"
                            label="Classements"
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="participants"
                options={{
                    title: 'Participants',
                    tabBarIcon: ({ focused }) => (
                        <ChallengeTabIcon
                            focused={focused}
                            icon={focused ? 'account-multiple' : 'account-multiple-outline'}
                            label="Participants"
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="settings"
                options={{
                    title: 'Paramètres',
                    tabBarIcon: ({ focused }) => (
                        <ChallengeTabIcon
                            focused={focused}
                            icon={focused ? 'cog' : 'cog-outline'}
                            label="Paramètres"
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="leave"
                options={{
                    href: null,
                }}
            />
        </Tabs>
    );
}

const styles = StyleSheet.create({
    item: {
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        minWidth: 68,
    },
    label: {
        fontSize: 10,
        fontWeight: '500',
        letterSpacing: 0.1,
    },
    labelFocused: {
        fontWeight: '700',
    },
});
