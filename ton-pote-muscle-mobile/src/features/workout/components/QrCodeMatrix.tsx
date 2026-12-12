import { Image } from 'expo-image';
import QRCode from 'qrcode';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

const LOGO_ASSET = require('@/assets/images/app-icon.png');

type QrCodeMatrixProps = {
    value: string;
    size?: number;
    color?: string;
    backgroundColor?: string;
    frameless?: boolean;
    showLogo?: boolean;
};

export default function QrCodeMatrix({
    value,
    size = 180,
    color = '#0D0D0E',
    backgroundColor = '#FFFFFF',
    frameless = false,
    showLogo = true,
}: QrCodeMatrixProps) {
    const matrix = useMemo(() => {
        if (!value) {
            return null;
        }
        try {
            const qr = QRCode.create(value, { errorCorrectionLevel: 'H' });
            const count = qr.modules.size;
            const rows: boolean[][] = [];
            for (let r = 0; r < count; r += 1) {
                const row: boolean[] = [];
                for (let c = 0; c < count; c += 1) {
                    row.push(Boolean(qr.modules.get(r, c)));
                }
                rows.push(row);
            }
            return { count, rows };
        } catch {
            return null;
        }
    }, [value]);

    if (!matrix) {
        return null;
    }

    const cellSize = Math.max(2, Math.floor(size / matrix.count));
    const exactSize = cellSize * matrix.count;
    const badgeOuter = Math.round(exactSize * 0.24);
    const badgeInner = badgeOuter - 8;

    const grid = (
        <View style={[styles.gridWrap, { width: exactSize, height: exactSize }]}>
            {matrix.rows.map((row, r) => (
                <View key={r} style={styles.row}>
                    {row.map((filled, c) => (
                        <View
                            key={c}
                            style={{
                                width: cellSize,
                                height: cellSize,
                                backgroundColor: filled ? color : 'transparent',
                            }}
                        />
                    ))}
                </View>
            ))}

            {showLogo ? (
                <View
                    pointerEvents="none"
                    style={[
                        styles.logoHalo,
                        {
                            width: badgeOuter,
                            height: badgeOuter,
                            borderRadius: Math.round(badgeOuter * 0.3),
                            backgroundColor,
                        },
                    ]}
                >
                    <Image
                        source={LOGO_ASSET}
                        style={{
                            width: badgeInner,
                            height: badgeInner,
                            borderRadius: Math.round(badgeInner * 0.24),
                        }}
                        contentFit="cover"
                    />
                </View>
            ) : null}
        </View>
    );

    if (frameless) {
        return grid;
    }

    return <View style={[styles.frame, { backgroundColor }]}>{grid}</View>;
}

const styles = StyleSheet.create({
    frame: {
        padding: 14,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    gridWrap: {
        position: 'relative',
        alignItems: 'center',
        justifyContent: 'center',
    },
    row: {
        flexDirection: 'row',
    },
    logoHalo: {
        position: 'absolute',
        alignItems: 'center',
        justifyContent: 'center',
    },
});
