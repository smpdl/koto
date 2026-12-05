import type { ReactNode } from 'react';
import { account } from '../auth/session';
import { Workspace } from '../workspace';

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const user = await account();
  if (!user?.setup) return children;
  return <Workspace key={user.id} accountId={user.id} setup={user.setup}>{children}</Workspace>;
}
