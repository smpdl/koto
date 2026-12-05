import Writing from './content';
import { requireAccount } from '../../auth/session';

export default async function Page() {
  await requireAccount('/writing', true);
  return <Writing />;
}
