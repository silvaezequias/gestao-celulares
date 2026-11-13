'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useStore } from '../../lib/phones/store';
import { formatPhoneNumber } from '../../lib/phones/format';
import { buildRows } from '../../lib/phones/numbers';
import { SimCard } from './SimCard';
import { KindIcon, rowCarrier, SimIcon } from './NumbersView';

const CARRIERS = ['Claro', 'TIM', 'Vivo', 'Oi', 'Algar', 'Nextel', ''];

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[24px] bg-white p-5 ring-1 ring-zinc-200/70 sm:p-6">
      <h2 className="text-[15px] font-semibold text-zinc-900">{title}</h2>
      {hint && <p className="mt-0.5 text-sm text-zinc-500">{hint}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function ChipShowcase() {
  const { numbers, phones } = useStore();
  const sample = useMemo(() => {
    const rows = buildRows(numbers, phones).filter((r) => r.kind === 'chip');
    const claro = rows.filter((r) => /claro/i.test(rowCarrier(r) ?? '')).slice(0, 2);
    const tim = rows.filter((r) => /tim/i.test(rowCarrier(r) ?? '')).slice(0, 2);
    const none = rows.filter((r) => !rowCarrier(r)).slice(0, 1);
    return [...claro, ...tim, ...none];
  }, [numbers, phones]);

  return (
    <div className="mx-auto max-w-4xl space-y-4 px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-amber-600">Mostruário · só no ambiente de teste</p>
        <h1 className="mt-1 text-[26px] font-semibold tracking-tight text-zinc-900 sm:text-3xl">Chips por operadora</h1>
        <p className="mt-0.5 text-sm text-zinc-500">
          O chip inteiro fica na cor da operadora, com o nome escrito embaixo. Nada disso está publicado ainda.
        </p>
      </div>

      <Section title="Todas as operadoras" hint="Hoje os seus números são Claro e TIM; as outras ficam prontas caso apareçam.">
        <div className="grid grid-cols-4 gap-x-4 gap-y-6 sm:grid-cols-7">
          {CARRIERS.map((c) => (
            <div key={c || 'none'} className="flex flex-col items-center gap-2">
              <SimCard carrier={c} className="h-24 w-[77px] drop-shadow-md" />
              <span className="text-xs font-medium text-zinc-500">{c || 'Sem operadora'}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Antes e depois" hint="No tamanho real da listagem e do detalhe do número.">
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className="label">Antes</p>
            <div className="flex items-end gap-4 rounded-2xl bg-zinc-50 p-4">
              <SimIcon className="h-10 w-8" />
              <SimIcon className="h-12 w-10" />
            </div>
          </div>
          <div>
            <p className="label">Depois</p>
            <div className="flex items-end gap-4 rounded-2xl bg-zinc-50 p-4">
              <KindIcon kind="chip" carrier="Claro" />
              <KindIcon kind="chip" carrier="Claro" large />
              <KindIcon kind="chip" carrier="TIM" />
              <KindIcon kind="chip" carrier="TIM" large />
            </div>
          </div>
        </div>
      </Section>

      <Section title="Na listagem, com os seus números" hint="Cards iguais aos da aba Números.">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {sample.map((r) => (
            <div key={r.key} className="flex items-start gap-3.5 rounded-[20px] bg-white p-3.5 ring-1 ring-zinc-200/70">
              <KindIcon kind={r.kind} carrier={rowCarrier(r)} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-[17px] font-semibold tracking-tight text-zinc-900">{formatPhoneNumber(r.number)}</p>
                <p className="truncate text-xs text-zinc-500">
                  {r.record?.owner || <span className="italic text-zinc-400">Não cadastrado</span>}
                  {rowCarrier(r) && <span className="text-zinc-400"> · {rowCarrier(r)}</span>}
                </p>
                {r.usages[0] && <p className="mt-1 truncate text-xs text-zinc-500">{r.usages[0].phone.name}</p>}
              </div>
            </div>
          ))}
        </div>
        <Link href="/numeros" className="btn-secondary mt-4 inline-flex">
          Ver a aba Números completa
        </Link>
      </Section>
    </div>
  );
}
