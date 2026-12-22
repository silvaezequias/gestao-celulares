import { redirect } from 'next/navigation';
import { LoginForm } from '../../components/auth/LoginForm';
import { getCurrentUser, setupNeedsToken } from '../../lib/server/auth';
import { authStore } from '../../lib/server/auth-store';

export const metadata = { title: 'Entrar · Gestão de Celulares' };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect('/');
  const firstAccess = (await authStore.countUsers()) === 0;
  return (
    <LoginForm
      mode={firstAccess ? 'setup' : 'login'}
      needsToken={setupNeedsToken}
      tokenMissing={setupNeedsToken && !process.env.SETUP_TOKEN}
    />
  );
}
