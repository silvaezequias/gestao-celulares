'use client';

import React, { useState } from 'react';
import { KeyRound, Plus, Trash2, UserRound } from 'lucide-react';
import { api, useStore } from '../../lib/phones/store';
import { AppUser } from '../../lib/phones/types';
import { ConfirmSheet, Sheet } from '../ui/Sheet';
import { Field } from './LoginForm';

export function UsersView({ me, initialUsers }: { me: AppUser; initialUsers: AppUser[] }) {
  const { notify } = useStore();
  const [users, setUsers] = useState(initialUsers);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AppUser | null>(null);
  const [removing, setRemoving] = useState<AppUser | null>(null);

  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 sm:px-6 sm:pt-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight text-zinc-900 sm:text-3xl">Acessos</h1>
          <p className="mt-0.5 text-sm text-zinc-500">Todos os usuários são administradores.</p>
        </div>
        <button onClick={() => setCreating(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Novo usuário
        </button>
      </div>

      <ul className="mt-5 divide-y divide-zinc-100 rounded-3xl bg-white ring-1 ring-zinc-200/70">
        {users.map((u) => (
          <li key={u.id} className="flex items-center gap-3 px-4 py-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-zinc-100 text-zinc-500">
              <UserRound className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {u.name} {u.id === me.id && <span className="font-normal text-zinc-400">(você)</span>}
              </p>
              <p className="truncate text-xs text-zinc-500">{u.id}</p>
            </div>
            <button onClick={() => setEditing(u)} className="btn-secondary h-9 px-3 text-xs">
              <KeyRound className="h-3.5 w-3.5" /> Editar
            </button>
            {u.id !== me.id && (
              <button
                onClick={() => setRemoving(u)}
                className="btn-secondary h-9 w-9 px-0 text-zinc-900"
                aria-label={`Remover ${u.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </li>
        ))}
      </ul>

      {creating && (
        <UserSheet
          onClose={() => setCreating(false)}
          onSaved={(u) => {
            setUsers((prev) => [...prev, u].sort((a, b) => a.name.localeCompare(b.name)));
            notify('Usuário criado');
            setCreating(false);
          }}
        />
      )}
      {editing && (
        <UserSheet
          user={editing}
          isMe={editing.id === me.id}
          onClose={() => setEditing(null)}
          onSaved={(u) => {
            setUsers((prev) => prev.map((x) => (x.id === u.id ? u : x)));
            notify('Usuário atualizado');
            setEditing(null);
          }}
        />
      )}
      {removing && (
        <ConfirmSheet
          title="Remover acesso?"
          message={
            <>
              <strong className="font-semibold text-zinc-800">{removing.name}</strong> perde o acesso na hora, inclusive onde
              já estiver conectado.
            </>
          }
          confirmLabel="Remover"
          onClose={() => setRemoving(null)}
          onConfirm={async () => {
            try {
              await api(`/api/users/${encodeURIComponent(removing.id)}`, { method: 'DELETE' });
            } catch (err) {
              notify((err as Error).message, 'error');
              throw err;
            }
            setUsers((prev) => prev.filter((x) => x.id !== removing.id));
            notify('Acesso removido');
          }}
        />
      )}
    </div>
  );
}

function UserSheet({
  user,
  isMe,
  onClose,
  onSaved,
}: {
  user?: AppUser;
  isMe?: boolean;
  onClose: () => void;
  onSaved: (user: AppUser) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState('');

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError(null);
    try {
      onSaved(
        await api<AppUser>(user ? `/api/users/${encodeURIComponent(user.id)}` : '/api/users', {
          method: user ? 'PUT' : 'POST',
          body: JSON.stringify(form),
        })
      );
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <Sheet
      title={user ? 'Editar usuário' : 'Novo usuário'}
      onClose={onClose}
      footer={
        <button type="submit" form="user-form" disabled={busy} className="btn-primary w-full">
          {busy ? 'Salvando…' : user ? 'Salvar' : 'Criar usuário'}
        </button>
      }
    >
      <form id="user-form" onSubmit={submit} className="space-y-4 pt-1">
        <Field label="Nome" name="name" defaultValue={user?.name} autoComplete="off" />
        {!user && <Field label="Usuário ou e-mail" name="login" autoComplete="off" autoCapitalize="none" />}
        <Field
          label={user ? 'Nova senha (deixe em branco para manter)' : 'Senha (mínimo de 10 caracteres)'}
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required={!user}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {isMe && password && (
          <Field label="Sua senha atual" name="currentPassword" type="password" autoComplete="current-password" />
        )}
        {user && password && (
          <p className="text-xs text-zinc-500">
            Trocar a senha desconecta {isMe ? 'seus outros aparelhos' : 'esse usuário de todos os aparelhos'}.
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-zinc-900 ring-2 ring-zinc-900">
            {error}
          </p>
        )}
      </form>
    </Sheet>
  );
}
