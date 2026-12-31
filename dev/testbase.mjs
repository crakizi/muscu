// La base de données (24/12/2026) : droits, limites par compte, dépôt fermé, suppression de compte. Sur un Postgres jetable (PGlite : un vrai
// Postgres 17 en mémoire, rien d'installé sur le Mac). JAMAIS sur le vrai Supabase.
// Lancer :  (une fois) mkdir /tmp/pg && cd /tmp/pg && npm i @electric-sql/pglite@0.3
//           PGLITE=/tmp/pg/node_modules/@electric-sql/pglite/dist/index.js node dev/testbase.mjs
// 1) part de l'état installé aujourd'hui et montre les défauts ; 2) applique dev/migrations dans l'ordre (deux fois) et vérifie ;
// 3) vérifie qu'une base neuve faite avec schema.sql seul se comporte pareil.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const P = process.env.PGLITE, { PGlite } = await import(P ? pathToFileURL(P).href : "@electric-sql/pglite");
const F = f => readFileSync(new URL(f, import.meta.url), "utf8");
const MIG = ["1-droits", "2-limites", "3-musique"].map(x => F(`migrations/2026-12-24-${x}.sql`)), DEL = F("supprimer-compte.sql");
let ok = 0, ko = 0; const check = (n, c, x) => { console.log((c ? "OK   " : "FAIL ") + n + (c || x === undefined ? "" : "  (" + JSON.stringify(x).slice(0, 500) + ")")); c ? ok++ : ko++; };

// ce que Supabase fournit : rôles, auth.users, auth.uid(), auth.jwt(), et ses droits par défaut (tout ouvert, seules les règles protègent)
const SUPA = `create role anon nologin; create role authenticated nologin; create schema auth;
create table auth.users (id uuid primary key);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
grant usage on schema auth, public to anon, authenticated; grant execute on all functions in schema auth to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant all on functions to anon, authenticated;`;
// l'état installé (relevé en lecture seule le 24/12)
const AVANT = `create table public.docs (user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, data jsonb, deleted boolean not null default false,
  updated_at timestamptz not null default now(), server_ts timestamptz not null default now(), primary key (user_id, id));
alter table public.docs enable row level security;
create policy "chacun ses donnees" on public.docs for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index docs_sync_idx on public.docs (user_id, server_ts);
create function public.docs_touch() returns trigger language plpgsql as $$ begin new.server_ts = clock_timestamp(); return new; end $$;
create trigger docs_touch before insert or update on public.docs for each row execute function public.docs_touch();
create table public.spotify_link (id text primary key, payload jsonb not null, created_at timestamptz not null default now());
alter table public.spotify_link enable row level security;
create policy "depot anonyme" on public.spotify_link for insert to anon, authenticated with check (length(id) >= 24);
create function public.take_spotify_link(link_id text) returns jsonb language plpgsql security definer set search_path = public as $$ declare p jsonb;
  begin delete from spotify_link where created_at < now() - interval '10 minutes'; delete from spotify_link where id = link_id returning payload into p; return p; end $$;`;
const A = "0000000a-0000-4000-8000-00000000000a", B = "0000000b-0000-4000-8000-00000000000b", C = "0000000c-0000-4000-8000-00000000000c";
// dossier de photos de Supabase, imité : la partie Amis de schema.sql s'en sert
const PHOTOS = `create schema storage; create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets, name text, owner uuid, metadata jsonb); alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql as $$ select (string_to_array(name, '/'))[1:cardinality(string_to_array(name, '/')) - 1] $$;`;
async function neuve(sql) { const db = new PGlite(); await db.exec(SUPA); await db.exec(PHOTOS); if (sql) await db.exec(sql); await db.exec(`insert into auth.users values ('${A}'), ('${B}'), ('${C}')`); return db; }
// exécute comme un visiteur (null) ou une personne connectée ; { rows } ou { err, code }
async function as(db, who, sql, par, claims) {
  await db.exec("reset role"); await db.query("select set_config('request.jwt.claims', $1, false)", [who ? JSON.stringify(Object.assign({ sub: who }, claims)) : ""]); await db.exec(`set role ${who ? "authenticated" : "anon"}`);
  try { const r = await db.query(sql, par); return { rows: r.rows, n: r.affectedRows }; } catch (e) { return { err: e.message, code: e.code }; } finally { await db.exec("reset role"); }
}
const UP = "insert into public.docs (user_id, id, data) select $1::uuid, x.id, x.data from jsonb_to_recordset($2::jsonb) as x(id text, data jsonb) on conflict (user_id, id) do update set data = excluded.data"; // comme l'envoi de l'app
const docs = (n, taille, p = "d-") => JSON.stringify(Array.from({ length: n }, (_, i) => ({ id: p + i, data: { t: "é".repeat(taille / 2) } })));
const usage = async (db, u) => (await db.query("select n::int, octets::int from private.docs_usage where user_id = $1", [u])).rows[0] || null;
const reel = async (db, u) => (await db.query("select count(*)::int n, coalesce(sum(octet_length(id) + coalesce(octet_length(data::text), 0)), 0)::int octets from public.docs where user_id = $1", [u])).rows[0];
const droits = async db => (await db.query("select grantee || ':' || privilege_type || ':' || table_name d from information_schema.role_table_grants where table_schema = 'public' and grantee in ('anon', 'authenticated', 'PUBLIC') and not (grantee = 'authenticated' and table_name like 'fr\\_%') order by 1")).rows.map(r => r.d);

