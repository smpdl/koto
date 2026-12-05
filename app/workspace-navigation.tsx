import Image from 'next/image';
import Link from 'next/link';
import { BookOpen, Library, Mic, Pencil, Settings, UserRound } from 'lucide-react';

const links = [
  { href: '/', label: 'Learn', Icon: BookOpen },
  { href: '/practice', label: 'Vocabulary', Icon: Library },
  { href: '/speaking', label: 'Speaking', Icon: Mic },
  { href: '/writing', label: 'Writing', Icon: Pencil },
  { href: '/settings', label: 'Settings', Icon: Settings },
];
const profile = { href: '/profile', label: 'Profile', Icon: UserRound };

export function Navigation({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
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

export function Brand() {
  return <Link className="brand" href="/" aria-label="Koto home" data-sound="tick">
    <Image src="/koto-nobg.png" alt="" width={56} height={56} />
    <span className="brand-wordmark" aria-hidden="true">koto</span>
  </Link>;
}

