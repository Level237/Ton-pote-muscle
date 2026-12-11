import { COLORS } from '@/constants/colors';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
    type ReturnKeyTypeOptions,
    type TextInputProps,
} from 'react-native';

type AuthFieldProps = {
    label: string;
    value: string;
    onChangeText: (value: string) => void;
    placeholder: string;
    secure?: boolean;
    keyboardType?: 'email-address' | 'default';
    autoComplete?: 'email' | 'password' | 'password-new' | 'name' | 'off';
    textContentType?: TextInputProps['textContentType'];
    autoCapitalize?: 'none' | 'words';
    returnKeyType?: ReturnKeyTypeOptions;
    onSubmitEditing?: () => void;
    inputRef?: React.RefObject<TextInput | null>;
    editable?: boolean;
    rightActionLabel?: string;
    onRightActionPress?: () => void;
    error?: string;
};

export default function AuthField({
    label,
    value,
    onChangeText,
    placeholder,
    secure = false,
    keyboardType = 'default',
    autoComplete = 'off',
    textContentType,
    autoCapitalize = 'none',
    returnKeyType,
    onSubmitEditing,
    inputRef,
    editable = true,
    rightActionLabel,
    onRightActionPress,
    error,
}: AuthFieldProps) {
    const [hidden, setHidden] = useState(secure);
    const [focused, setFocused] = useState(false);

    const toggleVisibility = () => {
        void Haptics.selectionAsync();
        setHidden((current) => !current);
    };

    return (
        <View style={styles.wrap}>
            <View style={styles.labelRow}>
                <Text style={[styles.label, focused && styles.labelFocused]}>{label}</Text>
                {rightActionLabel && onRightActionPress ? (
                    <Pressable onPress={onRightActionPress} hitSlop={8}>
                        <Text style={styles.rightAction}>{rightActionLabel}</Text>
                    </Pressable>
                ) : null}
            </View>
            <View
                style={[
                    styles.box,
                    focused && styles.boxFocused,
                    error ? styles.boxError : null,
                    !editable && styles.boxDisabled,
                ]}
            >
                <TextInput
                    ref={inputRef}
                    value={value}
                    onChangeText={onChangeText}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    placeholder={placeholder}
                    placeholderTextColor="#52525B"
                    secureTextEntry={secure && hidden}
                    keyboardType={keyboardType}
                    autoCapitalize={autoCapitalize}
                    autoCorrect={false}
                    autoComplete={autoComplete}
                    textContentType={textContentType}
                    returnKeyType={returnKeyType}
                    onSubmitEditing={onSubmitEditing}
                    editable={editable}
                    selectionColor={COLORS.primary}
                    style={styles.input}
                />
                {secure ? (
                    <Pressable
                        onPress={toggleVisibility}
                        hitSlop={10}
                        accessibilityRole="button"
                        accessibilityLabel={
                            hidden ? 'Afficher le mot de passe' : 'Masquer le mot de passe'
                        }
                        style={({ pressed }) => [styles.eyeBtn, pressed && styles.eyeBtnPressed]}
                    >
                        <MaterialCommunityIcons
                            name={hidden ? 'eye-outline' : 'eye-off-outline'}
                            size={19}
                            color={focused ? '#D4D4D8' : '#71717A'}
                        />
                    </Pressable>
                ) : null}
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: {
        gap: 7,
    },
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
    },
    label: {
        color: '#A1A1AA',
        fontSize: 13,
        fontWeight: '600',
    },
    labelFocused: {
        color: '#FAFAFA',
    },
    rightAction: {
        color: '#A1A1AA',
        fontSize: 12,
        fontWeight: '600',
    },
    box: {
        minHeight: 52,
        borderRadius: 13,
        backgroundColor: '#141416',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        paddingHorizontal: 15,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    boxFocused: {
        borderColor: 'rgba(255,255,255,0.34)',
        backgroundColor: '#18181B',
    },
    boxError: {
        borderColor: 'rgba(248,113,113,0.6)',
        backgroundColor: '#1B1214',
    },
    boxDisabled: {
        opacity: 0.65,
    },
    input: {
        flex: 1,
        color: '#FAFAFA',
        fontSize: 15,
        fontWeight: '500',
        paddingVertical: 14,
    },
    eyeBtn: {
        padding: 2,
    },
    eyeBtnPressed: {
        opacity: 0.7,
    },
    error: {
        color: '#F87171',
        fontSize: 12,
        fontWeight: '500',
        paddingHorizontal: 2,
    },
});

export function AuthButton({
    label,
    onPress,
    loading = false,
    disabled = false,
}: {
    label: string;
    onPress: () => void;
    loading?: boolean;
    disabled?: boolean;
}) {
    const isDisabled = disabled || loading;

    return (
        <Pressable
            onPress={onPress}
            disabled={isDisabled}
            accessibilityRole="button"
            accessibilityState={{ disabled: isDisabled, busy: loading }}
            style={({ pressed }) => [
                stylesBtn.btn,
                pressed && !isDisabled && stylesBtn.pressed,
                isDisabled && stylesBtn.disabled,
            ]}
        >
            {loading ? (
                <ActivityIndicator size="small" color="#111111" />
            ) : (
                <Text style={stylesBtn.label}>{label}</Text>
            )}
        </Pressable>
    );
}

const stylesBtn = StyleSheet.create({
    btn: {
        minHeight: 54,
        borderRadius: 13,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 18,
    },
    pressed: {
        opacity: 0.88,
        transform: [{ scale: 0.992 }],
    },
    disabled: {
        opacity: 0.72,
    },
    label: {
        color: '#111111',
        fontSize: 15,
        fontWeight: '800',
        letterSpacing: -0.1,
    },
});
