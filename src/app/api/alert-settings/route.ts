import { NextResponse } from 'next/server';
import { fail, withUser } from '../../../lib/server/auth';
import { invalidate, saveAlertSettings } from '../../../lib/server/repo';
import { AlertRule } from '../../../lib/phones/types';

export const PUT = withUser(async (request) => {
  const body = await request.json();
  if (!Array.isArray(body?.rules) || body.rules.length > 20) return fail('Lista de alertas inválida');

  const rules: AlertRule[] = [];
  for (const raw of body.rules) {
    const name = String(raw?.name ?? '').trim();
    const carrier = String(raw?.carrier ?? '').trim();
    if (!name || name.length > 60) return fail('Dê um nome (até 60 caracteres) para cada alerta');
    if (!Number.isInteger(raw.days) || raw.days < 1 || raw.days > 730) return fail('Os dias precisam ficar entre 1 e 730');
    if (carrier.length > 40) return fail('Operadora inválida');
    rules.push({
      id: String(raw.id ?? '').slice(0, 40) || crypto.randomUUID(),
      name,
      days: raw.days,
      level: raw.level === 'critical' ? 'critical' : 'warning',
      ...(carrier ? { carrier } : {}),
      enabled: !!raw.enabled,
    });
  }
  const saved = await saveAlertSettings({ rules, alertNever: !!body.alertNever });
  invalidate();
  return NextResponse.json(saved);
});
