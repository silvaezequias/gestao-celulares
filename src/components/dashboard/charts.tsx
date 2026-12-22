'use client';

import React, { useState } from 'react';

// Gráficos de uma série só (uma cor). Os valores de cada barra aparecem ao
// passar o mouse, tocar ou focar pelo teclado, e numa tabela para leitores de tela.

export function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-5 ring-1 ring-zinc-200/70">
      <div className="mb-4 flex min-h-8 items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function StatTile({ label, value, hint }: { label: string; value: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="rounded-3xl bg-white p-4 ring-1 ring-zinc-200/70 sm:p-5">
      <p className="text-[13px] text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight sm:text-[28px]">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

/** barras horizontais: comparação entre categorias */
export function BarList({ items, total }: { items: { label: string; value: number }[]; total: number }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (items.length === 0) return <p className="text-sm text-zinc-400">Sem dados ainda.</p>;
  return (
    <ul className="space-y-3">
      {items.map((i) => {
        const pct = total ? Math.round((i.value / total) * 100) : 0;
        return (
          <li key={i.label} title={`${i.label}: ${i.value} de ${total} (${pct}%)`}>
            <div className="mb-1 flex justify-between gap-3 text-[13px]">
              <span className="truncate text-zinc-600">{i.label}</span>
              <span className="font-medium tabular-nums">{i.value}</span>
            </div>
            <div className="h-2.5">
              <div className="h-full rounded-r-[4px] bg-accent" style={{ width: `${(i.value / max) * 100}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function niceMax(v: number): number {
  if (v <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 4, 6, 8, 10].map((m) => m * pow).find((m) => m >= v) ?? v;
}

/** colunas: evolução mês a mês */
export function MonthColumns({
  data,
  format,
  caption,
}: {
  data: { month: string; value: number; detail: string }[];
  format: (v: number) => string;
  caption: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const name = (m: string, long = false) =>
    new Date(`${m}-15T12:00:00Z`)
      .toLocaleDateString('pt-BR', { month: long ? 'long' : 'short', ...(long ? { year: 'numeric' } : {}), timeZone: 'UTC' })
      .replace('.', '');

  return (
    <figure>
      <div className="flex gap-2">
        <div className="flex h-44 flex-col justify-between text-right text-[11px] leading-none tabular-nums text-zinc-500" aria-hidden>
          {[max, max / 2, 0].map((t) => (
            <span key={t}>{format(t)}</span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative flex h-44 border-b border-zinc-200" onMouseLeave={() => setActive(null)}>
            <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-zinc-100" />
            <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-zinc-100" />
            {data.map((d, i) => (
              <button
                key={d.month}
                type="button"
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                onClick={() => setActive(i)}
                aria-label={`${name(d.month, true)}: ${d.detail}`}
                className="relative flex h-full flex-1 items-end justify-center px-px outline-none focus-visible:bg-zinc-100"
              >
                <span
                  className={`w-full max-w-6 rounded-t-[4px] transition-colors ${active === i ? 'bg-accent-strong' : 'bg-accent'}`}
                  style={{ height: `${(d.value / max) * 100}%` }}
                />
                {active === i && (
                  <span
                    className={`pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-xl bg-zinc-900 px-2.5 py-1.5 text-left text-xs text-white shadow-lg ${
                      i < data.length / 2 ? 'left-0' : 'right-0'
                    }`}
                  >
                    <span className="block text-white/60">{name(d.month, true)}</span>
                    {d.detail}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="mt-1.5 flex text-[11px] text-zinc-500" aria-hidden>
            {data.map((d, i) => (
              // em telas estreitas mostra um mês sim, um não (sempre o atual)
              <span key={d.month} className={`flex-1 text-center ${(data.length - 1 - i) % 2 ? 'invisible sm:visible' : ''}`}>
                {name(d.month)}
              </span>
            ))}
          </div>
        </div>
      </div>
      <table className="sr-only">
        <caption>{caption}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.month}>
              <th scope="row">{name(d.month, true)}</th>
              <td>{d.detail}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
