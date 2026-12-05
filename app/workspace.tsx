'use client';

import { usePathname } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import { Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { proficiencyToLevel, type Level } from './data';

import { Brand, Navigation } from './workspace-navigation';
import { useWorkspaceAudio } from './workspace-audio';
import type { OnboardingInput } from './onboarding/profile';

const LearnerContext = createContext<[{ level: Level; onboarding?: OnboardingInput }]>([{ level: 'N5' }]);
export const useLearner = () => useContext(LearnerContext);
const SoundContext = createContext({ enabled: true, setEnabled: (_value: boolean) => {} });
export const useInteractionSounds = () => useContext(SoundContext);

export function Workspace({ children, setup }: {
  children: ReactNode;
  setup: OnboardingInput;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 761px)');
    const closeOnDesktop = () => { if (desktop.matches) setDrawer(false); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  const [displayReady, setDisplayReady] = useState(false);
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem('koto.sidebar.collapsed') === 'true');
      setEnabled(localStorage.getItem('koto.sounds.enabled') !== 'false');
    } catch {}
    setDisplayReady(true);
  }, []);

  useEffect(() => {
    if (!displayReady) return;
    try {
      localStorage.setItem('koto.sidebar.collapsed', String(collapsed));
      localStorage.setItem('koto.sounds.enabled', String(enabled));
    } catch {}
  }, [collapsed, enabled, displayReady]);

  const sound = useWorkspaceAudio(displayReady, enabled);

  return <LearnerContext.Provider value={[{ onboarding: setup, level: proficiencyToLevel[setup.proficiency] }]}>
    <SoundContext.Provider value={{ enabled, setEnabled }}>
      <div className="workspace" data-collapsed={collapsed} onClickCapture={sound}>
        <a className="skip" href="#main">Skip to content</a>
        <aside className="sidebar" id="desktop-sidebar">
          <div className="sidebar-header">
            <Brand />
            <button className="secondary icon-button" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} aria-controls="desktop-sidebar" onClick={() => setCollapsed(value => !value)} data-sound="tick">
              {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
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
        <main id="main" className="main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </SoundContext.Provider>
  </LearnerContext.Provider>;
}
