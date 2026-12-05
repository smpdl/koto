import './access.css';
import Image from 'next/image';
import { BookOpen, Library, Mic } from 'lucide-react';
import type { ReactNode } from 'react';

export function AccessShell({ children }: { children: ReactNode }) {
  return <main className="access-page">
    <div className="access-shell">
      <section className="entry-card access-form">{children}</section>
      <section className="access-intro" aria-labelledby="access-intro-title">
        <header className="brand">
          <Image src="/koto-nobg.png" alt="" width={56} height={56} />
          <span className="brand-wordmark">koto</span>
        </header>
        <div>
          <h2 id="access-intro-title">A companion for learning Japanese.</h2>
          <p>Bring the Japanese you’re reading or studying. Koto helps you make sense of it, save what you want to remember, and practice it again.</p>
          <ul className="access-features">
            <li><BookOpen size={20} aria-hidden="true" /> Read Japanese and look up words in context</li>
            <li><Library size={20} aria-hidden="true" /> Save vocabulary and review it in quick quizzes</li>
            <li><Mic size={20} aria-hidden="true" /> Practice speaking and writing</li>
          </ul>
        </div>
      </section>
    </div>
  </main>;
}
