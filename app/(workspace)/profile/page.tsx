import { Profile } from '../../review';
import { requireAccount } from '../../auth/session';

export default async function Page() {
  await requireAccount('/profile', true);
  return <Profile />;
}
