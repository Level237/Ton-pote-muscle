import { COLORS } from '@/constants/colors';
import { setActiveChallengeId } from '@/features/workout/data/challengeEnrollment';
import GradientScrim from '@/features/workout/components/GradientScrim';
import { router } from 'expo-router';
import React from 'react';
import { Dimensions, ImageBackground, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const { width } = Dimensions.get('window');
// Card width is 75% of screen width to allow peeking next items
const CARD_WIDTH = width * 0.7;
const CARD_HEIGHT = CARD_WIDTH;

interface ChallengeCardProps {
    id: string;
    title: string;
    duration: string;
    description: string;
    imageSource: any;
    joined?: boolean;
    onPress?: () => void;
}

const ChallengeCard: React.FC<ChallengeCardProps> = ({
    id,
    title,
    duration,
    description,
    imageSource,
    joined = false,
    onPress,
}) => {
    const handlePress = () => {
        if (onPress) {
            onPress();
            return;
        }
        setActiveChallengeId(id);
        router.push('/(workout)/challenge');
    };

    return (
        <TouchableOpacity style={styles.cardContainer} activeOpacity={0.9} onPress={handlePress}>
            <ImageBackground
                source={imageSource}
                style={styles.imageBackground}
                imageStyle={styles.imageStyle}
            >
                <GradientScrim rgb="13,13,14" heightPercent="62%" />

                <View style={styles.durationBadge}>
                    <Text style={styles.durationLabel}>{duration}</Text>
                </View>

                {joined ? (
                    <View style={styles.joinedBadge}>
                        <Text style={styles.joinedLabel}>Inscrit</Text>
                    </View>
                ) : null}

                <View style={styles.contentContainer}>
                    <Text style={styles.title} numberOfLines={2}>
                        {title}
                    </Text>
                    <Text style={styles.description} numberOfLines={2}>
                        {description}
                    </Text>
                </View>
            </ImageBackground>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    cardContainer: {
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        borderRadius: 20,
        overflow: 'hidden',
        marginRight: 16,
        backgroundColor: '#161618',
    },
    imageBackground: {
        flex: 1,
        width: '100%',
        height: '100%',
        justifyContent: 'flex-end',
    },
    imageStyle: {
        borderRadius: 20,
    },
    durationBadge: {
        position: 'absolute',
        top: 14,
        left: 14,
        zIndex: 4,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 12,
        backgroundColor: 'rgba(13,13,14,0.48)',
    },
    durationLabel: {
        color: '#F4F4F5',
        fontSize: 12,
        fontWeight: '600',
    },
    joinedBadge: {
        position: 'absolute',
        top: 14,
        right: 14,
        zIndex: 4,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 12,
        backgroundColor: COLORS.primary,
    },
    joinedLabel: {
        color: '#111111',
        fontSize: 11,
        fontWeight: '700',
    },
    contentContainer: {
        paddingHorizontal: 16,
        paddingBottom: 16,
        zIndex: 4,
    },
    title: {
        color: '#FAFAFA',
        fontSize: 26,
        lineHeight: 30,
        fontWeight: '800',
        letterSpacing: -0.5,
    },
    description: {
        marginTop: 6,
        color: '#A1A1AA',
        fontSize: 13,
        lineHeight: 18,
        fontWeight: '500',
    },
});

export default ChallengeCard;
