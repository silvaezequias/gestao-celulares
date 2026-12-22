import { NextResponse } from 'next/server';
import { allowAttempt, clearAttempts, fail, normalizeLogin, startSession, verifyPassword } from '../../../../lib/server/auth';
import { authStore } from '../../../../lib/server/auth-store';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const login = normalizeLogin(body?.login);
  const password = body?.password;
  if (!login || login.length > 80 || typeof password !== 'string' || !password || password.length > 200) {
    return fail('Informe usuário e senha');
  }
  if (!(await allowAttempt(login))) return fail('Muitas tentativas. Aguarde 15 minutos e tente de novo.', 429);

  const user = await authStore.findUser(login);
  if (!(await verifyPassword(password, user?.passwordHash)) || !user) {
    if ((await authStore.countUsers()) === 0) return fail('Ainda não há usuários. Abra a página /login para criar o primeiro.', 409);
    return fail('Usuário ou senha incorretos', 403);
  }

  await clearAttempts(login);
  await startSession(login);
  return NextResponse.json({ id: user.id, name: user.name });
}
