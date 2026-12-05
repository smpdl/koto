import Image from 'next/image';
import type { ReactNode } from 'react';

export function EntryShell({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <main className={`entry-shell ${className}`}>
    <header className="brand"><Image src="/koto-nobg.png" alt="" width={56} height={56} /><span className="brand-wordmark">koto</span></header>
    <section className="card entry-card">{children}</section>
  </main>;
}
