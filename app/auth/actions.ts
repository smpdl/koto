'use server';

import { redirect, RedirectType } from 'next/navigation';
import { client } from './session';
import { destination } from './destination';

export async function authenticate(mode: 'register' | 'login', email: string, password: string, next: string) {
  if ((mode !== 'register' && mode !== 'login') || typeof email !== 'string' || email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== 'string' ||
      !password || password.length > 256 || (mode === 'register' && password.length < 8)) return 'invalid';

  const db = await client();
  const { data, error } = mode === 'register'
    ? await db.auth.signUp({ email, password })
    : await db.auth.signInWithPassword({ email, password });
  if (error) return error.code === 'email_not_confirmed' ? 'confirm' : 'failed';
  if (!data.session) return 'confirm';
  redirect(destination(next), RedirectType.replace);
}

export async function resendConfirmation(email: string) {
  if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return false;
  const db = await client();
  const { error } = await db.auth.resend({ type: 'signup', email });
  return !error;
}

export async function verifyCode(email: string, token: string, next: string) {
  if (typeof email !== 'string' || typeof token !== 'string' || !/^\d{6}$/.test(token)) return false;
  const db = await client();
  const { error } = await db.auth.verifyOtp({ email, token, type: 'email' });
  if (error) return false;
  redirect(destination(next), RedirectType.replace);
}

export async function signOut() {
  const db = await client();
  const { error } = await db.auth.signOut({ scope: 'local' });
  if (error) return false;
  redirect('/login', RedirectType.replace);
}
