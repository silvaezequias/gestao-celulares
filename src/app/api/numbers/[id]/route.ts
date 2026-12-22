import { NextResponse } from 'next/server';
import { withUser } from '../../../../lib/server/auth';
import { deleteNumber, invalidate, updateNumber } from '../../../../lib/server/repo';
import { NumberRecordDraft } from '../../../../lib/phones/types';

export const PUT = withUser<{ id: string }>(async (request, _user, { id }) => {
  const draft: NumberRecordDraft = await request.json();
  const rec = await updateNumber(id, draft);
  invalidate();
  return NextResponse.json(rec);
});

export const DELETE = withUser<{ id: string }>(async (_request, _user, { id }) => {
  await deleteNumber(id);
  invalidate();
  return NextResponse.json({ ok: true });
});
