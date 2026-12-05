'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import { BookOpen, Library, Menu, Mic, PanelLeftClose, Pencil, Settings, UserRound, X } from 'lucide-react';
import { createContext, useContext, useEffect, useRef, useState, type MouseEvent, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { defaultLearner, learnerStorageKey, levels, readLearner, type Learner } from './data';

import { proficiencyLevels, type OnboardingInput } from './onboarding/profile';

const LearnerContext = createContext<[Learner, Dispatch<SetStateAction<Learner>>]>([defaultLearner, () => {}]);
export const useLearner = () => useContext(LearnerContext);
const SoundContext = createContext({ enabled: true, setEnabled: (_value: boolean) => {} });
export const useInteractionSounds = () => useContext(SoundContext);

const links = [
  { href: '/', label: 'Learn', Icon: BookOpen },
  { href: '/practice', label: 'Vocabulary', Icon: Library },
  { href: '/speaking', label: 'Speaking', Icon: Mic },
  { href: '/writing', label: 'Writing', Icon: Pencil },
  { href: '/settings', label: 'Settings', Icon: Settings },
];
const profile = { href: '/profile', label: 'Profile', Icon: UserRound };

function Navigation({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  function item({ href, label, Icon }: typeof profile) {
    return <Link key={href} href={href} className="nav-link" aria-label={label} aria-current={pathname === href ? 'page' : undefined} onClick={onNavigate} data-sound="tick">
      <Icon size={20} aria-hidden="true" /><span className="nav-label" aria-hidden="true">{label}</span>
    </Link>;
  }
  return <nav className="workspace-nav" aria-label="Main navigation">
    <div className="nav-sections">{links.map(item)}</div>
    <div className="nav-profile">{item(profile)}</div>
  </nav>;
}

function Brand({ inert }: { inert?: boolean }) {
  return <Link inert={inert} className="brand" href="/" aria-label="Koto home" data-sound="tick">
    <Image src="/koto-nobg.png" alt="" width={56} height={56} />
    <span className="brand-wordmark" aria-hidden="true">koto</span>
  </Link>;
}

export function Workspace({ children, accountId, setup }: {
  children: ReactNode;
  accountId: string;
  setup: OnboardingInput;
}) {
  const storageKey = `${learnerStorageKey}.${accountId}`;
  const [legacy, setLegacy] = useState<Learner | null>(null);
  const [importError, setImportError] = useState('');

  const pathname = usePathname();
  const [learner, setLearner] = useState(defaultLearner);
  const activeLearner = { ...learner, onboarding: setup, level: levels[proficiencyLevels.indexOf(setup.proficiency)] };
  const state: [Learner, Dispatch<SetStateAction<Learner>>] = [activeLearner, setLearner];
  const [ready, setReady] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const audio = useRef<{ click: HTMLAudioElement; complete: HTMLAudioElement } | null>(null);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 761px)');
    const closeOnDesktop = () => { if (desktop.matches) setDrawer(false); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  useEffect(() => {
    if (!ready || !enabled) return;
    const clips = {
      click: new Audio('/sounds/click.mp3'),
      complete: new Audio('/sounds/quiz-complete.mp3'),
    };
    audio.current = clips;
    return () => {
      clips.click.pause();
      clips.complete.pause();
      audio.current = null;
    };
  }, [enabled, ready]);

  function sound(event: MouseEvent<HTMLDivElement>) {
    const clips = audio.current;
    if (!enabled || !clips || !(event.target instanceof Element)) return;
    const control = event.target.closest('button.primary, [data-sound]');
    if (!control || control.matches(':disabled, [aria-disabled="true"]')) return;
    try {
      const clip = control.getAttribute('data-sound') === 'complete' ? clips.complete : clips.click;
      if (clip === clips.complete) clips.click.pause();
      clip.currentTime = 0;
      void clip.play().catch(() => {});
    } catch {}
  }

  useEffect(() => {
    try {
      const stored = readLearner(localStorage.getItem(storageKey));
      setLearner(stored);
      if (stored.legacyDecision !== 'imported' && stored.legacyDecision !== 'declined') {
        const previous = readLearner(localStorage.getItem(learnerStorageKey));
        if (previous.saved.length || previous.history.length) setLegacy(previous);
      }
      setCollapsed(localStorage.getItem('koto.sidebar.collapsed') === 'true');
      setEnabled(localStorage.getItem('koto.sounds.enabled') !== 'false');
    } catch {}
    setReady(true);
  }, [storageKey]);

  useEffect(() => {
    if (ready) {
      try { localStorage.setItem(storageKey, JSON.stringify(learner)); } catch {}
    }
  }, [learner, ready, storageKey]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem('koto.sidebar.collapsed', String(collapsed));
      localStorage.setItem('koto.sounds.enabled', String(enabled));
    } catch {}
  }, [collapsed, enabled, ready]);

  function resolveImport(accept: boolean) {
    if (!legacy) return;
    try {
      let updated: Learner = { ...learner, legacyDecision: accept ? 'imported' : 'declined' };
      if (accept) {
        const sessions = new Map([...legacy.history, ...learner.history].map(session =>
          [JSON.stringify([session.date, session.answers.map(answer => [answer.term, answer.correct])]), session]));
        updated = {
          ...updated,
          saved: [...new Set([...learner.saved, ...legacy.saved])],
          history: [...sessions.values()].sort((a, b) => Date.parse(b.date) - Date.parse(a.date)),
        };
      }
      localStorage.setItem(storageKey, JSON.stringify(updated));
      setLearner(updated);
      setLegacy(null);
      setImportError('');
    } catch {
      setImportError('Could not update your saved progress. Please try again.');
    }
  }

  return <LearnerContext.Provider value={state}>
    <SoundContext.Provider value={{ enabled, setEnabled }}>
      <div className="workspace" data-collapsed={collapsed} onClickCapture={sound}>
        <a className="skip" href="#main">Skip to content</a>
        <aside className="sidebar" id="desktop-sidebar" onClick={event => {
          if (!collapsed && event.target instanceof Element && !event.target.closest('a, button')) {
            setCollapsed(true);
          }
        }}>
          <div className="sidebar-header">
            <Brand inert={collapsed} />
            <button className={collapsed ? "rail-expand" : "secondary icon-button"} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} aria-controls="desktop-sidebar" onClick={() => setCollapsed(value => !value)} data-sound="tick">
              {!collapsed && <PanelLeftClose size={19} />}
            </button>
          </div>
          <Navigation pathname={pathname} />
        </aside>
        <header className="mobile-bar">
          <Dialog.Root open={drawer} onOpenChange={setDrawer}>
            <Dialog.Trigger className="secondary icon-button" aria-label="Open navigation" data-sound="tick"><Menu size={20} /></Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="overlay drawer-overlay" />
              <Dialog.Content className="drawer" aria-describedby={undefined}>
                <div className="drawer-header"><Dialog.Title>Navigation</Dialog.Title><Dialog.Close className="secondary icon-button" aria-label="Close navigation" data-sound="tick"><X size={20} /></Dialog.Close></div>
                <Navigation pathname={pathname} onNavigate={() => setDrawer(false)} />
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          <Brand />
        </header>
        <main id="main" className="main">
          {legacy && <section className="card section-card legacy-import">
            <h2>Bring over your progress?</h2>
            <p>Import the vocabulary and practice history saved in this browser before you signed in.</p>
            <div className="actions">
              <button className="primary" onClick={() => resolveImport(true)}>Import progress</button>
              <button className="secondary" onClick={() => resolveImport(false)}>Dismiss</button>
            </div>
            {importError && <p role="alert">{importError}</p>}
          </section>}
          {ready ? children : <p role="status">Loading workspace…</p>}
        </main>
      </div>
    </SoundContext.Provider>
  </LearnerContext.Provider>;
}
