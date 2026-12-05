import type { Metadata } from 'next';
import { Onboarding } from './onboarding';

export const metadata: Metadata = {
  title: 'Welcome to Koto',
  description: 'Set up Koto, your personal AI companion for learning Japanese.',
};

export default function OnboardingPage() {
  return <Onboarding />;
}
