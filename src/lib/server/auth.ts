import { createHash, randomBytes, scrypt, timingSafeEqual } from 'crypto';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { NextResponse } from 'next/server';
import type { AppUser } from '../phones/types';
import { authStore } from './auth-store';

// Login do sistema. Consultar é livre; alterar qualquer coisa exige login (ver
// withUser). A sessão é um token aleatório guardado num cookie
// HttpOnly; no banco fica só o SHA-256 dele. Assim dá pra derrubar uma sessão
// a qualquer momento (sair, trocar a senha, remover o usuário).

const SESSION_COOKIE = 'gc_session';
const SESSION_DAYS = 14;
export const MIN_PASSWORD = 10;

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');

// ---------- Senha ----------

const SCRYPT = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password.normalize('NFKC'), salt, 32, SCRYPT, (err, key) => (err ? reject(err) : resolve(key)))
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await derive(password, salt)).toString('hex')}`;
}

// Sem usuário, faz a mesma conta com um hash falso: o tempo de resposta não
// revela se o login existe.
const DUMMY_HASH = `${'0'.repeat(32)}:${'0'.repeat(64)}`;

export async function verifyPassword(password: string, stored?: string): Promise<boolean> {
  const [salt, key] = (stored ?? DUMMY_HASH).split(':').map((h) => Buffer.from(h, 'hex'));
  const ok = timingSafeEqual(await derive(password, salt), key);
  return ok && !!stored;
}

// ---------- Validação ----------

export const normalizeLogin = (v: unknown) => (typeof v === 'string' ? v.trim().toLowerCase() : '');

export function userFieldsError(f: { login?: string; name?: string; password?: unknown }): string | null {
  if (f.login !== undefined && !/^[a-z0-9._@+-]{3,80}$/.test(f.login))
    return 'Usuário inválido: use de 3 a 80 letras, números, ponto, traço ou um e-mail.';
  if (f.name !== undefined && (!f.name || f.name.length > 80)) return 'Informe o nome (até 80 caracteres).';
  if (f.password !== undefined) {
    if (typeof f.password !== 'string' || f.password.length < MIN_PASSWORD)
      return `A senha precisa ter pelo menos ${MIN_PASSWORD} caracteres.`;
    if (f.password.length > 200) return 'Senha longa demais.';
  }
  return null;
}

// ---------- Primeiro acesso ----------

// Em produção, criar o primeiro usuário exige o código da variável SETUP_TOKEN.
// Sem isso, qualquer visitante poderia se cadastrar antes do dono.
export const setupNeedsToken = process.env.NODE_ENV === 'production';

export function setupTokenOk(token: unknown): boolean {
  if (!setupNeedsToken) return true;
  const expected = process.env.SETUP_TOKEN;
  if (!expected || typeof token !== 'string') return false;
  return timingSafeEqual(Buffer.from(sha256(token.trim())), Buffer.from(sha256(expected.trim())));
}

// ---------- Limite de tentativas ----------

const WINDOW_MS = 15 * 60 * 1000;
const loginKey = (login: string, ip: string) => sha256(`login:${login}|${ip}`);

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
}

/** conta a tentativa e diz se ainda está dentro do limite */
export async function allowAttempt(login: string): Promise<boolean> {
  const ip = await clientIp();
  const [perLogin, perIp] = await Promise.all([
    authStore.hitAttempt(loginKey(login, ip), WINDOW_MS),
    authStore.hitAttempt(sha256(`ip:${ip}`), WINDOW_MS),
  ]);
  return perLogin <= 8 && perIp <= 60;
}

export async function clearAttempts(login: string) {
  await authStore.clearAttempt(loginKey(login, await clientIp()));
}

// ---------- Sessão ----------

export async function startSession(userId: string) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000);
  await authStore.createSession({ id: sha256(token), userId, expiresAt });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await authStore.deleteSession(sha256(token));
  jar.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async (): Promise<AppUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await authStore.findSession(sha256(token));
  if (!session || session.expiresAt.getTime() <= Date.now()) return null;
  const user = await authStore.findUser(session.userId);
  return user && { id: user.id, name: user.name };
});

// ---------- Proteção das rotas da API ----------

export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

// Toda rota que altera dados precisa passar por aqui: sem sessão válida,
// responde 401 antes de executar. As de consulta (GET) são abertas.
export function withUser<P = object>(
  handler: (request: Request, user: AppUser, params: P) => Promise<Response>
) {
  return async (request: Request, ctx: { params: Promise<P> }): Promise<Response> => {
    const user = await getCurrentUser();
    if (!user) return fail('Faça login para continuar', 401);
    try {
      return await handler(request, user, await ctx.params);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'P2025' || code === 'P2023') return fail('Registro não encontrado', 404);
      if (err instanceof SyntaxError) return fail('Dados inválidos');
      throw err;
    }
  };
}
