import { imageWelcome } from '../constants/image';

export type OnboardingData = {
    id: string;
    line1: string;
    line2: string;
    accent: string;
    description: string;
    image: (typeof imageWelcome)['onboarding1'];
};

export const ONBOARDING_DATA: OnboardingData[] = [
    {
        id: 'live',
        line1: 'Tu t’entraînes',
        line2: 'pour de ',
        accent: 'vrai.',
        description: 'Le player te guide, exercice après exercice. Le timer tourne. Tu bouges. Tu ne coches pas une case.',
        image: imageWelcome.onboarding1,
    },
    {
        id: 'solo',
        line1: 'Un programme.',
        line2: 'À ton ',
        accent: 'rythme.',
        description: '14, 21 ou 28 jours, puis c’est fini. Tu commences le jour où tu es prêt. Personne ne court à ta place.',
        image: imageWelcome.onboarding2,
    },
    {
        id: 'challenge',
        line1: "Chalenges d'autres  ",
        line2: " " ,
        accent: 'membres.',
        description: 'Tout le monde a les mêmes dates. Pour monter de palier, seuls les lives tenus comptent.',
        image: imageWelcome.onboarding3,
    },
];
