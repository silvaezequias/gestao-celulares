import { AppShell } from '../../components/shell/AppShell';
import { StoreProvider } from '../../lib/phones/store';
import { getCurrentUser } from '../../lib/server/auth';
import { getAppData } from '../../lib/server/repo';

// Consultar é livre: `user` vem nulo pra quem não entrou, e o login é pedido na
// hora de salvar (ver lib/phones/store).
export default async function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [user, data] = await Promise.all([getCurrentUser(), getAppData()]);

  return (
    <StoreProvider initial={data} initialUser={user}>
      <AppShell>{children}</AppShell>
    </StoreProvider>
  );
}
