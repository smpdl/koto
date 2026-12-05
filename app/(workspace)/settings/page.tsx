import Settings from './content';
import { requireAccount } from '../../auth/session';

export default async function Page() {
  await requireAccount('/settings', true);
  return <Settings />;
}
