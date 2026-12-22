import { NextResponse } from 'next/server';
import { withUser } from '../../../../lib/server/auth';
import { deleteRecharge, invalidate } from '../../../../lib/server/repo';

export const DELETE = withUser<{ id: string }>(async (_request, _user, { id }) => {
  await deleteRecharge(id);
  invalidate();
  return NextResponse.json({ ok: true });
});
