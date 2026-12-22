import { NextResponse } from 'next/server';
import { withUser } from '../../../lib/server/auth';
import { createPhone, getAppData, invalidate } from '../../../lib/server/repo';
import { PhoneDraft } from '../../../lib/phones/types';

export async function GET() {
  const { phones } = await getAppData();
  return NextResponse.json(phones);
}

export const POST = withUser(async (request) => {
  const draft: PhoneDraft = await request.json();
  const phone = await createPhone(draft);
  invalidate();
  return NextResponse.json(phone);
});
