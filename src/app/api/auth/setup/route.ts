import { NextResponse } from 'next/server';
import { allowAttempt, fail, hashPassword, normalizeLogin, setupTokenOk, startSession, userFieldsError } from '../../../../lib/server/auth';
import { authStore } from '../../../../lib/server/auth-store';

// Cria o primeiro usuário. Deixa de funcionar assim que existir algum.
export async function POST(request: Request) {
  if ((await authStore.countUsers()) > 0) return fail('O primeiro acesso já foi configurado', 403);
  const body = await request.json().catch(() => null);
  if (!(await allowAttempt('setup'))) return fail('Muitas tentativas. Aguarde 15 minutos e tente de novo.', 429);
  if (!setupTokenOk(body?.token)) return fail('Código de instalação incorreto', 403);

  const login = normalizeLogin(body?.login);
  const name = String(body?.name ?? '').trim();
  const password = body?.password ?? '';
  const error = userFieldsError({ login, name, password });
  if (error) return fail(error);

  if (!(await authStore.createUser({ id: login, name, passwordHash: await hashPassword(password) }))) {
    return fail('Esse usuário já existe', 409);
  }
  await startSession(login);
  return NextResponse.json({ id: login, name });
}
