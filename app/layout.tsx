import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/nunito';
import '@fontsource-variable/noto-sans-jp';
import './globals.css';

export const metadata: Metadata = { title: 'Koto — Japanese learning studio', description: 'Read, collect, practice and speak Japanese.', icons: '/koto-nobg.png' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
