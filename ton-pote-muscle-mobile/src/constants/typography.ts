import { StyleSheet, Text, TextInput, type TextStyle } from 'react-native';

export const FONTS = {
    regular: 'PlusJakartaSans_400Regular',
    medium: 'PlusJakartaSans_500Medium',
    semibold: 'PlusJakartaSans_600SemiBold',
    bold: 'PlusJakartaSans_700Bold',
    extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

const WEIGHT_MAP: Record<string, string> = {
    '400': FONTS.regular,
    normal: FONTS.regular,
    '500': FONTS.medium,
    '600': FONTS.semibold,
    '700': FONTS.bold,
    bold: FONTS.bold,
    '800': FONTS.extrabold,
    '900': FONTS.extrabold,
};

let applied = false;

function withAppFont(styleProp: unknown): unknown {
    const flat = StyleSheet.flatten(styleProp as TextStyle) as TextStyle | undefined;
    if (flat?.fontFamily) {
        return styleProp;
    }
    const weightKey = flat?.fontWeight ? String(flat.fontWeight) : '400';
    const fontFamily = WEIGHT_MAP[weightKey] ?? FONTS.regular;

    if (!styleProp) {
        return { fontFamily };
    }
    if (Array.isArray(styleProp)) {
        return [...styleProp, { fontFamily, fontWeight: undefined }];
    }
    return [styleProp, { fontFamily, fontWeight: undefined }];
}

export function applyDefaultTypography() {
    if (applied) {
        return;
    }
    applied = true;

    const TextAny = Text as unknown as { render?: (...args: unknown[]) => unknown };
    const originalTextRender = TextAny.render;
    if (typeof originalTextRender === 'function') {
        TextAny.render = function (...args: unknown[]) {
            const props = (args[0] ?? {}) as { style?: unknown };
            return originalTextRender.apply(this, [
                { ...props, style: withAppFont(props.style) },
                ...args.slice(1),
            ]);
        };
    }

    const InputAny = TextInput as unknown as { render?: (...args: unknown[]) => unknown };
    const originalInputRender = InputAny.render;
    if (typeof originalInputRender === 'function') {
        InputAny.render = function (...args: unknown[]) {
            const props = (args[0] ?? {}) as { style?: unknown };
            return originalInputRender.apply(this, [
                { ...props, style: withAppFont(props.style) },
                ...args.slice(1),
            ]);
        };
    }
}
