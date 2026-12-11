import { peekBootTarget } from '@/features/auth/session';
import OnboardingScreen from '@/features/onboarding/screens/OnboardingScreen';
import { Redirect } from 'expo-router';

export default function Index() {
    const target = peekBootTarget();
    if (target === 'dashboard') {
        return <Redirect href="/(home)" />;
    }
    if (target === 'auth') {
        return <Redirect href="/(auth)" />;
    }
    return <OnboardingScreen />;
}