'use server';

import { redirect, RedirectType } from 'next/navigation';
import { client } from './session';
import { readLearnerProfile } from './learner-profile';
import { destination, onboardingDestination } from './destination';

function validEmail(email: unknown): email is string {
  return typeof email === 'string' && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function confirmationUrl(next: string) {
  const origin = process.env.KOTO_SITE_URL ?? (process.env.VERCEL_URL ? 'https://' + process.env.VERCEL_URL : undefined);
  const url = new URL('/auth/confirm', origin ?? 'http://localhost:3000');
  url.searchParams.set('next', destination(next));
  return url.href;
}

export async function authenticate(mode: 'register' | 'login', email: string, password: string, next: string) {
  if ((mode !== 'register' && mode !== 'login') || !validEmail(email) || typeof password !== 'string' ||
      !password || password.length > 256 || (mode === 'register' && password.length < 8)) return 'invalid';

  const db = await client();
  const { data, error } = mode === 'register'
    ? await db.auth.signUp({ email, password, options: { emailRedirectTo: confirmationUrl(next) } })
    : await db.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === 'over_email_send_rate_limit') return 'email_rate_limited';
    if (error.status === 429) return 'rate_limited';
    if (error.code === 'email_not_confirmed') return 'confirm';
    if (error.code === 'weak_password') return 'weak_password';
    if (mode === 'register' && ['user_already_exists', 'email_exists'].includes(error.code ?? '')) return 'confirm';
    if (error.code === 'invalid_credentials') return 'credentials';
    return 'failed';
  }
  if (!data.session) return 'confirm';
  try {
    const setup = await readLearnerProfile(db, data.session.user.id);
    return { redirectTo: setup ? destination(next) : onboardingDestination(next) };
  } catch {
    return 'setup_unavailable';
  }
}

export async function resendConfirmation(email: string, next: string) {
  if (!validEmail(email)) return 'invalid';
  const db = await client();
  const { error } = await db.auth.resend({
    type: 'signup',
    email,
    options: { emailRedirectTo: confirmationUrl(next) },
  });
  if (error?.code === 'over_email_send_rate_limit') return 'email_rate_limited';
  if (error?.status === 429) return 'rate_limited';
  if (error && !['user_not_found', 'email_already_confirmed'].includes(error.code ?? '')) return 'failed';
  return 'sent';
}

export async function signOut() {
  const db = await client();
  const { error } = await db.auth.signOut({ scope: 'local' });
  if (error) return false;
  redirect('/login', RedirectType.replace);
}
