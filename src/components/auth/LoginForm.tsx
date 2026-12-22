'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Smartphone } from 'lucide-react';
import { AppUser } from '../../lib/phones/types';
import { Sheet } from '../ui/Sheet';

type Mode = 'login' | 'setup';

/** campos de login (ou de criação do primeiro usuário), usados na página e no modal */
export function LoginFields({
  mode,
  needsToken,
  onSuccess,
}: {
  mode: Mode;
  needsToken?: boolean;
  onSuccess: (user: AppUser) => void;
}) {
  const setup = mode === 'setup';
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    if (setup && form.password !== form.confirm) return setError('As senhas não são iguais.');
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(setup ? '/api/auth/setup' : '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error ?? 'Não foi possível entrar');
      onSuccess(body);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar');
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {setup && needsToken && (
        <Field label="Código de instalação (SETUP_TOKEN)" name="token" type="password" autoComplete="off" />
      )}
      {setup && <Field label="Nome" name="name" autoComplete="name" />}
      <Field label="Usuário ou e-mail" name="login" autoComplete="username" autoCapitalize="none" autoFocus={!setup} />
      <Field
        label={setup ? 'Senha (mínimo de 10 caracteres)' : 'Senha'}
        name="password"
        type="password"
        autoComplete={setup ? 'new-password' : 'current-password'}
        minLength={setup ? 10 : undefined}
      />
      {setup && <Field label="Repita a senha" name="confirm" type="password" autoComplete="new-password" />}
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy ? 'Aguarde…' : setup ? 'Criar e entrar' : 'Entrar'}
      </button>
    </form>
  );
}

/** modal que aparece quando uma alteração precisa de login */
export function LoginSheet({ onDone }: { onDone: (user: AppUser | null) => void }) {
  return (
    <Sheet title="Entre para continuar" size="sm" onClose={() => onDone(null)}>
      <p className="mb-4 text-sm text-zinc-500">Consultar é livre. Para alterar informações é preciso entrar.</p>
      <LoginFields mode="login" onSuccess={onDone} />
    </Sheet>
  );
}

export function LoginForm({ mode, needsToken, tokenMissing }: { mode: Mode; needsToken: boolean; tokenMissing: boolean }) {
  const setup = mode === 'setup';
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-zinc-900 text-white">
          <Smartphone className="h-6 w-6" strokeWidth={2.2} />
        </span>
        <h1 className="mt-4 text-center text-xl font-semibold tracking-tight">
          {setup ? 'Primeiro acesso' : 'Gestão de Celulares'}
        </h1>
        <p className="mt-1 text-center text-sm text-zinc-500">
          {setup ? 'Crie o primeiro usuário do sistema.' : 'Entre para alterar informações.'}
        </p>

        {setup && tokenMissing ? (
          <p className="mt-6 rounded-2xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-900 ring-1 ring-amber-600/20">
            Defina a variável de ambiente <code className="font-mono font-semibold">SETUP_TOKEN</code> no servidor (na
            Vercel: Settings → Environment Variables), publique de novo e volte aqui para criar o primeiro usuário.
          </p>
        ) : (
          <div className="mt-6 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-zinc-200/70">
            <LoginFields mode={mode} needsToken={needsToken} onSuccess={() => window.location.assign('/')} />
          </div>
        )}
        <Link href="/" className="mt-4 block text-center text-sm font-medium text-zinc-500 hover:text-zinc-900">
          Só consultar, sem entrar
        </Link>
      </div>
    </main>
  );
}

export function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input required className="field" {...props} />
    </label>
  );
}
