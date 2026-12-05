'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { authenticate, resendConfirmation, verifyCode } from '../auth/actions';

export function LoginForm({ next }: { next: string }) {
  const [mode, setMode] = useState<'login' | 'register' | 'confirm'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [cooldown, setCooldown] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const changedMode = useRef(false);

  useEffect(() => {
    if (changedMode.current) heading.current?.focus();
  }, [mode]);

  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(() => setCooldown(false), 60_000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  function changeMode(value: typeof mode) {
    changedMode.current = true;
    setMode(value);
    setMessage('');
    setNotice('');
    setPassword('');
    setCode('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setMessage('');
    setNotice('');
    try {
      if (mode === 'confirm') {
        if (await verifyCode(email.trim(), code, next) === false) {
          setMessage('That code is incorrect or expired. Check it or request a new one.');
        }
        return;
      }
      const result = await authenticate(mode, email.trim(), password, next);
      if (result === 'confirm') {
        setCooldown(mode === 'register');
        changeMode('confirm');
      } else if (mode === 'register') {
        setMessage('Could not create an account. Check your details or try signing in.');
      } else {
        setMessage('Could not sign in. Check your email and password and try again.');
      }
    } catch {
      setMessage('Could not reach Koto. Please try again.');
    } finally {
      setPending(false);
    }
  }

  async function resend() {
    if (pending || cooldown) return;
    setPending(true);
    setMessage('');
    setNotice('');
    try {
      if (await resendConfirmation(email.trim())) {
        setCooldown(true);
        setCode('');
        setNotice('A new code was sent.');
      } else setMessage('Could not resend the code. Please try again shortly.');
    } catch {
      setMessage('Could not reach Koto. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return <>
    <h1 ref={heading} tabIndex={-1}>
      {mode === 'confirm' ? 'Verify your email' : mode === 'register' ? 'Create your account' : 'Sign in to Koto'}
    </h1>
    {mode === 'confirm' && <p className="muted">Enter the code sent to {email.trim()} to continue.</p>}
    <form className="entry-form" onSubmit={submit}>
      {mode === 'confirm'
        ? <label>Verification code<input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} pattern="[0-9]{6}" required /></label>
        : <>
          <label>Email address<input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} maxLength={254} required /></label>
          <label>Password<input key={mode} type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={password} onChange={event => setPassword(event.target.value)} minLength={mode === 'register' ? 8 : undefined} maxLength={256} required /></label>
          {mode === 'register' && <p className="muted">Use at least 8 characters.</p>}
        </>}
      <button className="primary" disabled={pending}>{pending ? 'Please wait…' : mode === 'confirm' ? 'Verify email' : mode === 'register' ? 'Create account' : 'Sign in'}</button>
      {message && <p role="alert" className="entry-error">{message}</p>}
      {notice && <p role="status">{notice}</p>}
      {mode === 'confirm' && <div className="actions">
        <button type="button" className="secondary" disabled={pending} onClick={() => changeMode('login')}>Back to sign in</button>
        <button type="button" className="secondary" disabled={pending || cooldown} onClick={() => void resend()}>Resend code</button>
      </div>}
    </form>
    {mode !== 'confirm' && <p className="access-switch">
      {mode === 'login' ? 'New to Koto?' : 'Already have an account?'}{' '}
      <button type="button" disabled={pending} onClick={() => changeMode(mode === 'login' ? 'register' : 'login')}>
        {mode === 'login' ? 'Create an account' : 'Sign in'}
      </button>
    </p>}
  </>;
}
