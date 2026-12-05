import { Speaking } from '../../voice';
import { requireAccount } from '../../auth/session';

export default async function Page() {
  await requireAccount('/speaking', true);
  return <Speaking />;
}
