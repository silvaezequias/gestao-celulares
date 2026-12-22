import { NextResponse } from 'next/server';
import { fail, hashPassword, normalizeLogin, userFieldsError, withUser } from '../../../lib/server/auth';
import { authStore } from '../../../lib/server/auth-store';

export const POST = withUser(async (request) => {
  const body = await request.json();
  const login = normalizeLogin(body?.login);
  const name = String(body?.name ?? '').trim();
  const password = body?.password ?? '';
  const error = userFieldsError({ login, name, password });
  if (error) return fail(error);
  if (!(await authStore.createUser({ id: login, name, passwordHash: await hashPassword(password) }))) {
    return fail('Esse usuário já existe', 409);
  }
  return NextResponse.json({ id: login, name });
});
