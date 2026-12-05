import Settings from './content';
import { requireAccount } from '../../auth/session';

export default async function Page() {
  const { email } = await requireAccount('/settings', true);
  return <Settings email={email} />;
}
