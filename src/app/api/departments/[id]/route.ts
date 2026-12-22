import { NextResponse } from 'next/server';
import { withUser } from '../../../../lib/server/auth';
import { deleteDepartment, invalidate, renameDepartment } from '../../../../lib/server/repo';

export const PATCH = withUser<{ id: string }>(async (request, _user, { id }) => {
  const { name } = await request.json();
  const trimmed = (name ?? '').trim();
  if (!trimmed) {
    return NextResponse.json({ error: 'Nome obrigatório' }, { status: 400 });
  }
  const department = await renameDepartment(id, trimmed);
  invalidate();
  return NextResponse.json(department);
});

export const DELETE = withUser<{ id: string }>(async (_request, _user, { id }) => {
  await deleteDepartment(id);
  invalidate();
  return NextResponse.json({ ok: true });
});
