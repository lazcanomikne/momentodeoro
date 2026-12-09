import { Pool, type PoolClient, type QueryResultRow } from "pg";
import { EVENT } from "./config";

declare global {
  var __moPool: Pool | undefined;
  var __moSchema: Promise<void> | undefined;
}

function connectionString() {
  const url =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL_UNPOOLED ||
    (process.env.NODE_ENV !== "production" ? "postgres://localhost:5432/momentodeoro" : "");
  if (!url) throw new Error("Falta configurar DATABASE_URL (Neon / Postgres) en Vercel.");
  return url;
}

function pool() {
  if (!globalThis.__moPool) {
    const url = connectionString();
    const local = /localhost|127\.0\.0\.1/.test(url);
    globalThis.__moPool = new Pool({
      connectionString: url,
      ssl: local ? undefined : { rejectUnauthorized: false },
      max: 3,
      idleTimeoutMillis: 10_000,
    });
  }
  return globalThis.__moPool;
}

const SCHEMA = `
create table if not exists participants (
  id serial primary key,
  name text not null,
  name_key text not null unique,
  tipo text not null default 'invitado',
  pin_hash text not null,
  created_at timestamptz not null default now()
);
create table if not exists photos (
  id serial primary key,
  participant_id int not null references participants(id) on delete cascade,
  url text not null,
  thumb_url text not null,
  width int,
  height int,
  finalist boolean not null default false,
  tiebreak int,
  created_at timestamptz not null default now()
);
create index if not exists photos_participant_idx on photos(participant_id);
create table if not exists scores (
  photo_id int not null references photos(id) on delete cascade,
  judge text not null,
  c1 int not null, c2 int not null, c3 int not null, c4 int not null,
  updated_at timestamptz not null default now(),
  primary key (photo_id, judge)
);
create table if not exists settings (
  key text primary key,
  value text not null
);
`;

async function ensureSchema() {
  if (!globalThis.__moSchema) {
    globalThis.__moSchema = pool()
      .query(SCHEMA)
      .then(() => undefined)
      .catch((e) => {
        globalThis.__moSchema = undefined;
        throw e;
      });
  }
  return globalThis.__moSchema;
}

export async function q<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
  await ensureSchema();
  const r = await pool().query<T>(text, params);
  return r.rows;
}

export async function tx<T>(fn: (c: PoolClient) => Promise<T>) {
  await ensureSchema();
  const c = await pool().connect();
  try {
    await c.query("begin");
    const out = await fn(c);
    await c.query("commit");
    return out;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

export async function getSetting(key: string) {
  const rows = await q<{ value: string }>("select value from settings where key=$1", [key]);
  return rows[0]?.value ?? null;
}

export async function setSetting(key: string, value: string) {
  await q(
    "insert into settings(key,value) values($1,$2) on conflict(key) do update set value=excluded.value",
    [key, value],
  );
}

export async function getDeadline() {
  const v = (await getSetting("deadline")) || process.env.DEADLINE || EVENT.defaultDeadline;
  return new Date(v);
}

export async function isOpen() {
  return Date.now() < (await getDeadline()).getTime();
}