console.log("\n===== 1. l'état installé : les défauts existent bien =====");
const db = await neuve(AVANT);
check("un visiteur a des droits sur les documents (seule la règle le retient)", (await droits(db)).includes("anon:TRUNCATE:docs"));
check("un document de 3 Mo est accepté", !(await as(db, A, UP, [A, docs(1, 3e6)])).err);
check("un visiteur peut déposer sans limite", !(await as(db, null, "insert into public.spotify_link (id, payload) select repeat('x', 24) || i, '{}' from generate_series(1, 500) i")).err);
await db.exec(`delete from public.docs; delete from public.spotify_link`); await as(db, A, UP, [A, docs(3, 1000, "avant-")]);

async function verifie(db, nom) {
  console.log(`\n===== ${nom} =====`);
  check("droits : seulement les 4 utiles, seulement connecté", JSON.stringify(await droits(db)) === JSON.stringify(["DELETE", "INSERT", "SELECT", "UPDATE"].map(x => `authenticated:${x}:docs`)), await droits(db));
  for (const q of ["select * from public.docs", "insert into public.docs (user_id, id) values ('" + A + "', 'x')", "truncate public.docs", "select * from private.docs_usage"]) check("visiteur refusé : " + q.slice(0, 32), (await as(db, null, q)).code === "42501");
  check("connecté : pas de TRUNCATE, compteur invisible", (await as(db, A, "truncate public.docs")).code === "42501" && (await as(db, A, "select * from private.docs_usage")).code === "42501");
  await as(db, B, UP, [B, docs(2, 100, "b-")]); const a0 = (await as(db, A, "select * from public.docs where user_id <> $1", [A])).rows;
  check("chacun ne lit que ses documents", a0 && a0.length === 0 && (await as(db, B, "select * from public.docs")).rows.length === 2);
  check("écrire chez un autre : refusé", (await as(db, A, UP, [B, docs(1, 10)])).code === "42501" && (await as(db, A, "update public.docs set data = '{}' where user_id = $1", [B])).n === 0 && (await as(db, A, "delete from public.docs where user_id = $1", [B])).n === 0);
  check("donner un de ses documents à un autre : refusé", !!(await as(db, B, "update public.docs set user_id = $1", [A])).err);
  check("une future table naît fermée", await (async () => { await db.exec("create table if not exists public.essai (x int); create or replace function public.essai_f() returns int language sql as 'select 1'"); const r = await as(db, null, "select * from public.essai"), f = await as(db, A, "select public.essai_f()"); await db.exec("drop table public.essai; drop function public.essai_f()"); return r.code === "42501" && f.code === "42501"; })());
  // limites
  await as(db, A, "delete from public.docs"); let u = await usage(db, A);
  check("compteur à zéro quand tout est effacé", !u || (u.n === 0 && u.octets === 0), u);
  const g = await as(db, A, UP, [A, docs(1, 1.2e6)]); check("document de plus de 1 Mo : refusé, code 413", g.code === "PT413", g);
  check("nom de document géant : refusé", (await as(db, A, UP, [A, docs(1, 10, "n".repeat(300))])).code === "PT413");
  check("document normal (200 Ko) : accepté", !(await as(db, A, UP, [A, docs(1, 2e5)])).err);
  let i = 0, r; for (; i < 60; i++) { r = await as(db, A, UP, [A, docs(1, 9e5, `gros-${i}-`)]); if (r.err) break; }
  u = await usage(db, A); check("compte de plus de 25 Mo : refusé, code 413, et l'envoi refusé ne laisse rien", r.code === "PT413" && i === 28 && u.octets <= 26214400, [i, r, u]);
  check("compte plein : un document qui rétrécit passe", !(await as(db, A, UP, [A, docs(1, 100, "gros-0-")])).err); u = await usage(db, A); const v = await reel(db, A);
  check("le compteur est exact après ajouts et changements", u.n === v.n && u.octets === v.octets, [u, v]);
  // compte presque plein : dans le même envoi, un document rétrécit et un nouveau arrive → accepté
  for (let k = 0; k < 60; k++) if ((await as(db, A, UP, [A, docs(1, 9e5, `plein-${k}-`)])).err) break; for (let k = 0; k < 60; k++) if ((await as(db, A, UP, [A, docs(1, 5e4, `fin-${k}-`)])).err) break;
  const mix = await as(db, A, UP, [A, JSON.stringify([{ id: "neuf", data: { t: "x".repeat(4e5) } }, { id: "gros-1-0", data: {} }])]); check("envoi mélangé qui libère de la place : accepté", !mix.err, mix);
  check("compte plein : agrandir un document existant est refusé", (await as(db, A, UP, [A, docs(1, 9e5, "gros-1-")])).code === "PT413" || (await as(db, A, UP, [A, docs(1, 1e6, "gros-1-")])).code === "PT413");
  check("un document sans contenu compte aussi", (await as(db, A, "insert into public.docs (user_id, id) select $1::uuid, repeat('é', 190) || i from generate_series(1, 4000) i", [A])).code === "PT413"); u = await usage(db, A);
  check("le compteur est encore exact", JSON.stringify(u) === JSON.stringify(await reel(db, A)), [u, await reel(db, A)]);
  check("l'autre compte n'est pas gêné", !(await as(db, B, UP, [B, docs(100, 1000, "b2-")])).err);
  await as(db, A, "delete from public.docs"); let t = 0, e; for (; t < 5; t++) { e = await as(db, A, "insert into public.docs (user_id, id, data) select $1::uuid, 'p' || $2::int || '-' || i, '{}' from generate_series(1, 5000) i", [A, t]); if (e.err) break; }
  check("plus de 20 000 documents : refusé", t === 4 && e.code === "PT413", [t, e]);
  check("compte rempli de petits documents : modifier l'existant marche encore", !(await as(db, A, "update public.docs set data = '{\"a\":1}' where id = 'p0-1'")).err);
  // une seule demande qui réécrit des milliers de documents en très gros : arrêtée en route, avant d'avoir tout écrit
  await as(db, A, "delete from public.docs"); await as(db, A, "insert into public.docs (user_id, id, data) select $1::uuid, 'm' || i, '{}' from generate_series(1, 1500) i", [A]);
  await db.exec("create or replace function public.vus() returns trigger language plpgsql as $$ begin perform setval('public.vus_n', nextval('public.vus_n')); return new; end $$; create sequence if not exists public.vus_n; select setval('public.vus_n', 1); grant usage, update, select on sequence public.vus_n to authenticated; create or replace trigger zz_vus before update on public.docs for each row execute function public.vus()"); await db.exec("grant execute on function public.vus() to authenticated");
  const M = await as(db, A, "update public.docs set data = jsonb_build_object('t', $1::text)", ["x".repeat(1e6)]), vus = (await db.query("select last_value::int n from public.vus_n")).rows[0].n; await db.exec("drop trigger zz_vus on public.docs; drop function public.vus(); drop sequence public.vus_n");
  check("réécriture géante en une demande : arrêtée avant 100 documents", M.code === "PT413" && vus < 100, [M, vus]);
  await db.exec(MIG[0]); check("refaire le fichier 1 seul garde les limites", (await as(db, A, UP, [A, docs(1, 1.2e6)])).code === "PT413");
  await as(db, A, "delete from public.docs"); await db.exec(`insert into private.docs_usage values ('${A}', 9, 26000000) on conflict (user_id) do update set n = 9, octets = 26000000`); await db.exec(MIG[1]); u = await usage(db, A); check("refaire le fichier 2 remet le compteur juste, même pour un compte vide", !u || (u.n === 0 && u.octets === 0), u);
  await as(db, A, UP, [A, docs(2, 100)]);
  // dépôt fermé
  check("dépôt fermé : ni visiteur, ni compte ne peut écrire ou appeler", (await Promise.resolve(as(db, null, "insert into public.spotify_link (id, payload) values (repeat('x', 30), '{}')"))).code === "42501" && (await as(db, A, "insert into public.spotify_link (id, payload) values (repeat('x', 30), '{}')")).code === "42501"
    && (await as(db, null, "select public.take_spotify_link('x')")).code === "42501" && (await as(db, A, "select public.take_spotify_link('x')")).code === "42501");
  // supprimer mon compte
  const DELQ = "select public.supprimer_mon_compte(true) r", frais = { amr: [{ method: "password", timestamp: Math.floor(Date.now() / 1000) - 60 }] }, vieux = { amr: [{ method: "password", timestamp: Math.floor(Date.now() / 1000) - 7200 }] };
  check("supprimer : visiteur refusé, question sans effet, mot de passe ancien refusé", (await as(db, null, DELQ)).code === "42501" && (await as(db, C, "select public.supprimer_mon_compte(false) r")).rows[0].r === false && (await as(db, C, DELQ, [], vieux)).code === "28000" && (await as(db, C, DELQ, [], {})).code === "28000");
  check("supprimer : la fonction aux pleins pouvoirs n'est pas dans la partie exposée", (await db.query("select count(*)::int n from pg_proc p where p.prosecdef and p.pronamespace = 'public'::regnamespace and p.proname not like 'fr\\_%'")).rows[0].n === 0);
  const ouvertes = (await db.query("select p.proname from pg_proc p where p.prosecdef and p.pronamespace = 'public'::regnamespace and has_function_privilege('anon', p.oid, 'execute')")).rows; check("fonctions d'Amis aux pleins pouvoirs : aucune n'est ouverte à un visiteur", !ouvertes.length, ouvertes);
  await db.exec(`insert into storage.buckets (id) values ('fr-photos') on conflict do nothing; insert into storage.objects (bucket_id, name) values ('fr-photos', '${A}/p.jpg'), ('fr-photos', '${B}/p.jpg')`);
  check("supprimer : refusé tant qu'il reste des photos du compte", /photos/.test((await as(db, A, DELQ, [], frais)).err || "")); await db.exec(`delete from storage.objects where name like '${A}/%'`);
  const s = await as(db, A, DELQ, [], frais), reste = (await db.query("select (select count(*) from auth.users where id = $1)::int u, (select count(*) from public.docs where user_id = $1)::int d, (select count(*) from private.docs_usage where user_id = $1)::int c, (select count(*) from auth.users where id = $2)::int b, (select count(*) from public.docs where user_id = $2)::int bd", [A, B])).rows[0];
  check("supprimer : le compte, ses documents et son compteur partent ; l'autre compte reste entier", s.rows && s.rows[0].r === true && reste.u === 0 && reste.d === 0 && reste.c === 0 && reste.b === 1 && reste.bd === 102, [s, reste]);
}
let e = null; try { for (const m of [...MIG, DEL, ...MIG, DEL]) await db.exec(m); } catch (x) { e = x.message; }
check("les corrections passent, et repassent, sur l'état installé", !e, e); 
check("les documents d'avant sont intacts et comptés", (await reel(db, A)).n === 3 && JSON.stringify(await usage(db, A)) === JSON.stringify(await reel(db, A)), await usage(db, A));
await verifie(db, "2. après les corrections");
const nb = await neuve(); e = null; try { for (const m of [F("schema.sql"), DEL, F("schema.sql")]) await nb.exec(m); } catch (x) { e = x.message; } check("base neuve : schema.sql seul passe, et repasse", !e, e); if (!e) await verifie(nb, "3. base neuve");
console.log(`\n${ok} OK, ${ko} KO`); process.exit(ko ? 1 : 0);
