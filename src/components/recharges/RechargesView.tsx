'use client';

import React, { useMemo, useState } from 'react';
import { BellRing, CalendarCheck, CheckCircle2, History, Search } from 'lucide-react';
import { useStore } from '../../lib/phones/store';
import { NumberRecord } from '../../lib/phones/types';
import { numberMatchesQuery } from '../../lib/phones/search';
import { formatMoney } from '../../lib/phones/recharges';
import { EmptyState, SearchField } from '../ui/bits';
import { AlertSettingsSheet, RechargeFormSheet, RechargeHistoryItem, StatusRow } from './parts';
import { useRecharges } from './useRecharges';

const monthLabel = (m: string) =>
  new Date(`${m}-15T12:00:00Z`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export function RechargesView() {
  const { numbers, recharges } = useStore();
  const { alerts, upcoming } = useRecharges();
  const [query, setQuery] = useState('');
  const [month, setMonth] = useState('');
  const [recharging, setRecharging] = useState<{ number?: NumberRecord } | null>(null);
  const [configuring, setConfiguring] = useState(false);

  const byId = useMemo(() => new Map(numbers.map((n) => [n.id, n])), [numbers]);
  const months = useMemo(() => [...new Set(recharges.map((r) => r.date.slice(0, 7)))].sort().reverse(), [recharges]);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return recharges.filter((r) => {
      if (month && !r.date.startsWith(month)) return false;
      if (!q) return true;
      const n = byId.get(r.numberId);
      return (
        (!!n && numberMatchesQuery(n.number, q)) ||
        [n?.owner, n?.carrier, r.notes, r.createdBy].some((t) => t?.toLowerCase().includes(q))
      );
    });
  }, [recharges, byId, query, month]);
  const total = list.reduce((sum, r) => sum + (r.amountCents ?? 0), 0);
  const openForm = (number: NumberRecord) => setRecharging({ number });

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight text-zinc-900 sm:text-3xl">Recargas</h1>
          <p className="mt-0.5 text-sm text-zinc-500">Histórico de recargas e alertas dos números pré-pagos.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setConfiguring(true)} className="btn-secondary">
            <BellRing className="h-4 w-4" /> Alertas
          </button>
          <button onClick={() => setRecharging({})} className="btn-primary">
            <CalendarCheck className="h-4 w-4" /> Registrar recarga
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="space-y-6">
          <section>
            <h2 className="mb-2 text-sm font-semibold">
              Em alerta <span className="font-normal text-zinc-400">{alerts.length}</span>
            </h2>
            {alerts.length === 0 ? (
              <p className="flex items-center gap-2 rounded-3xl bg-white px-4 py-4 text-sm text-zinc-500 ring-1 ring-zinc-200/70">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Nenhum número precisa de recarga agora.
              </p>
            ) : (
              <ul className="max-h-[32rem] divide-y divide-zinc-100 overflow-y-auto rounded-3xl bg-white ring-1 ring-zinc-200/70">
                {alerts.map((s) => (
                  <StatusRow key={s.record.id} status={s} onRecharge={openForm} />
                ))}
              </ul>
            )}
          </section>
          {upcoming.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-semibold">
                Próximos 30 dias <span className="font-normal text-zinc-400">{upcoming.length}</span>
              </h2>
              <ul className="max-h-[24rem] divide-y divide-zinc-100 overflow-y-auto rounded-3xl bg-white ring-1 ring-zinc-200/70">
                {upcoming.map((s) => (
                  <StatusRow key={s.record.id} status={s} onRecharge={openForm} />
                ))}
              </ul>
            </section>
          )}
        </div>

        <section>
          <h2 className="mb-2 text-sm font-semibold">Histórico</h2>
          {recharges.length === 0 ? (
            <EmptyState icon={History} title="Nenhuma recarga registrada" />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_12rem]">
                <SearchField value={query} onChange={setQuery} placeholder="Buscar número, setor, operadora" />
                <select aria-label="Mês" className="field h-12 rounded-2xl" value={month} onChange={(e) => setMonth(e.target.value)}>
                  <option value="">Todos os meses</option>
                  {months.map((m) => (
                    <option key={m} value={m}>
                      {monthLabel(m)}
                    </option>
                  ))}
                </select>
              </div>
              <p className="my-2.5 text-xs text-zinc-500">
                {list.length} {list.length === 1 ? 'recarga' : 'recargas'} · {formatMoney(total)}
              </p>
              {list.length === 0 ? (
                <EmptyState icon={Search} title="Nada encontrado" />
              ) : (
                <ul className="divide-y divide-zinc-100 rounded-3xl bg-white ring-1 ring-zinc-200/70">
                  {list.map((r) => (
                    <RechargeHistoryItem key={r.id} recharge={r} number={byId.get(r.numberId)} />
                  ))}
                </ul>
              )}
            </>
          )}
        </section>
      </div>

      {recharging && <RechargeFormSheet number={recharging.number} onClose={() => setRecharging(null)} />}
      {configuring && <AlertSettingsSheet onClose={() => setConfiguring(false)} />}
    </div>
  );
}
