import { COLORS } from '@/constants/colors';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type TabIconProps = {
    focused: boolean;
    iconName: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
    label: string;
};

const TabIcon = ({ focused, iconName, label }: TabIconProps) => {
    return (
        <View style={styles.tabItem}>
            <MaterialCommunityIcons
                name={iconName}
                size={22}
                color={focused ? COLORS.primary : '#71717A'}
            />
            <Text
                style={[styles.tabLabel, focused && styles.tabLabelFocused]}
                numberOfLines={1}
            >
                {label}
            </Text>
        </View>
    );
};

export default function HomeLayout() {
    const insets = useSafeAreaInsets();
    const padBottom = Math.max(insets.bottom, 8);

    return (
        <Tabs
            screenListeners={{
                tabPress: () => {
                    void Haptics.selectionAsync();
                },
            }}
            screenOptions={{
                headerShown: false,
                tabBarShowLabel: false,
                tabBarStyle: {
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: 56 + padBottom,
                    paddingBottom: padBottom,
                    paddingTop: 6,
                    backgroundColor: '#0D0D0E',
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: 'rgba(255,255,255,0.09)',
                    elevation: 0,
                },
                tabBarItemStyle: {
                    height: 50,
                    justifyContent: 'center',
                    alignItems: 'center',
                    paddingTop: 0,
                    paddingBottom: 0,
                },
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Accueil',
                    tabBarIcon: ({ focused }) => (
                        <TabIcon focused={focused} iconName="home-variant" label="Accueil" />
                    ),
                }}
            />
            <Tabs.Screen
                name="discovery"
                options={{
                    title: 'Découvrir',
                    tabBarIcon: ({ focused }) => (
                        <TabIcon focused={focused} iconName="dumbbell" label="Découvrir" />
                    ),
                }}
            />
            <Tabs.Screen
                name="report"
                options={{
                    title: 'Rapport',
                    tabBarIcon: ({ focused }) => (
                        <TabIcon focused={focused} iconName="chart-bar" label="Rapport" />
                    ),
                }}
            />
            <Tabs.Screen
                name="settings"
                options={{
                    title: 'Paramètres',
                    tabBarIcon: ({ focused }) => (
                        <TabIcon focused={focused} iconName="account" label="Compte" />
                    ),
                }}
            />
        </Tabs>
    );
}

const styles = StyleSheet.create({
    tabItem: {
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
        minWidth: 64,
    },
    tabLabel: {
        fontSize: 10,
        color: '#71717A',
        fontWeight: '600',
    },
    tabLabelFocused: {
        color: COLORS.primary,
        fontWeight: '700',
    },
});
