import { formatAuthError, registerWithEmail } from '@/features/auth/authApi';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AuthField, { AuthButton } from '../components/AuthField';
import GoogleSignInButton from '../components/GoogleSignInButton';

function isEmail(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export default function RegisterScreen() {
    const insets = useSafeAreaInsets();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [errors, setErrors] = useState<{
        name?: string;
        email?: string;
        password?: string;
        confirm?: string;
    }>({});

    const submit = async () => {
        if (submitting) {
            return;
        }
        const next: typeof errors = {};
        if (name.trim().length < 2) {
            next.name = 'Entre ton prénom ou un pseudo.';
        }
        if (!isEmail(email)) {
            next.email = 'Adresse e-mail invalide.';
        }
        if (password.length < 8) {
            next.password = '8 caractères minimum.';
        }
        if (confirm !== password) {
            next.confirm = 'Les mots de passe ne correspondent pas.';
        }
        setErrors(next);
        if (Object.keys(next).length > 0) {
            setFormError(null);
            return;
        }

        setFormError(null);
        setSubmitting(true);
        try {
            await registerWithEmail(name, email, password);
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.replace('/(goal)/gender');
        } catch (error) {
            setSubmitting(false);
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            setFormError(formatAuthError(error, 'Inscription impossible pour le moment.'));
        }
    };

    const continueWithGoogle = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.replace('/(goal)/gender');
    };

    return (
        <KeyboardAvoidingView
            style={[styles.root, { paddingTop: insets.top }]}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <StatusBar barStyle="light-content" />

            <View style={styles.header}>
                <Pressable onPress={() => router.back()} hitSlop={10} style={styles.back}>
                    <MaterialCommunityIcons name="chevron-left" size={26} color="#FAFAFA" />
                </Pressable>
            </View>

            <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                    styles.body,
                    { paddingBottom: Math.max(insets.bottom, 24) },
                ]}
            >
                <View style={styles.heading}>
                    <Text style={styles.title}>Créer un compte</Text>
                    <Text style={styles.subtitle}>
                        Quelques secondes pour enregistrer tes séances et ta progression.
                    </Text>
                </View>

                <View style={styles.fields}>
                    <AuthField
                        label="Prénom ou pseudo"
                        value={name}
                        onChangeText={setName}
                        placeholder="Ex. Karim"
                        autoCapitalize="words"
                        autoComplete="name"
                        error={errors.name}
                    />
                    <AuthField
                        label="Adresse e-mail"
                        value={email}
                        onChangeText={setEmail}
                        placeholder="nom@exemple.com"
                        keyboardType="email-address"
                        autoComplete="email"
                        error={errors.email}
                    />
                    <AuthField
                        label="Mot de passe"
                        value={password}
                        onChangeText={setPassword}
                        placeholder="8 caractères minimum"
                        secure
                        autoComplete="password-new"
                        error={errors.password}
                    />
                    <AuthField
                        label="Confirmer le mot de passe"
                        value={confirm}
                        onChangeText={setConfirm}
                        placeholder="Retape le mot de passe"
                        secure
                        autoComplete="password-new"
                        error={errors.confirm}
                    />
                </View>

                {formError ? <Text style={styles.formError}>{formError}</Text> : null}

                <View style={styles.actions}>
                    <AuthButton label="Créer mon compte" onPress={submit} loading={submitting} />
                    <GoogleSignInButton label="S’inscrire avec Google" onPress={continueWithGoogle} />
                </View>

                <Pressable
                    onPress={() => router.replace('/(auth)/login')}
                    hitSlop={8}
                    style={styles.switchWrap}
                >
                    <Text style={styles.switchLine}>
                        Déjà inscrit ?{' '}
                        <Text style={styles.switchLink}>Se connecter</Text>
                    </Text>
                </Pressable>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#0D0D0E',
    },
    header: {
        paddingHorizontal: 12,
        paddingTop: 4,
        paddingBottom: 4,
    },
    back: {
        width: 36,
        height: 36,
        alignItems: 'center',
        justifyContent: 'center',
    },
    body: {
        paddingHorizontal: 22,
        paddingTop: 10,
    },
    heading: {
        gap: 6,
        marginBottom: 24,
    },
    title: {
        color: '#FAFAFA',
        fontSize: 30,
        lineHeight: 35,
        fontWeight: '800',
        letterSpacing: -0.6,
    },
    subtitle: {
        color: '#A1A1AA',
        fontSize: 15,
        lineHeight: 22,
    },
    fields: {
        gap: 15,
        marginBottom: 22,
    },
    formError: {
        color: '#F87171',
        fontSize: 13,
        fontWeight: '600',
        marginBottom: 14,
    },
    actions: {
        gap: 12,
    },
    switchWrap: {
        marginTop: 22,
        alignItems: 'center',
    },
    switchLine: {
        color: '#A1A1AA',
        fontSize: 14,
    },
    switchLink: {
        color: '#FAFAFA',
        fontWeight: '700',
    },
});
