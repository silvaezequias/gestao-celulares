import { promises as fs } from 'fs';
import path from 'path';

// Onde ficam usuários, sessões e tentativas de login. Mesma ideia do repo.ts:
// MongoDB com DATABASE_URL, arquivo em .data/ sem ela (desenvolvimento).

export interface StoredUser {
  id: string;
  name: string;
  passwordHash: string;
  createdAt: Date;
}

export interface StoredSession {
  id: string;
  userId: string;
  expiresAt: Date;
}

interface AuthStore {
  countUsers(): Promise<number>;
  listUsers(): Promise<StoredUser[]>;
  findUser(id: string): Promise<StoredUser | null>;
  /** false se o login já existe */
  createUser(user: Omit<StoredUser, 'createdAt'>): Promise<boolean>;
  updateUser(id: string, data: { name?: string; passwordHash?: string }): Promise<void>;
  /** remove também as sessões */
  deleteUser(id: string): Promise<void>;
  createSession(session: StoredSession): Promise<void>;
  findSession(id: string): Promise<StoredSession | null>;
  deleteSession(id: string): Promise<void>;
  deleteUserSessions(userId: string): Promise<void>;
  /** soma uma tentativa e devolve o total na janela atual */
  hitAttempt(id: string, windowMs: number): Promise<number>;
  clearAttempt(id: string): Promise<void>;
}

const db = async () => (await import('../prisma')).prisma;
const isCode = (err: unknown, code: string) => (err as { code?: string })?.code === code;

const mongoStore: AuthStore = {
  countUsers: async () => (await db()).user.count(),
  listUsers: async () => (await db()).user.findMany({ orderBy: { name: 'asc' } }),
  findUser: async (id) => (await db()).user.findUnique({ where: { id } }),
  async createUser(user) {
    try {
      await (await db()).user.create({ data: user });
      return true;
    } catch (err) {
      if (isCode(err, 'P2002')) return false;
      throw err;
    }
  },
  async updateUser(id, data) {
    await (await db()).user.update({ where: { id }, data });
  },
  async deleteUser(id) {
    const prisma = await db();
    await prisma.$transaction([
      prisma.user.delete({ where: { id } }),
      prisma.session.deleteMany({ where: { userId: id } }),
    ]);
  },
  async createSession(session) {
    const prisma = await db();
    const now = new Date();
    await prisma.session.create({ data: session });
    // aproveita o login pra limpar o que já venceu
    await prisma.session.deleteMany({ where: { expiresAt: { lt: now } } });
    await prisma.loginAttempt.deleteMany({ where: { resetAt: { lt: now } } });
  },
  findSession: async (id) => (await db()).session.findUnique({ where: { id } }),
  async deleteSession(id) {
    await (await db()).session.deleteMany({ where: { id } });
  },
  async deleteUserSessions(userId) {
    await (await db()).session.deleteMany({ where: { userId } });
  },
  async hitAttempt(id, windowMs) {
    const prisma = await db();
    const now = new Date();
    await prisma.loginAttempt.deleteMany({ where: { id, resetAt: { lt: now } } });
    const hit = () =>
      prisma.loginAttempt.upsert({
        where: { id },
        create: { id, count: 1, resetAt: new Date(now.getTime() + windowMs) },
        update: { count: { increment: 1 } },
      });
    try {
      return (await hit()).count;
    } catch (err) {
      // duas tentativas criaram o contador ao mesmo tempo
      if (isCode(err, 'P2002')) return (await hit()).count;
      throw err;
    }
  },
  async clearAttempt(id) {
    await (await db()).loginAttempt.deleteMany({ where: { id } });
  },
};

// ---------- Arquivo local ----------

interface AuthFile {
  users: StoredUser[];
  sessions: StoredSession[];
  attempts: Record<string, { count: number; resetAt: number }>;
}

const FILE = path.join(process.cwd(), '.data', 'dev-auth.json');

async function readFile(): Promise<AuthFile> {
  let text: string;
  try {
    text = await fs.readFile(FILE, 'utf8');
  } catch {
    return { users: [], sessions: [], attempts: {} };
  }
  const data: AuthFile = JSON.parse(text);
  data.users.forEach((u) => (u.createdAt = new Date(u.createdAt)));
  data.sessions.forEach((s) => (s.expiresAt = new Date(s.expiresAt)));
  return data;
}

// Uma alteração por vez, senão duas escritas simultâneas se atropelam.
let queue: Promise<unknown> = Promise.resolve();
function mutate<T>(fn: (data: AuthFile) => T): Promise<T> {
  const run = queue.then(async () => {
    const data = await readFile();
    const result = fn(data);
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(`${FILE}.tmp`, JSON.stringify(data, null, 1));
    await fs.rename(`${FILE}.tmp`, FILE);
    return result;
  });
  queue = run.catch(() => null);
  return run;
}

const fileStore: AuthStore = {
  countUsers: async () => (await readFile()).users.length,
  listUsers: async () => (await readFile()).users.sort((a, b) => a.name.localeCompare(b.name)),
  findUser: async (id) => (await readFile()).users.find((u) => u.id === id) ?? null,
  createUser: (user) =>
    mutate((d) => {
      if (d.users.some((u) => u.id === user.id)) return false;
      d.users.push({ ...user, createdAt: new Date() });
      return true;
    }),
  updateUser: (id, data) =>
    mutate((d) => {
      const user = d.users.find((u) => u.id === id);
      if (user) Object.assign(user, data);
    }),
  deleteUser: (id) =>
    mutate((d) => {
      d.users = d.users.filter((u) => u.id !== id);
      d.sessions = d.sessions.filter((s) => s.userId !== id);
    }),
  createSession: (session) =>
    mutate((d) => {
      d.sessions = [...d.sessions.filter((s) => s.expiresAt.getTime() > Date.now()), session];
    }),
  findSession: async (id) => (await readFile()).sessions.find((s) => s.id === id) ?? null,
  deleteSession: (id) =>
    mutate((d) => {
      d.sessions = d.sessions.filter((s) => s.id !== id);
    }),
  deleteUserSessions: (userId) =>
    mutate((d) => {
      d.sessions = d.sessions.filter((s) => s.userId !== userId);
    }),
  hitAttempt: (id, windowMs) =>
    mutate((d) => {
      const current = d.attempts[id];
      const next =
        current && current.resetAt > Date.now()
          ? { ...current, count: current.count + 1 }
          : { count: 1, resetAt: Date.now() + windowMs };
      d.attempts[id] = next;
      return next.count;
    }),
  clearAttempt: (id) =>
    mutate((d) => {
      delete d.attempts[id];
    }),
};

export const authStore: AuthStore = process.env.DATABASE_URL ? mongoStore : fileStore;
