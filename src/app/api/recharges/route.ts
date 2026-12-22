import { NextResponse } from 'next/server';
import { fail, withUser } from '../../../lib/server/auth';
import { createRecharge, getAppData, invalidate } from '../../../lib/server/repo';
import { isValidDate, needsRecharge, todayIso } from '../../../lib/phones/recharges';

export async function GET() {
  return NextResponse.json((await getAppData()).recharges);
}

export const POST = withUser(async (request, user) => {
  const body = await request.json();
  if (!isValidDate(body?.date)) return fail('Data inválida');
  if (body.date > todayIso()) return fail('A data da recarga não pode ser no futuro');
  const amount = body.amountCents;
  if (amount != null && (!Number.isInteger(amount) || amount < 0 || amount > 10_000_000)) return fail('Valor inválido');
  if (body.notes != null && (typeof body.notes !== 'string' || body.notes.length > 500)) return fail('Observação inválida');

  const record = (await getAppData()).numbers.find((n) => n.id === body.numberId);
  if (!record) return fail('Número não encontrado', 404);
  if (!needsRecharge(record)) return fail('Esse número não usa recarga (fixo ou pós-pago)');

  const recharge = await createRecharge(
    { numberId: record.id, date: body.date, amountCents: amount ?? undefined, notes: body.notes ?? undefined },
    user.name
  );
  invalidate();
  return NextResponse.json(recharge);
});
