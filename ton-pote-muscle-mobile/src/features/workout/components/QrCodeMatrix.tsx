import QRCode from 'qrcode';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

type QrCodeMatrixProps = {
    value: string;
    size?: number;
    color?: string;
    backgroundColor?: string;
    frameless?: boolean;
};

export default function QrCodeMatrix({
    value,
    size = 180,
    color = '#0D0D0E',
    backgroundColor = '#FFFFFF',
    frameless = false,
}: QrCodeMatrixProps) {
    const matrix = useMemo(() => {
        if (!value) {
            return null;
        }
        try {
            const qr = QRCode.create(value, { errorCorrectionLevel: 'M' });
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

    const grid = (
        <View style={{ width: exactSize, height: exactSize }}>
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
    row: {
        flexDirection: 'row',
    },
});
