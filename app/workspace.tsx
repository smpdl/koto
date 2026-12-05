'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import { BookOpen, Library, Menu, Mic, PanelLeftClose, Pencil, Settings, UserRound, X } from 'lucide-react';
import { createContext, useContext, useEffect, useRef, useState, type MouseEvent, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { defaultLearner, readLearner, type Learner } from './data';

const storageKey = 'koto.learner.v1';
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
  return <Link inert={inert} className="brand" href="/" aria-label="Koto home" data-sound="tick">Koto</Link>;
}

export function Workspace({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const state = useState(defaultLearner);
  const [learner, setLearner] = state;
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
      setLearner(readLearner(localStorage.getItem(storageKey)));
      setCollapsed(localStorage.getItem('koto.sidebar.collapsed') === 'true');
      setEnabled(localStorage.getItem('koto.sounds.enabled') !== 'false');
    } catch {}
    setReady(true);
  }, [setLearner]);

  useEffect(() => {
    if (ready) {
      try { localStorage.setItem(storageKey, JSON.stringify(learner)); } catch {}
    }
  }, [learner, ready]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem('koto.sidebar.collapsed', String(collapsed));
      localStorage.setItem('koto.sounds.enabled', String(enabled));
    } catch {}
  }, [collapsed, enabled, ready]);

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
        <main id="main" className="main">{children}</main>
      </div>
    </SoundContext.Provider>
  </LearnerContext.Provider>;
}
