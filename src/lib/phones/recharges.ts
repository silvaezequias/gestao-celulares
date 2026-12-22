import { AlertRule, AlertSettings, NumberRecord, Recharge } from './types';

// Regras de recarga e alertas. Só funções puras: usadas no servidor e na tela.

// A recarga vale 90 dias; o aviso sai 10 dias antes.
export const DEFAULT_ALERTS: AlertSettings = {
  alertNever: true,
  rules: [
    { id: 'default-80', name: 'Recarga chegando no prazo', days: 80, level: 'warning', enabled: true },
    { id: 'default-90', name: 'Prazo de recarga vencido', days: 90, level: 'critical', enabled: true },
  ],
};

/** hoje (AAAA-MM-DD) no horário de Brasília, igual no servidor e no navegador */
export function todayIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

const DAY = 86400000;
const utc = (iso: string) => new Date(`${iso}T00:00:00.000Z`).getTime();

export function addDays(iso: string, days: number): string {
  return new Date(utc(iso) + days * DAY).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((utc(to) - utc(from)) / DAY);
}

export function isValidDate(iso: unknown): iso is string {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const t = utc(iso);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === iso;
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function formatMoney(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** "30", "30,50", "R$ 1.250,00" -> centavos; undefined se vazio; null se inválido */
export function parseMoney(raw: string): number | undefined | null {
  const text = raw.replace(/R\$|\s/g, '');
  if (!text) return undefined;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(text) || /^\d+(,\d{1,2})?$/.test(text)) {
    return Math.round(Number(text.replace(/\./g, '').replace(',', '.')) * 100);
  }
  if (/^\d+\.\d{1,2}$/.test(text)) return Math.round(Number(text) * 100);
  return null;
}

/** fixo e pós-pago não têm recarga */
export function needsRecharge(record: NumberRecord): boolean {
  return record.kind !== 'fixo' && record.plan !== 'pos';
}

export interface RechargeStatus {
  record: NumberRecord;
  last?: Recharge;
  /** dias desde a última recarga */
  elapsed?: number;
  /** alerta ativo agora */
  alert?: { name: string; level: AlertRule['level'] };
  /** próxima regra que vai disparar */
  next?: { rule: AlertRule; date: string; inDays: number };
}

// `history` são as recargas desse número, da mais nova pra mais antiga.
export function rechargeStatus(
  record: NumberRecord,
  history: Recharge[],
  settings: AlertSettings,
  today: string
): RechargeStatus | null {
  if (!needsRecharge(record)) return null;
  const last = history[0];
  const muted = !!record.alertsMuted;
  if (!last) {
    const alert = settings.alertNever && !muted ? { name: 'Sem recarga registrada', level: 'warning' as const } : undefined;
    return { record, alert };
  }

  const elapsed = daysBetween(last.date, today);
  if (muted) return { record, last, elapsed };

  const carrier = record.carrier?.trim().toLowerCase();
  const rules = settings.rules
    .filter((r) => r.enabled && (!r.carrier || r.carrier.trim().toLowerCase() === carrier))
    .sort((a, b) => a.days - b.days || Number(a.level === 'critical') - Number(b.level === 'critical'));
  const active = rules.filter((r) => r.days <= elapsed).at(-1);
  const upcoming = rules.find((r) => r.days > elapsed);
  return {
    record,
    last,
    elapsed,
    alert: active && { name: active.name, level: active.level },
    next: upcoming && { rule: upcoming, date: addDays(last.date, upcoming.days), inDays: upcoming.days - elapsed },
  };
}

export function historyByNumber(recharges: Recharge[]): Map<string, Recharge[]> {
  const map = new Map<string, Recharge[]>();
  for (const r of recharges) {
    const list = map.get(r.numberId);
    if (list) list.push(r);
    else map.set(r.numberId, [r]);
  }
  for (const list of map.values()) list.sort((a, b) => b.date.localeCompare(a.date));
  return map;
}

/** críticos primeiro; dentro de cada nível, há mais tempo sem recarga primeiro */
export function sortAlerts(list: RechargeStatus[]): RechargeStatus[] {
  const weight = (s: RechargeStatus) => (s.alert?.level === 'critical' ? 0 : 1);
  return [...list].sort((a, b) => weight(a) - weight(b) || (b.elapsed ?? -1) - (a.elapsed ?? -1));
}

export interface MonthTotal {
  /** AAAA-MM */
  month: string;
  count: number;
  cents: number;
}

export function monthlyTotals(recharges: Recharge[], today: string, months = 12): MonthTotal[] {
  const [y, m] = today.split('-').map(Number);
  const out = Array.from({ length: months }, (_, i) => ({
    month: new Date(Date.UTC(y, m - months + i, 1)).toISOString().slice(0, 7),
    count: 0,
    cents: 0,
  }));
  for (const r of recharges) {
    const slot = out.find((o) => o.month === r.date.slice(0, 7));
    if (!slot) continue;
    slot.count += 1;
    slot.cents += r.amountCents ?? 0;
  }
  return out;
}
