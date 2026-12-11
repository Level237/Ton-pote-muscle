import React from 'react';
import { StyleSheet, View } from 'react-native';

type GradientScrimProps = {
    /** Couleur de fond cible en RGB, ex. "13,13,14". */
    rgb?: string;
    /** Hauteur en pourcentage du conteneur parent (défaut 56%). */
    heightPercent?: `${number}%`;
    /** Ancrage du dégradé (défaut "bottom"). */
    direction?: 'bottom' | 'top';
    /** Opacité maximale (défaut 1). */
    maxAlpha?: number;
};

const STOPS = [
    { pos: '0%', height: '14%', alpha: 0.04 },
    { pos: '12%', height: '14%', alpha: 0.1 },
    { pos: '24%', height: '14%', alpha: 0.2 },
    { pos: '36%', height: '14%', alpha: 0.34 },
    { pos: '48%', height: '14%', alpha: 0.52 },
    { pos: '60%', height: '14%', alpha: 0.7 },
    { pos: '72%', height: '14%', alpha: 0.86 },
    { pos: '84%', height: '16%', alpha: 1 },
] as const;

/**
 * Fondu progressif vers le fond sans barre horizontale visible.
 */
const GradientScrim = ({
    rgb = '13,13,14',
    heightPercent = '56%',
    direction = 'bottom',
    maxAlpha = 1,
}: GradientScrimProps) => {
    const isTop = direction === 'top';
    return (
        <View
            pointerEvents="none"
            style={[styles.wrap, isTop ? styles.anchorTop : styles.anchorBottom, { height: heightPercent }]}
        >
            {STOPS.map((stop, index) => (
                <View
                    key={index}
                    style={[
                        styles.band,
                        isTop ? { bottom: stop.pos } : { top: stop.pos },
                        {
                            height: stop.height,
                            backgroundColor: `rgba(${rgb},${(stop.alpha * maxAlpha).toFixed(3)})`,
                        },
                    ]}
                />
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    wrap: {
        position: 'absolute',
        left: 0,
        right: 0,
    },
    anchorBottom: {
        bottom: 0,
    },
    anchorTop: {
        top: 0,
    },
    band: {
        position: 'absolute',
        left: 0,
        right: 0,
    },
});

export default GradientScrim;
