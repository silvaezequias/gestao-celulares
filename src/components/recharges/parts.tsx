'use client';

import React, { useState } from 'react';
import { AlertTriangle, BellOff, BellRing, CalendarCheck, CheckCircle2, CircleAlert, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../../lib/phones/store';
import { AlertLevel, AlertRule, MUTED_REASONS, MutedReason, NumberRecord, Recharge } from '../../lib/phones/types';
import { formatPhoneNumber } from '../../lib/phones/format';
import { formatDate, formatMoney, needsRecharge, parseMoney, RechargeStatus, todayIso } from '../../lib/phones/recharges';
import { ConfirmSheet, Sheet } from '../ui/Sheet';

export const daysText = (n: number) => (n === 0 ? 'hoje' : n === 1 ? 'há 1 dia' : `há ${n} dias`);
export const inDaysText = (n: number) => (n === 1 ? 'amanhã' : `em ${n} dias`);

const LEVEL: Record<AlertLevel, { icon: React.ElementType; cls: string }> = {
  critical: { icon: CircleAlert, cls: 'bg-zinc-900 text-white ring-zinc-900' },
  warning: { icon: AlertTriangle, cls: 'bg-white text-zinc-900 ring-zinc-900' },
};

/** motivo de os alertas estarem desligados */
export const mutedLabel = (n: NumberRecord) =>
  MUTED_REASONS.find((m) => m.reason === n.mutedReason)?.label ?? 'Alertas desligados';

export function RechargeBadge({ status }: { status?: RechargeStatus }) {
  if (!status) return null;
  const base = 'inline-flex max-w-full items-center gap-1 rounded-full px-1.5 py-px text-[10px] font-semibold ring-1';
  if (status.alert) {
    const { icon: Icon, cls } = LEVEL[status.alert.level];
    return (
      <span className={`${base} ${cls}`}>
        <Icon className="h-2.5 w-2.5 shrink-0" />
        <span className="truncate">{status.alert.name}</span>
      </span>
    );
  }
  if (status.record.alertsMuted) {
    return (
      <span className={`${base} bg-zinc-50 text-zinc-500 ring-zinc-200`}>
        <BellOff className="h-2.5 w-2.5" /> {mutedLabel(status.record)}
      </span>
    );
  }
  if (!status.last) return null;
  return (
    <span className={`${base} bg-zinc-100 text-zinc-600 ring-zinc-200`}>
      <CheckCircle2 className="h-2.5 w-2.5" /> Recarga em dia
    </span>
  );
}

/** linha de um número em alerta (ou com prazo chegando), com o atalho de recarga */
export function StatusRow({ status, onRecharge }: { status: RechargeStatus; onRecharge: (n: NumberRecord) => void }) {
  const { record, last, elapsed, next } = status;
  const [muting, setMuting] = useState(false);
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-mono text-[15px] font-semibold tracking-tight">{formatPhoneNumber(record.number)}</p>
        <p className="truncate text-xs text-zinc-500">
          {[
            !status.alert && next && `alerta ${inDaysText(next.inDays)}`,
            last && `recarregado ${daysText(elapsed!)}`,
            record.owner,
            record.carrier,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {status.alert && (
          <div className="mt-1">
            <RechargeBadge status={status} />
          </div>
        )}
      </div>
      <button onClick={() => onRecharge(record)} className="btn-secondary h-9 shrink-0 px-3 text-xs">
        <CalendarCheck className="h-3.5 w-3.5" /> Recarregar
      </button>
      <button
        onClick={() => setMuting(true)}
        title="Não alertar mais"
        aria-label={`Não alertar mais sobre ${formatPhoneNumber(record.number)}`}
        className="-ml-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
      >
        <BellOff className="h-4 w-4" />
      </button>
      {muting && <MuteSheet number={record} onClose={() => setMuting(false)} />}
    </li>
  );
}

/** liga ou desliga os alertas de um número, guardando o motivo */
export function MuteSheet({ number, onClose }: { number: NumberRecord; onClose: () => void }) {
  const { updateNumber } = useStore();
  const [saving, setSaving] = useState(false);

  const save = async (alertsMuted: boolean, mutedReason?: MutedReason) => {
    setSaving(true);
    try {
      await updateNumber(number.id, { ...number, alertsMuted, mutedReason });
      onClose();
    } catch {
      setSaving(false);
    }
  };

  const options: { reason?: MutedReason; label: string; hint?: string }[] = [
    ...MUTED_REASONS,
    { label: 'Outro motivo', hint: 'Só desliga os alertas.' },
  ];
  return (
    <Sheet title="Não alertar sobre este número" onClose={onClose} size="sm">
      <p className="text-sm text-zinc-500">
        <span className="font-mono font-semibold text-zinc-800">{formatPhoneNumber(number.number)}</span> sai da lista de
        alertas. O histórico de recargas continua guardado. Qual é o motivo?
      </p>
      <div className="mt-4 space-y-2">
        {options.map((o) => {
          const active = !!number.alertsMuted && number.mutedReason === o.reason;
          return (
            <button
              key={o.label}
              disabled={saving}
              aria-pressed={active}
              onClick={() => save(true, o.reason)}
              className={`block w-full rounded-2xl px-4 py-3 text-left ring-1 transition hover:bg-zinc-50 disabled:opacity-50 ${
                active ? 'ring-2 ring-zinc-900' : 'ring-zinc-200'
              }`}
            >
              <span className="block text-sm font-semibold">{o.label}</span>
              {o.hint && <span className="block text-xs text-zinc-500">{o.hint}</span>}
            </button>
          );
        })}
      </div>
      {number.alertsMuted && (
        <button disabled={saving} onClick={() => save(false)} className="btn-secondary mt-4 w-full">
          <BellRing className="h-4 w-4" /> Voltar a alertar
        </button>
      )}
    </Sheet>
  );
}

export function RechargeHistoryItem({ recharge, number }: { recharge: Recharge; number?: NumberRecord }) {
  const { removeRecharge } = useStore();
  const [confirming, setConfirming] = useState(false);
  const details = [
    number?.owner,
    number?.carrier,
    recharge.createdBy && `registrada por ${recharge.createdBy}`,
    recharge.notes,
  ].filter(Boolean);
  return (
    <li className="flex items-center gap-3 px-4 py-2.5 text-sm">
      <span className="w-[82px] shrink-0 tabular-nums text-zinc-600">{formatDate(recharge.date)}</span>
      <div className="min-w-0 flex-1">
        {number && <p className="font-mono font-semibold tracking-tight">{formatPhoneNumber(number.number)}</p>}
        {details.length > 0 && <p className="break-words text-xs text-zinc-500">{details.join(' · ')}</p>}
      </div>
      <span className="shrink-0 font-medium tabular-nums">
        {recharge.amountCents != null ? formatMoney(recharge.amountCents) : <span className="text-zinc-400">sem valor</span>}
      </span>
      <button
        onClick={() => setConfirming(true)}
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-200 hover:text-zinc-900"
        aria-label={`Excluir recarga de ${formatDate(recharge.date)}`}
      >
        <Trash2 className="h-4 w-4" />
      </button>
      {confirming && (
        <ConfirmSheet
          title="Excluir recarga?"
          message={`A recarga de ${formatDate(recharge.date)} sai do histórico e os alertas são recalculados.`}
          onClose={() => setConfirming(false)}
          onConfirm={() => removeRecharge(recharge.id)}
        />
      )}
    </li>
  );
}

export function RechargeFormSheet({ number, onClose }: { number?: NumberRecord; onClose: () => void }) {
  const { numbers, addRecharge } = useStore();
  const options = numbers
    .filter(needsRecharge)
    .sort((a, b) => (a.owner ?? '').localeCompare(b.owner ?? '', 'pt-BR') || a.number.localeCompare(b.number));
  const [numberId, setNumberId] = useState(number?.id ?? '');
  const [date, setDate] = useState(todayIso());
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountCents = parseMoney(amount);
    if (amountCents === null) return setError('Valor inválido. Exemplo: 30,00');
    setSaving(true);
    setError(null);
    try {
      await addRecharge({ numberId, date, amountCents, notes: notes.trim() || undefined });
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  };

  return (
    <Sheet
      title="Registrar recarga"
      onClose={onClose}
      footer={
        <button type="submit" form="recharge-form" disabled={saving} className="btn-primary w-full">
          <CalendarCheck className="h-4 w-4" /> {saving ? 'Salvando…' : 'Registrar'}
        </button>
      }
    >
      <form id="recharge-form" onSubmit={submit} className="space-y-4 pt-1">
        {number ? (
          <p className="rounded-xl bg-zinc-50 px-3 py-2 text-sm ring-1 ring-inset ring-zinc-100">
            <span className="font-mono font-semibold">{formatPhoneNumber(number.number)}</span>
            {number.owner && <span className="text-zinc-500"> · {number.owner}</span>}
          </p>
        ) : (
          <label className="block">
            <span className="label">Número</span>
            <select required className="field" value={numberId} onChange={(e) => setNumberId(e.target.value)}>
              <option value="">Escolha um número pré-pago</option>
              {options.map((n) => (
                <option key={n.id} value={n.id}>
                  {[formatPhoneNumber(n.number), n.owner, n.carrier].filter(Boolean).join(' · ')}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="label">Data</span>
            <input type="date" required className="field" max={todayIso()} value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="block">
            <span className="label">Valor (opcional)</span>
            <input inputMode="decimal" className="field" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="30,00" />
          </label>
        </div>
        <label className="block">
          <span className="label">Observação (opcional)</span>
          <input className="field" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        {error && (
          <p role="alert" className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-zinc-900 ring-2 ring-zinc-900">
            {error}
          </p>
        )}
      </form>
    </Sheet>
  );
}

export function AlertSettingsSheet({ onClose }: { onClose: () => void }) {
  const { alertSettings, saveAlertSettings, numbers } = useStore();
  // dias como texto enquanto edita, pra permitir apagar o campo
  const [rules, setRules] = useState(alertSettings.rules.map((r) => ({ ...r, days: String(r.days) })));
  const [alertNever, setAlertNever] = useState(alertSettings.alertNever);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const carriers = [
    ...new Set([...numbers.map((n) => n.carrier), ...rules.map((r) => r.carrier)].filter((c): c is string => !!c)),
  ].sort();

  const patch = (id: string, change: Partial<(typeof rules)[number]>) =>
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, ...change } : r)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await saveAlertSettings({
        alertNever,
        rules: rules.map((r): AlertRule => ({ ...r, days: Number(r.days) })).sort((a, b) => a.days - b.days),
      });
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  };

  return (
    <Sheet
      title="Alertas de recarga"
      onClose={onClose}
      size="lg"
      fullOnMobile
      footer={
        <button type="submit" form="alerts-form" disabled={saving} className="btn-primary w-full">
          {saving ? 'Salvando…' : 'Salvar alertas'}
        </button>
      }
    >
      <form id="alerts-form" onSubmit={submit} className="space-y-4 pt-1">
        <p className="text-sm leading-relaxed text-zinc-500">
          Cada alerta dispara um número de dias depois da última recarga e some quando você registra uma nova. Se mais de um
          valer ao mesmo tempo, aparece o de prazo maior.
        </p>

        {rules.map((r) => (
          <fieldset key={r.id} className={`rounded-2xl p-3.5 ring-1 ring-zinc-200 ${r.enabled ? '' : 'bg-zinc-50'}`}>
            <div className="flex items-center gap-3">
              <label className="flex flex-1 items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-zinc-900"
                  checked={r.enabled}
                  onChange={(e) => patch(r.id, { enabled: e.target.checked })}
                />
                {r.enabled ? 'Ligado' : 'Desligado'}
              </label>
              <button
                type="button"
                onClick={() => setRules((prev) => prev.filter((x) => x.id !== r.id))}
                className="grid h-8 w-8 place-items-center rounded-full text-zinc-400 hover:bg-zinc-200 hover:text-zinc-900"
                aria-label={`Remover alerta ${r.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-[1fr_7rem]">
              <label className="col-span-2 block sm:col-span-1">
                <span className="label">Mensagem</span>
                <input required maxLength={60} className="field" value={r.name} onChange={(e) => patch(r.id, { name: e.target.value })} />
              </label>
              <label className="block">
                <span className="label">Dias após</span>
                <input
                  required
                  type="number"
                  min={1}
                  max={730}
                  className="field"
                  value={r.days}
                  onChange={(e) => patch(r.id, { days: e.target.value })}
                />
              </label>
              <label className="block sm:col-start-2 sm:row-start-2">
                <span className="label">Nível</span>
                <select className="field" value={r.level} onChange={(e) => patch(r.id, { level: e.target.value as AlertLevel })}>
                  <option value="warning">Aviso</option>
                  <option value="critical">Crítico</option>
                </select>
              </label>
              <label className="col-span-2 block sm:col-span-1 sm:row-start-2">
                <span className="label">Operadora</span>
                <select className="field" value={r.carrier ?? ''} onChange={(e) => patch(r.id, { carrier: e.target.value || undefined })}>
                  <option value="">Todas</option>
                  {carriers.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>
          </fieldset>
        ))}

        <button
          type="button"
          disabled={rules.length >= 20}
          onClick={() =>
            setRules((prev) => [
              ...prev,
              { id: `r-${Date.now().toString(36)}`, name: 'Recarregar', days: '90', level: 'warning', enabled: true },
            ])
          }
          className="btn-secondary w-full"
        >
          <Plus className="h-4 w-4" /> Adicionar alerta
        </button>

        <label className="flex items-start gap-2.5 rounded-2xl p-3.5 text-sm ring-1 ring-zinc-200">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 accent-zinc-900"
            checked={alertNever}
            onChange={(e) => setAlertNever(e.target.checked)}
          />
          Alertar números pré-pagos que ainda não têm nenhuma recarga registrada
        </label>
        {error && (
          <p role="alert" className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-zinc-900 ring-2 ring-zinc-900">
            {error}
          </p>
        )}
      </form>
    </Sheet>
  );
}
