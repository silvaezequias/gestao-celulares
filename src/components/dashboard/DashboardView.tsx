'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { BellRing, CheckCircle2 } from 'lucide-react';
import { useStore } from '../../lib/phones/store';
import { kindInfo, NumberRecord } from '../../lib/phones/types';
import { buildRows } from '../../lib/phones/numbers';
import { formatMoney, monthlyTotals } from '../../lib/phones/recharges';
import { rowCarrier } from '../numbers/NumbersView';
import { AlertSettingsSheet, RechargeFormSheet, StatusRow } from '../recharges/parts';
import { useRecharges } from '../recharges/useRecharges';
import { BarList, Card, MonthColumns, StatTile } from './charts';

const SHOWN = 3;

function countBy<T>(list: T[], key: (item: T) => string) {
  const map = new Map<string, number>();
  for (const item of list) map.set(key(item), (map.get(key(item)) ?? 0) + 1);
  return [...map].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
}

export function DashboardView() {
  const { phones, numbers, recharges } = useStore();
  const { today, alerts, upcoming, statuses } = useRecharges();
  const [measure, setMeasure] = useState<'count' | 'cents'>('count');
  const [recharging, setRecharging] = useState<NumberRecord | null>(null);
  const [configuring, setConfiguring] = useState(false);

  const rows = useMemo(() => buildRows(numbers, phones), [numbers, phones]);
  const months = useMemo(() => monthlyTotals(recharges, today), [recharges, today]);
  const current = months[months.length - 1];
  const inUse = rows.filter((r) => r.usages.length > 0).length;
  const critical = alerts.filter((a) => a.alert?.level === 'critical').length;
  const countText = (n: number) => `${n} ${n === 1 ? 'recarga' : 'recargas'}`;

  const byCarrier = useMemo(() => {
    // "Claro" e "CLARO" são a mesma operadora
    return countBy(rows, (r) => rowCarrier(r)?.trim().toUpperCase() || 'Sem operadora');
  }, [rows]);
  const byKind = useMemo(() => countBy(rows, (r) => (r.kind === 'chip' ? 'Chip' : kindInfo(r.kind).label)), [rows]);
  const usage = [
    { label: 'WhatsApp', value: rows.filter((r) => r.usages.some((u) => u.isNormal)).length },
    { label: 'WhatsApp Business', value: rows.filter((r) => r.usages.some((u) => u.isBusiness)).length },
    { label: 'Sem WhatsApp nem Business', value: rows.filter((r) => !r.usages.some((u) => u.isNormal || u.isBusiness)).length },
    { label: 'Fora de aparelho', value: rows.length - inUse },
    { label: 'Não cadastrados', value: rows.filter((r) => !r.record).length },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight text-zinc-900 sm:text-3xl">Painel</h1>
          <p className="mt-0.5 text-sm text-zinc-500">Visão geral dos números e das recargas.</p>
        </div>
        <button onClick={() => setConfiguring(true)} className="btn-secondary shrink-0">
          <BellRing className="h-4 w-4" /> Alertas
        </button>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Números" value={rows.length} hint={`${statuses.size} pré-pagos cadastrados`} />
        <StatTile label="Em uso nos aparelhos" value={inUse} hint={`${rows.length - inUse} fora de aparelho`} />
        <StatTile label="Em alerta de recarga" value={alerts.length} hint={`${critical} ${critical === 1 ? 'crítico' : 'críticos'}`} />
        <StatTile label="Recargas neste mês" value={current.count} hint={`${formatMoney(current.cents)} registrados`} />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Card
          title="Recargas nos últimos 12 meses"
          action={
            <div className="inline-flex rounded-full bg-zinc-100 p-0.5">
              {(
                [
                  ['count', 'Quantidade'],
                  ['cents', 'Valor'],
                ] as const
              ).map(([v, l]) => (
                <button
                  key={v}
                  onClick={() => setMeasure(v)}
                  aria-pressed={measure === v}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    measure === v ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          }
        >
          <MonthColumns
            caption="Recargas por mês"
            // em reais, pra escala do eixo cair em números redondos
            data={months.map((m) => ({
              month: m.month,
              value: measure === 'count' ? m.count : m.cents / 100,
              detail: `${countText(m.count)} · ${formatMoney(m.cents)}`,
            }))}
            format={(v) => (measure === 'count' ? String(v) : `R$ ${v.toLocaleString('pt-BR')}`)}
          />
        </Card>

        <Card
          title={alerts.length ? 'Precisam de recarga' : 'Próximos prazos'}
          action={
            <Link href="/recargas" className="text-xs font-semibold text-accent hover:underline">
              Ver todos
            </Link>
          }
        >
          {alerts.length === 0 && (
            <p className="mb-2 flex items-center gap-2 text-sm text-zinc-500">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Nenhum número em alerta.
            </p>
          )}
          <ul className="-mx-4 divide-y divide-zinc-100">
            {(alerts.length ? alerts : upcoming).slice(0, SHOWN).map((s) => (
              <StatusRow key={s.record.id} status={s} onRecharge={setRecharging} />
            ))}
          </ul>
          {alerts.length > SHOWN && <p className="mt-2 text-xs text-zinc-500">e mais {alerts.length - SHOWN}</p>}
        </Card>
      </div>

      <div className="mt-3 grid grid-cols-1 items-start gap-3 md:grid-cols-3">
        <Card title="Por operadora">
          <BarList items={byCarrier} total={rows.length} />
        </Card>
        <Card title="Por tipo">
          <BarList items={byKind} total={rows.length} />
        </Card>
        <Card title="Uso dos números">
          <BarList items={usage} total={rows.length} />
        </Card>
      </div>

      {recharging && <RechargeFormSheet number={recharging} onClose={() => setRecharging(null)} />}
      {configuring && <AlertSettingsSheet onClose={() => setConfiguring(false)} />}
    </div>
  );
}
