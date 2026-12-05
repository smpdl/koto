import { Practice } from '../../review';
import { requireAccount } from '../../auth/session';

export default async function Page() {
  await requireAccount('/practice', true);
  return <Practice />;
}
