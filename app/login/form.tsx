'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { authenticate, resendConfirmation } from '../auth/actions';

export function LoginForm({ next, confirmation }: { next: string; confirmation?: string }) {
  const [mode, setMode] = useState(confirmation === 'invalid' ? 'resend' : 'login');
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState(confirmation === 'verified' ? 'Email verified. You can sign in now.' : '');
  const [cooldown, setCooldown] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const busy = useRef(false);
  const changed = useRef(false);
  const waiting = mode === 'check';
  const resending = waiting || mode === 'resend';
  const registering = mode === 'register';

  useEffect(() => {
    if (changed.current) heading.current?.focus();
  }, [mode]);

  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(() => setCooldown(false), 60_000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  function changeMode(value: string) {
    changed.current = true;
    setMode(value);
    setMessage('');
    setNotice('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || (resending && cooldown)) return;
    const password = String(new FormData(event.currentTarget).get('password') ?? '');
    busy.current = true;
    setPending(true);
    setMessage('');
    setNotice('');
    let navigating = false;
    try {
      const result = resending
        ? await resendConfirmation(email.trim(), next)
        : await authenticate(registering ? 'register' : 'login', email.trim(), password, next);

      if (typeof result === 'object') {
        window.location.replace(result.redirectTo);
        navigating = true;
      } else if (result === 'confirm' || result === 'sent') {
        changeMode('check');
        if (registering || resending) setCooldown(true);
        if (resending) setNotice('If confirmation is still needed, a new email is on its way.');
      } else if (result === 'rate_limited' || result === 'email_rate_limited') {
        setMessage(result === 'email_rate_limited'
          ? 'Koto has reached its email sending limit. If you already received a confirmation email, use that link. Otherwise, try again later.'
          : 'Too many attempts. Please try again later.');
        if (resending) setCooldown(true);
      } else if (result === 'weak_password') {
        setMessage('Choose a stronger password and try again.');
      } else if (result === 'invalid') {
        setMessage('Check your email address and password requirements.');
      } else if (result === 'credentials') {
        setMessage('That email and password did not match. Check them and try again.');
      } else if (result === 'setup_unavailable') {
        setMessage('You’re signed in, but Koto couldn’t load your learning setup. Try again shortly.');
      } else if (result === 'failed') {
        setMessage(resending ? 'Could not send a confirmation email. Try again shortly.'
          : registering ? 'Could not create your account. Try again shortly.'
          : 'Could not sign in. Try again shortly.');
      }
    } catch {
      setMessage('Could not reach Koto. Please try again.');
    } finally {
      if (!navigating) {
        busy.current = false;
        setPending(false);
      }
    }
  }

  return <>
    <h1 ref={heading} tabIndex={-1}>{waiting ? 'Check your email' : mode === 'resend' ? 'Request a new confirmation email' : registering ? 'Create your account' : 'Sign in to Koto'}</h1>
    {notice && <p role="status">{notice}</p>}
    {waiting && <p className="muted">If confirmation is needed for {email.trim()}, open the email and select Confirm email address. Check your spam folder if you don’t see it.</p>}
    {mode === 'resend' && <p className="muted">The link may have expired or already been used. If you already confirmed your email, sign in.</p>}
    <form key={mode} className="entry-form" onSubmit={submit}>
      {!waiting && <label>Email address<input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} maxLength={254} required /></label>}
      {!resending && <label>Password<input name="password" type="password" autoComplete={registering ? 'new-password' : 'current-password'} minLength={registering ? 8 : undefined} maxLength={256} required aria-describedby={registering ? 'password-hint' : undefined} /></label>}
      {registering && <p id="password-hint" className="muted">Use at least 8 characters.</p>}
      {message && <p role="alert" className="entry-error">{message}</p>}
      <button className="primary" disabled={pending || (resending && cooldown)}>{pending ? 'Please wait…' : resending ? 'Resend confirmation email' : registering ? 'Create account' : 'Sign in'}</button>
      {resending && cooldown && <p className="muted">Please wait before requesting another email.</p>}
    </form>
    <p className="access-switch">
      <button type="button" disabled={pending} onClick={() => changeMode(mode === 'login' ? 'register' : 'login')}>
        {mode === 'login' ? 'Create an account' : 'Back to sign in'}
      </button>
    </p>
  </>;
}
