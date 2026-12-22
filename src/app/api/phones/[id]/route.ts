import { NextResponse } from 'next/server';
import { withUser } from '../../../../lib/server/auth';
import { deletePhone, invalidate, updatePhone } from '../../../../lib/server/repo';
import { PhoneDraft } from '../../../../lib/phones/types';

export const PUT = withUser<{ id: string }>(async (request, _user, { id }) => {
  const draft: PhoneDraft = await request.json();
  const phone = await updatePhone(id, draft);
  invalidate();
  return NextResponse.json(phone);
});

export const DELETE = withUser<{ id: string }>(async (_request, _user, { id }) => {
  await deletePhone(id);
  invalidate();
  return NextResponse.json({ ok: true });
});
