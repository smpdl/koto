import Link from 'next/link';

export function SetupFeedback({ error, next }: { error?: 'expired' | 'failed'; next: string }) {
  if (!error) return null;
  return <div>
    <p role="alert" className="entry-error">{error === 'expired'
      ? 'Your session expired. Sign in again to save your setup.'
      : 'We couldn’t save your setup. Please try again.'}</p>
    {error === 'expired' && <Link className="secondary" href={'/login?next=' + encodeURIComponent(next)}>Sign in</Link>}
  </div>;
}
