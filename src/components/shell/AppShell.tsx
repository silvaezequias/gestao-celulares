'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AlertCircle, CheckCircle2, Hash, LayoutDashboard, LogIn, LogOut, Smartphone, Tags, UserRound, UsersRound, Wallet } from 'lucide-react';
import { useStore } from '../../lib/phones/store';
import { AppLogo } from '../ui/AppLogo';
import { useRecharges } from '../recharges/useRecharges';

const NAV = [
  { href: '/painel', label: 'Painel', icon: LayoutDashboard },
  { href: '/', label: 'Aparelhos', icon: Smartphone },
  { href: '/numeros', label: 'Números', icon: Hash },
  { href: '/recargas', label: 'Recargas', icon: Wallet },
  { href: '/etiquetas', label: 'Etiquetas', icon: Tags },
];

function AlertCount({ count, className = '' }: { count: number; className?: string }) {
  if (!count) return null;
  return (
    <span className={`grid h-4 min-w-4 place-items-center rounded-full bg-black px-1 ring-1 ring-white text-[10px] font-bold leading-none text-white ${className}`}>
      {count > 99 ? '99+' : count}
      <span className="sr-only"> em alerta</span>
    </span>
  );
}

function UserMenu() {
  const { user, login, notify } = useStore();
  const [open, setOpen] = useState(false);

  const logout = async () => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (!res.ok) throw new Error();
      window.location.assign('/');
    } catch {
      notify('Não foi possível sair. Tente de novo.', 'error');
    }
  };

  if (!user) {
    return (
      <button onClick={() => void login()} className="btn-secondary h-9 bg-zinc-800 px-3.5 text-[13px] text-white hover:bg-zinc-700">
        <LogIn className="h-4 w-4" /> Entrar
      </button>
    );
  }

  const item = 'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-zinc-700 hover:bg-zinc-100';
  return (
    <div className="relative" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label="Menu do usuário"
        className="grid h-9 w-9 place-items-center rounded-full bg-zinc-800 text-white transition hover:bg-zinc-700"
      >
        <UserRound className="h-[18px] w-[18px]" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="anim-pop absolute right-0 top-11 z-20 w-56 rounded-2xl bg-white p-1.5 text-zinc-900 shadow-xl ring-1 ring-zinc-200">
            <p className="truncate px-3 pt-2 text-sm font-semibold">{user.name}</p>
            <p className="truncate px-3 pb-2 text-xs text-zinc-500">{user.id}</p>
            <Link href="/acessos" onClick={() => setOpen(false)} className={item}>
              <UsersRound className="h-4 w-4" /> Acessos
            </Link>
            <button onClick={logout} className={item}>
              <LogOut className="h-4 w-4" /> Sair
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { toasts } = useStore();
  const { alerts } = useRecharges();
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <>
      <header className="app-chrome sticky top-0 z-30 bg-black text-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <AppLogo size={32} />
            <span className="text-lg font-bold tracking-tight md:hidden lg:inline">Gestão de Celulares</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-medium transition lg:px-4 ${
                  isActive(href) ? 'bg-white text-black' : 'text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                {href === '/recargas' && <AlertCount count={alerts.length} />}
              </Link>
            ))}
          </nav>

          <UserMenu />
        </div>
      </header>

      <main className="pb-safe">{children}</main>

      {/* Barra inferior (mobile) */}
      <nav className="app-chrome fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200/80 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition ${
                  active ? 'text-zinc-900' : 'text-zinc-400'
                }`}
              >
                <span className={`relative grid h-7 w-12 place-items-center rounded-full transition ${active ? 'bg-zinc-900 text-white' : ''}`}>
                  <Icon className="h-[18px] w-[18px]" />
                  {href === '/recargas' && <AlertCount count={alerts.length} className="absolute -top-1 right-0" />}
                </span>
                {label}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Avisos */}
      <div className="app-chrome pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex flex-col items-center gap-2 px-4 md:bottom-6">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="anim-pop flex items-center gap-2 rounded-full bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg"
          >
            {t.tone === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 text-white" />
            ) : (
              <AlertCircle className="h-4 w-4 text-white" />
            )}
            {t.message}
          </div>
        ))}
      </div>
    </>
  );
}
