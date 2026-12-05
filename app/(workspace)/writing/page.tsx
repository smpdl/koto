import Writing from './content';
import { requireAccount } from '../../auth/session';

export default async function Page() {
  const user = await requireAccount('/writing', true);
  return <Writing accountId={user.id} />;
}
