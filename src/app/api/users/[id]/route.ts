import { NextResponse } from 'next/server';
import { allowAttempt, clearAttempts, fail, hashPassword, startSession, userFieldsError, verifyPassword, withUser } from '../../../../lib/server/auth';
import { authStore } from '../../../../lib/server/auth-store';

// Altera nome e/ou senha. Trocar a senha derruba as sessões abertas do usuário.
export const PUT = withUser<{ id: string }>(async (request, me, params) => {
  const id = decodeURIComponent(params.id);
  const body = await request.json();
  const name = body?.name === undefined ? undefined : String(body.name).trim();
  const password = body?.password || undefined;
  const error = userFieldsError({ name, password });
  if (error) return fail(error);

  const user = await authStore.findUser(id);
  if (!user) return fail('Usuário não encontrado', 404);

  const isMe = id === me.id;
  if (password && isMe) {
    if (!(await allowAttempt(id))) return fail('Muitas tentativas. Aguarde 15 minutos e tente de novo.', 429);
    if (!(await verifyPassword(String(body.currentPassword ?? '').slice(0, 200), user.passwordHash))) {
      return fail('A senha atual está incorreta', 403);
    }
    await clearAttempts(id);
  }

  await authStore.updateUser(id, {
    ...(name !== undefined ? { name } : {}),
    ...(password ? { passwordHash: await hashPassword(password) } : {}),
  });
  if (password) {
    await authStore.deleteUserSessions(id);
    if (isMe) await startSession(id);
  }
  return NextResponse.json({ id, name: name ?? user.name });
});

export const DELETE = withUser<{ id: string }>(async (_request, me, params) => {
  const id = decodeURIComponent(params.id);
  // também garante que sempre sobre pelo menos um usuário
  if (id === me.id) return fail('Você não pode remover o próprio acesso');
  if (!(await authStore.findUser(id))) return fail('Usuário não encontrado', 404);
  await authStore.deleteUser(id);
  return NextResponse.json({ ok: true });
});
