import { COLORS } from '@/constants/colors';
import { fetchChallenges } from '@/features/workout/challengesApi';
import { setActiveChallengeId, useJoinedChallenges } from '@/features/workout/data/challengeEnrollment';
import {
    challengeById,
    challengeDurationLabel,
    challengeSeasons,
    type ChallengeSeason,
    type Palier,
} from '@/features/workout/data/challenges';
import { programsById } from '@/features/workout/data/programs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import ChallengeCard from './ChallengeCard';
import ChallengeJoinModal from './ChallengeJoinModal';

const ChallengesSection = () => {
    const [selected, setSelected] = useState<ChallengeSeason | null>(null);
    const [seasons, setSeasons] = useState<ChallengeSeason[]>(challengeSeasons);
    const joined = useJoinedChallenges();

    useEffect(() => {
        let active = true;
        void fetchChallenges()
            .then((remote) => {
                if (!active || !Array.isArray(remote) || remote.length === 0) {
                    return;
                }
                const mapped: ChallengeSeason[] = remote.map((item) => {
                    const local = (item.slug ? challengeById[item.slug] : undefined) ?? challengeById[item.id];
                    const programImg = programsById[item.program_id]?.image;
                    const season: ChallengeSeason = {
                        id: local?.id ?? item.id,
                        title: item.title,
                        description: item.description,
                        palier: (item.palier as Palier) || local?.palier || 'base',
                        programId: item.program_id,
                        startsOn: item.starts_on,
                        endsOn: item.ends_on,
                        image: local?.image ?? programImg ?? challengeSeasons[0].image,
                        joinedCount: item.joined_count || local?.joinedCount || 1,
                        open: local?.open ?? true,
                        isPrivate: item.is_private || local?.isPrivate,
                        inviteCode: item.invite_code ?? local?.inviteCode,
                        periodWeeks: item.period_weeks || local?.periodWeeks,
                        createdByMe: item.created_by_me || local?.createdByMe,
                    };
                    challengeById[season.id] = season;
                    return season;
                });
                if (mapped.length > 0) {
                    setSeasons(mapped);
                }
            })
            .catch(() => undefined);
        return () => {
            active = false;
        };
    }, []);

    return (
        <View style={styles.container}>
            <View style={styles.headerContainer}>
                <Text style={styles.title}>Défis</Text>
                <Pressable hitSlop={8}>
                    <Text style={styles.link}>Voir plus</Text>
                </Pressable>
            </View>

            <FlatList
                data={seasons}
                keyExtractor={(item) => item.id}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.listContent}
                snapToAlignment="start"
                decelerationRate="fast"
                renderItem={({ item }) => (
                    <ChallengeCard
                        id={item.id}
                        title={item.title}
                        duration={challengeDurationLabel(item)}
                        description={item.description}
                        imageSource={item.image}
                        joined={joined.has(item.id)}
                        onPress={() => {
                            if (joined.has(item.id)) {
                                setActiveChallengeId(item.id);
                                router.push('/(workout)/challenge');
                                return;
                            }
                            setSelected(item);
                        }}
                    />
                )}
            />

            <Pressable
                onPress={() => {
                    void Haptics.selectionAsync();
                    router.push('/(workout)/join-private-challenge');
                }}
                style={({ pressed }) => [styles.codeBanner, pressed && styles.codeBannerPressed]}
            >
                <View style={styles.codeBannerCopy}>
                    <Text style={styles.codeBannerTitle}>Tu as un code d&apos;invitation ?</Text>
                    <Text style={styles.codeBannerSub}>Rejoindre un défi privé entre amis</Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={20} color="#8E8E93" />
            </Pressable>

            <ChallengeJoinModal challenge={selected} onClose={() => setSelected(null)} />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginTop: 10,
        marginBottom: 30,
    },
    headerContainer: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginBottom: 16,
        paddingTop: 8,
    },
    title: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: 'bold',
    },
    link: {
        color: COLORS.primary,
        fontSize: 13,
        fontWeight: '600',
    },
    codeBanner: {
        marginTop: 14,
        marginHorizontal: 20,
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderRadius: 14,
        backgroundColor: '#141416',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
    },
    codeBannerPressed: {
        opacity: 0.78,
    },
    codeBannerCopy: {
        flex: 1,
        gap: 2,
    },
    codeBannerTitle: {
        color: '#FAFAFA',
        fontSize: 14,
        fontWeight: '700',
    },
    codeBannerSub: {
        color: '#8E8E93',
        fontSize: 12,
        fontWeight: '500',
    },
    listContent: {
        paddingHorizontal: 20,
        paddingRight: 40,
    },
});

export default ChallengesSection;
