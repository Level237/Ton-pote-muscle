import { COLORS } from '@/constants/colors';
import { images } from '@/constants/images';
import {
    forgotPassword,
    formatAuthError,
    loginWithEmail,
} from '@/features/auth/authApi';
import { saveSession } from '@/features/auth/session';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
    Image,
    Keyboard,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AuthField, { AuthButton } from '../components/AuthField';
import GoogleSignInButton from '../components/GoogleSignInButton';

function isEmail(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export default function LoginScreen() {
    const insets = useSafeAreaInsets();
    const passwordRef = useRef<TextInput>(null);

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [remember, setRemember] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
    const [formError, setFormError] = useState<string | null>(null);

    const [resetVisible, setResetVisible] = useState(false);
    const [resetEmail, setResetEmail] = useState('');
    const [resetError, setResetError] = useState<string | null>(null);
    const [resetSent, setResetSent] = useState(false);

    const handleEmailChange = (value: string) => {
        setEmail(value);
        if (errors.email) {
            setErrors((prev) => ({ ...prev, email: undefined }));
        }
        if (formError) {
            setFormError(null);
        }
    };

    const handlePasswordChange = (value: string) => {
        setPassword(value);
        if (errors.password) {
            setErrors((prev) => ({ ...prev, password: undefined }));
        }
        if (formError) {
            setFormError(null);
        }
    };

    const submit = async () => {
        if (submitting) {
            return;
        }
        Keyboard.dismiss();

        const next: typeof errors = {};
        if (!isEmail(email)) {
            next.email = 'Adresse e-mail invalide.';
        }
        if (password.length < 8) {
            next.password = '8 caractères minimum.';
        }
        setErrors(next);
        if (Object.keys(next).length > 0) {
            setFormError(null);
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            return;
        }

        setFormError(null);
        setSubmitting(true);
        try {
            await loginWithEmail(email, password);
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            router.replace('/(home)');
        } catch (error) {
            setSubmitting(false);
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            setFormError(formatAuthError(error));
        }
    };

    const continueWithGoogle = () => {
        if (submitting) {
            return;
        }
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setSubmitting(true);
        void saveSession({ provider: 'google' })
            .then(() => {
                router.replace('/(home)');
            })
            .catch(() => {
                setSubmitting(false);
                setFormError('Connexion impossible pour le moment.');
            });
    };

    const openResetSheet = () => {
        void Haptics.selectionAsync();
        setResetEmail(email.trim());
        setResetError(null);
        setResetSent(false);
        setResetVisible(true);
    };

    const sendResetLink = () => {
        if (!isEmail(resetEmail)) {
            setResetError('Entre une adresse e-mail valide.');
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            return;
        }
        setResetError(null);
        void forgotPassword(resetEmail)
            .then(() => {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setResetSent(true);
            })
            .catch((error: unknown) => {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                setResetError(formatAuthError(error, 'Envoi impossible pour le moment.'));
            });
    };

    return (
        <KeyboardAvoidingView
            style={[styles.root, { paddingTop: insets.top }]}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <StatusBar barStyle="light-content" />

            <View style={styles.header}>
                <Pressable
                    onPress={() => router.back()}
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel="Retour"
                    style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
                >
                    <MaterialCommunityIcons name="arrow-left" size={22} color="#FAFAFA" />
                </Pressable>
            </View>

            <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                    styles.scrollContent,
                    { paddingBottom: Math.max(insets.bottom, 24) },
                ]}
            >
                <View style={styles.main}>
                    <View style={styles.heading}>
                        <Image source={images.logo} style={styles.logo} resizeMode="contain" />
                        <Text style={styles.title}>Connexion</Text>
                    </View>

                    <View style={styles.fields}>
                        <AuthField
                            label="Adresse e-mail"
                            value={email}
                            onChangeText={handleEmailChange}
                            placeholder="nom@exemple.com"
                            keyboardType="email-address"
                            autoComplete="email"
                            textContentType="emailAddress"
                            returnKeyType="next"
                            onSubmitEditing={() => passwordRef.current?.focus()}
                            editable={!submitting}
                            error={errors.email}
                        />
                        <AuthField
                            inputRef={passwordRef}
                            label="Mot de passe"
                            value={password}
                            onChangeText={handlePasswordChange}
                            placeholder="Ton mot de passe"
                            secure
                            autoComplete="password"
                            textContentType="password"
                            returnKeyType="done"
                            onSubmitEditing={submit}
                            editable={!submitting}
                            rightActionLabel="Mot de passe oublié ?"
                            onRightActionPress={openResetSheet}
                            error={errors.password}
                        />
                    </View>

                    <Pressable
                        onPress={() => {
                            void Haptics.selectionAsync();
                            setRemember((current) => !current);
                        }}
                        style={styles.remember}
                        hitSlop={8}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: remember }}
                    >
                        <View style={[styles.check, remember && styles.checkOn]}>
                            {remember ? (
                                <MaterialCommunityIcons name="check" size={13} color="#111111" />
                            ) : null}
                        </View>
                        <Text style={styles.rememberLabel}>Rester connecté sur cet appareil</Text>
                    </Pressable>

                    {formError ? (
                        <View style={styles.errorBanner} accessibilityRole="alert">
                            <MaterialCommunityIcons
                                name="alert-circle-outline"
                                size={18}
                                color="#F87171"
                            />
                            <Text style={styles.errorBannerText}>{formError}</Text>
                        </View>
                    ) : null}

                    <View style={styles.actions}>
                        <AuthButton
                            label="Se connecter"
                            onPress={submit}
                            loading={submitting}
                        />

                        <View style={styles.dividerRow}>
                            <View style={styles.dividerLine} />
                            <Text style={styles.dividerLabel}>ou</Text>
                            <View style={styles.dividerLine} />
                        </View>

                        <GoogleSignInButton onPress={continueWithGoogle} />
                    </View>
                </View>

                <Pressable
                    onPress={() => {
                        void Haptics.selectionAsync();
                        router.replace('/(auth)/register');
                    }}
                    hitSlop={10}
                    style={({ pressed }) => [styles.switchWrap, pressed && styles.pressed]}
                >
                    <Text style={styles.switchLine}>
                        Nouveau ici ?{' '}
                        <Text style={styles.switchLink}>Créer un compte</Text>
                    </Text>
                </Pressable>
            </ScrollView>

            <Modal
                visible={resetVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setResetVisible(false)}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.modalBackdrop}
                >
                    <Pressable
                        style={styles.modalDismiss}
                        onPress={() => setResetVisible(false)}
                    />
                    <View
                        style={[
                            styles.sheet,
                            { paddingBottom: Math.max(insets.bottom, 22) },
                        ]}
                    >
                        <View style={styles.sheetHandle} />
                        <Text style={styles.sheetTitle}>Réinitialiser le mot de passe</Text>
                        <Text style={styles.sheetSub}>
                            {resetSent
                                ? 'Un lien de réinitialisation sera envoyé si un compte existe pour cette adresse.'
                                : 'Entre ton adresse e-mail pour recevoir un lien de réinitialisation.'}
                        </Text>

                        {resetSent ? (
                            <View style={styles.sheetActions}>
                                <Pressable
                                    onPress={() => setResetVisible(false)}
                                    style={({ pressed }) => [
                                        styles.sheetPrimaryBtn,
                                        pressed && styles.pressed,
                                    ]}
                                >
                                    <Text style={styles.sheetPrimaryLabel}>Fermer</Text>
                                </Pressable>
                            </View>
                        ) : (
                            <>
                                <AuthField
                                    label="Adresse e-mail"
                                    value={resetEmail}
                                    onChangeText={(value) => {
                                        setResetEmail(value);
                                        if (resetError) {
                                            setResetError(null);
                                        }
                                    }}
                                    placeholder="nom@exemple.com"
                                    keyboardType="email-address"
                                    autoComplete="email"
                                    returnKeyType="done"
                                    onSubmitEditing={sendResetLink}
                                    error={resetError ?? undefined}
                                />
                                <View style={styles.sheetActions}>
                                    <Pressable
                                        onPress={() => setResetVisible(false)}
                                        style={({ pressed }) => [
                                            styles.sheetSecondaryBtn,
                                            pressed && styles.pressed,
                                        ]}
                                    >
                                        <Text style={styles.sheetSecondaryLabel}>Annuler</Text>
                                    </Pressable>
                                    <Pressable
                                        onPress={sendResetLink}
                                        style={({ pressed }) => [
                                            styles.sheetPrimaryBtn,
                                            pressed && styles.pressed,
                                        ]}
                                    >
                                        <Text style={styles.sheetPrimaryLabel}>Envoyer</Text>
                                    </Pressable>
                                </View>
                            </>
                        )}
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#0D0D0E',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 6,
        paddingBottom: 6,
    },
    backBtn: {
        width: 36,
        height: 36,
        alignItems: 'flex-start',
        justifyContent: 'center',
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'space-between',
        paddingHorizontal: 22,
        paddingTop: 12,
    },
    main: {
        flexShrink: 0,
    },
    heading: {
        alignItems: 'center',
        gap: 14,
        marginBottom: 32,
    },
    logo: {
        width: 48,
        height: 48,
    },
    title: {
        color: '#FAFAFA',
        fontSize: 26,
        lineHeight: 32,
        fontWeight: '800',
        letterSpacing: -0.5,
        textAlign: 'center',
    },
    fields: {
        gap: 18,
    },
    remember: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginTop: 18,
        marginBottom: 22,
        alignSelf: 'flex-start',
    },
    check: {
        width: 19,
        height: 19,
        borderRadius: 6,
        borderWidth: 1.5,
        borderColor: '#3F3F46',
        backgroundColor: '#141416',
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkOn: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    rememberLabel: {
        color: '#D4D4D8',
        fontSize: 13,
        fontWeight: '500',
    },
    errorBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: '#1E1315',
        borderWidth: 1,
        borderColor: 'rgba(248,113,113,0.24)',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
        marginBottom: 16,
    },
    errorBannerText: {
        flex: 1,
        color: '#FCA5A5',
        fontSize: 13,
        fontWeight: '600',
        lineHeight: 18,
    },
    actions: {
        gap: 14,
    },
    dividerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginVertical: 2,
    },
    dividerLine: {
        flex: 1,
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    dividerLabel: {
        color: '#71717A',
        fontSize: 12,
        fontWeight: '600',
    },
    switchWrap: {
        marginTop: 32,
        paddingVertical: 10,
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
    pressed: {
        opacity: 0.78,
    },
    modalBackdrop: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0,0,0,0.68)',
    },
    modalDismiss: {
        flex: 1,
    },
    sheet: {
        backgroundColor: '#141416',
        borderTopLeftRadius: 22,
        borderTopRightRadius: 22,
        paddingHorizontal: 20,
        paddingTop: 10,
    },
    sheetHandle: {
        width: 38,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#3F3F46',
        alignSelf: 'center',
        marginBottom: 18,
    },
    sheetTitle: {
        color: '#FAFAFA',
        fontSize: 20,
        fontWeight: '800',
        letterSpacing: -0.4,
    },
    sheetSub: {
        marginTop: 6,
        marginBottom: 20,
        color: '#A1A1AA',
        fontSize: 14,
        lineHeight: 20,
    },
    sheetActions: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 20,
    },
    sheetSecondaryBtn: {
        flex: 1,
        minHeight: 48,
        borderRadius: 12,
        backgroundColor: '#1E1E22',
        alignItems: 'center',
        justifyContent: 'center',
    },
    sheetSecondaryLabel: {
        color: '#E4E4E7',
        fontSize: 15,
        fontWeight: '700',
    },
    sheetPrimaryBtn: {
        flex: 1,
        minHeight: 48,
        borderRadius: 12,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    sheetPrimaryLabel: {
        color: '#111111',
        fontSize: 15,
        fontWeight: '800',
    },
});
