import { COLORS } from '@/constants/colors';
import GradientScrim from '@/features/workout/components/GradientScrim';
import React from 'react';
import { Dimensions, ImageBackground, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.42;
const CARD_HEIGHT = CARD_WIDTH * 1.25;

interface ProgramCardProps {
    title: string;
    subtitle?: string;
    badge?: string;
    joined?: boolean;
    imageSource: any;
    onPress?: () => void;
}

const ProgramCard: React.FC<ProgramCardProps> = ({
    title,
    subtitle,
    badge,
    joined = false,
    imageSource,
    onPress,
}) => {
    return (
        <TouchableOpacity style={styles.card} activeOpacity={0.9} onPress={onPress}>
            <ImageBackground source={imageSource} style={styles.image} imageStyle={styles.imageRadius}>
                <GradientScrim rgb="13,13,14" heightPercent="62%" />

                {badge ? (
                    <View style={styles.badge}>
                        <Text style={styles.badgeLabel}>{badge}</Text>
                    </View>
                ) : null}

                {joined ? (
                    <View style={styles.joinedBadge}>
                        <Text style={styles.joinedLabel}>En cours</Text>
                    </View>
                ) : null}

                <View style={styles.copy}>
                    <Text style={styles.title} numberOfLines={2}>
                        {title}
                    </Text>
                    {subtitle ? (
                        <Text style={styles.subtitle} numberOfLines={2}>
                            {subtitle}
                        </Text>
                    ) : null}
                </View>
            </ImageBackground>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    card: {
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        borderRadius: 16,
        marginRight: 12,
        overflow: 'hidden',
        backgroundColor: '#161618',
    },
    image: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    imageRadius: {
        borderRadius: 16,
    },
    badge: {
        position: 'absolute',
        top: 10,
        left: 10,
        zIndex: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 10,
        backgroundColor: 'rgba(13,13,14,0.48)',
    },
    badgeLabel: {
        color: '#F4F4F5',
        fontSize: 11,
        fontWeight: '600',
    },
    joinedBadge: {
        position: 'absolute',
        top: 10,
        right: 10,
        zIndex: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 10,
        backgroundColor: COLORS.primary,
    },
    joinedLabel: {
        color: '#111111',
        fontSize: 11,
        fontWeight: '700',
    },
    copy: {
        paddingHorizontal: 12,
        paddingBottom: 12,
        zIndex: 4,
    },
    title: {
        color: '#FAFAFA',
        fontSize: 16,
        lineHeight: 20,
        fontWeight: '800',
        letterSpacing: -0.3,
    },
    subtitle: {
        marginTop: 4,
        color: '#A1A1AA',
        fontSize: 12,
        lineHeight: 16,
        fontWeight: '500',
    },
});

export default ProgramCard;
