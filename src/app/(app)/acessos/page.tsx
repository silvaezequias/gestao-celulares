import { redirect } from 'next/navigation';
import { UsersView } from '../../../components/auth/UsersView';
import { getCurrentUser } from '../../../lib/server/auth';
import { authStore } from '../../../lib/server/auth-store';

export default async function Page() {
  // a lista de usuários é a única tela que não abre sem login
  const me = await getCurrentUser();
  if (!me) redirect('/login');
  const users = (await authStore.listUsers()).map(({ id, name }) => ({ id, name }));
  return <UsersView me={me} initialUsers={users} />;
}
