import { COLORS } from '@/constants/colors';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FooterGoal from '../components/FooterGoal';
import HeaderGoal from '../components/HeaderGoal';
import { imagesGoal } from '../constants/images';
const GenderGoalScreen = () => {
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const [gender, setGender] = useState<'masculin' | 'feminin' | null>(null);

    const handleNext = () => {
        if (gender) {
            router.push('/(goal)/weight');
        }
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
            <HeaderGoal
                step={1}
                progress={1}
                totalSteps={3}
                title="A propos de votre corps"
            />

            <View style={styles.content}>
                <Text style={styles.title}>Quel est votre sexe ?</Text>

                <View style={styles.selectionContainer}>
                    <TouchableOpacity
                        style={[
                            styles.genderCircle,
                            gender === 'masculin' && styles.selectedCircle
                        ]}
                        onPress={() => setGender('masculin')}
                        activeOpacity={0.7}
                    >
                        <Image
                            source={imagesGoal.masculin}
                            style={styles.genderIcon}
                            contentFit="contain"
                        />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.genderCircle,
                            gender === 'feminin' && styles.selectedCircle
                        ]}
                        onPress={() => setGender('feminin')}
                        activeOpacity={0.7}
                    >
                        <Image
                            source={imagesGoal.feminin}
                            style={styles.genderIcon}
                            contentFit="contain"
                        />
                    </TouchableOpacity>
                </View>
            </View>

            <FooterGoal
                onPress={handleNext}
                disabled={!gender}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    content: {
        flex: 1,
        alignItems: 'center',
        paddingTop: 60,
    },
    title: {
        fontSize: 25,
        width: '70%',
        fontWeight: '900',
        color: '#000000',
        textAlign: 'center',
        marginBottom: 30,
    },
    selectionContainer: {
        flexDirection: 'column',
        alignItems: 'center',
        gap: 30,
    },
    genderCircle: {
        width: 130,
        height: 130,
        borderRadius: 75,
        backgroundColor: COLORS.primary,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: 'transparent',
    },
    selectedCircle: {
        borderColor: '#2e0909ff',
    },
    genderIcon: {
        width: 70,
        height: 70,
    },
});

export default GenderGoalScreen;
