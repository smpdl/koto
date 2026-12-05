import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/nunito';
import '@fontsource-variable/noto-sans-jp';
import './globals.css';
import { Workspace } from './workspace';

export const metadata: Metadata = { title: 'Koto — Japanese learning studio', description: 'Read, collect, practice and speak Japanese.' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body><Workspace>{children}</Workspace></body></html>;
}
