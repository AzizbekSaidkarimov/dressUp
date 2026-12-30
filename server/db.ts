import pg from 'pg';
import { env } from './env';

export const pool = new pg.Pool({ connectionString: env.db, max: 5 });
// Bepul baza uxlab qolsa bo‘sh ulanish uziladi; server yiqilmasin.
pool.on('error', e => console.error('baza ulanishi uzildi:', e.message));
export const q = async <T extends pg.QueryResultRow>(sql: string, args: unknown[] = []) => (await pool.query<T>(sql, args)).rows;

export const migrate = () => pool.query(`
  create table if not exists users (
    id uuid primary key default gen_random_uuid(), email text not null unique, name text not null default '',
    password text, google_sub text unique, prefs jsonb not null default '{}', created_at timestamptz not null default now());
  create table if not exists sessions (
    hash text primary key, user_id uuid not null references users on delete cascade, expires_at timestamptz not null);
  create table if not exists codes (
    email text not null, kind text not null, hash text not null, password text, attempts int not null default 0,
    expires_at timestamptz not null, primary key (email, kind));
  create table if not exists logins (
    hash text primary key, user_id uuid not null references users on delete cascade, challenge text not null, expires_at timestamptz not null);
  create table if not exists photos (
    id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade,
    mime text not null, data bytea not null, created_at timestamptz not null default now());
  create index if not exists photos_user on photos (user_id);
  create table if not exists items (
    user_id uuid not null references users on delete cascade, kind text not null, id text not null,
    data jsonb not null, created_at timestamptz not null default now(), primary key (user_id, kind, id));
  create table if not exists looks (
    id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade, key text not null,
    items text[] not null, data bytea not null, created_at timestamptz not null default now(), unique (user_id, key));
  create table if not exists ai_cache (
    user_id uuid not null references users on delete cascade, key text not null, value jsonb not null,
    created_at timestamptz not null default now(), primary key (user_id, key));
  create table if not exists ai_usage (
    user_id uuid not null references users on delete cascade, day date not null default current_date, kind text not null,
    n int not null default 0, primary key (user_id, day, kind));
`);
