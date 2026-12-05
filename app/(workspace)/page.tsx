import { Chat } from '../chat';
import { requireAccount } from '../auth/session';

export default async function Page() {
  await requireAccount('/', true);
  return <Chat />;
}
