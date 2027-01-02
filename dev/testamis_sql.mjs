// Test du SQL Amis (dev/schema.sql) sur un Postgres jetable (PGlite : Postgres 17 complet, en mémoire, rien d'installé sur le Mac).
// Lancer :  (une fois) mkdir /tmp/pg && cd /tmp/pg && npm i @electric-sql/pglite@0.3
//           PGLITE=/tmp/pg/node_modules/@electric-sql/pglite/dist/index.js node dev/testamis_sql.mjs
// Simule ce que Supabase fournit : rôles anon / authenticated, auth.users, auth.uid(), storage (buckets, objects, foldername).
// Vérifie : relançable (2 fois de suite, et par-dessus le SQL du lot 1), confidentialité (RLS), blocage, réactions,
// commentaires, relances, suggestions, contacts hachés, notifications, photos, désactivation.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const P = process.env.PGLITE;
const { PGlite } = await import(P ? pathToFileURL(P).href : "@electric-sql/pglite");
const { pgcrypto } = await import(P ? pathToFileURL(P.replace(/index\.js$/, "contrib/pgcrypto.js")).href : "@electric-sql/pglite/contrib/pgcrypto");
const here = (await import("node:url")).fileURLToPath(new URL(".", import.meta.url));
const schema = readFileSync(here + "schema.sql", "utf8");
// comptes d'essai : tous ont l'âge pour Amis (16 ans ou plus), sauf dans la partie « âge » qui les crée elle-même
const AGES = ` do $$ begin if to_regclass('fr_priv.ages') is not null then insert into fr_priv.ages (user_id) select id from auth.users on conflict do nothing; end if;
  if to_regclass('fr_priv.acces') is not null then insert into fr_priv.acces (user_id) select id from auth.users on conflict do nothing; end if; end $$;`; // et tous dans la liste d'accès

let ok = 0, ko = 0;
const check = (name, cond, extra) => { if (cond) ok++; else { ko++; console.log("ÉCHEC :", name, extra !== undefined ? JSON.stringify(extra) : ""); } };

const SUPA = `
create role anon nologin; create role authenticated nologin;
alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant all on functions to anon, authenticated;
create schema auth; create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets, name text, owner uuid default auth.uid(), metadata jsonb);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language plpgsql as $$ declare p text[]; begin p := string_to_array(name, '/'); return p[1:array_length(p, 1) - 1]; end $$;
grant usage on schema storage to authenticated; grant select, insert, update, delete on storage.objects to authenticated; grant execute on function storage.foldername(text) to authenticated;
`;
async function fresh(extra) {
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(SUPA);
  if (extra) await db.exec(extra);
  return db;
}
const U = {}; ["alex", "lucas", "ines", "karim", "emma", "zoe"].forEach((n, i) => U[n] = `0000000${i + 1}-0000-4000-8000-00000000000${i + 1}`);

// --- 1. relançable ---
{
  const db = await fresh();
  let e = null; try { await db.exec(schema); await db.exec(schema); } catch (x) { e = x.message; }
  check("le SQL passe 2 fois de suite", !e, e);
  const lot1 = (await import("node:child_process")).execSync("git show fcc2301:dev/schema.sql", { cwd: here }).toString();
  const db2 = await fresh(); e = null;
  try { await db2.exec("create extension if not exists pgcrypto;"); await db2.exec(lot1); await db2.exec(schema); } catch (x) { e = x.message; }
  check("le SQL passe par-dessus celui du lot 1", !e, e);
  const r = await db2.query("select count(*)::int n from pg_proc where proname in ('fr_can_see','fr_is_friend') and pronamespace = 'public'::regnamespace");
  check("anciennes fonctions exposées du lot 1 retirées", r.rows[0].n === 0);
}

// --- 2. rangement et droits (règle 8), limites par compte (règle 10) ---
{
  const lot2 = (await import("node:child_process")).execSync("git show 50e77a4:dev/schema.sql", { cwd: here }).toString();
  const d = await fresh(); let e = null;
  try { await d.exec("create extension if not exists pgcrypto;"); await d.exec(lot2); await d.exec(schema); await d.exec(schema); } catch (x) { e = x.message; }
  check("le SQL passe par-dessus la version d'avant (24/12)", !e, e);
  const q = async (sql, p) => (await d.query(sql, p)).rows;
  const def = await q("select p.proname n from pg_proc p where p.prosecdef and p.pronamespace = 'public'::regnamespace");
  check("aucune fonction aux pleins pouvoirs dans la partie exposée", def.length === 0, def);
  const FNS = await q("select p.oid, n.nspname s, p.proname n, p.prosecdef d, p.proconfig c, has_function_privilege('anon', p.oid, 'execute') a, has_function_privilege('authenticated', p.oid, 'execute') u from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'fr_priv' or (n.nspname = 'public' and p.proname like 'fr\\_%')");
  check("Amis : 66 portes et 54 vraies fonctions (lot 3 : +8 chacun ; lot E des groupes : +20 chacun ; repas : +3 ; identifiants : +1 ; signaler passe par fr_priv : +1 ; empreinte du fil : +1 chacun ; copies : +1 chacun ; âge : +2 chacun ; liste d'accès : +1 porte)", FNS.filter(f => f.s === "public").length === 66 && FNS.filter(f => f.s === "fr_priv" && f.n.startsWith("fr_")).length === 54, [FNS.filter(f => f.s === "public").length, FNS.filter(f => f.s === "fr_priv" && f.n.startsWith("fr_")).length]);
  check("visiteur : aucune fonction Amis", !FNS.some(f => f.a), FNS.filter(f => f.a).map(f => f.n));
  check("toutes ont un search_path vide", FNS.every(f => (f.c || []).some(c => /^search_path=(""|'')?$/.test(c))), FNS.filter(f => !(f.c || []).length).map(f => f.n));
  const inter = ["friends", "status", "notify", "ask", "compter", "limite_jour", "limite_partages", "not_future", "on_link", "on_react", "on_comment", "on_nudge", "check_comment"];
  check("fonctions internes fermées aux comptes connectés", inter.every(n => FNS.some(f => f.n === n && f.s === "fr_priv" && !f.u)), inter.filter(n => !FNS.some(f => f.n === n && !f.u)));
  check("schéma privé fermé aux visiteurs", !(await q("select has_schema_privilege('anon', 'fr_priv', 'usage') x"))[0].x);
  check("tables Amis : RLS partout, rien pour les visiteurs", (await q("select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind = 'r' and ((n.nspname = 'public' and c.relname like 'fr\\_%') or n.nspname = 'fr_priv') and (not c.relrowsecurity or has_table_privilege('anon', c.oid, 'select,insert,update,delete'))")).length === 0);

  await d.exec(Object.values(U).map(id => `insert into auth.users values ('${id}');`).join("") + AGES);
  const as2 = async (who, sql) => { await d.exec(`select set_config('request.jwt.claim.sub', '${U[who] || ""}', false); set role ${U[who] ? "authenticated" : "anon"};`);
    try { const r = await d.query(sql); return { rows: r.rows, n: r.affectedRows }; } catch (x) { return { err: x.message }; } finally { await d.exec("reset role;"); } };
  for (const n of ["alex", "lucas", "ines"]) await as2(n, `select public.fr_save_profile('${n}', '${n}', null)`);
  await as2("lucas", `select public.fr_request('${U.alex}')`); await as2("alex", `select public.fr_answer('${U.lucas}', true)`);
  const plein = (k, n, who = "alex", j = "current_date") => d.exec(`insert into fr_priv.compteurs values ('${U[who]}', '${k}', ${j}, ${n}) on conflict (user_id, k) do update set n = ${n}, jour = ${j}`);
  const id = i => `bbbbbbbb-0000-4000-8000-${String(i).padStart(12, "0")}`, pub = (i, pay = "{}") => `select public.fr_publish('{"id":"${id(i)}","section":"sport","kind":"record","title":"S","payload":${pay}}'::jsonb)`;
  const lim = r => /limite du jour/.test(r.err || "");
  check("compteurs : ni lus ni remis à zéro par un compte", !!(await as2("alex", "select * from fr_priv.compteurs")).err && !!(await as2("alex", "delete from fr_priv.compteurs")).err && !!(await as2("alex", "select fr_priv.compter('x', 1)")).err);
  check("notification inventée refusée", !!(await as2("alex", `select fr_priv.notify('${U.lucas}', 'request', '${U.ines}', null, null, null)`)).err);
  check("publier", !(await as2("alex", pub(1))).err); await plein("publication", 200);
  check("publications : la 201e du jour refusée", lim(await as2("alex", pub(2))));
  check("… renvoyer une publication déjà là reste possible", !(await as2("alex", pub(1, '{"a":1}'))).err);
  check("… l'autre compte n'est pas touché", !(await as2("lucas", pub(3))).err);
  await plein("publication", 200, "alex", "current_date - 1"); check("… le lendemain, ça repart", !(await as2("alex", pub(2))).err);
  await d.exec(`alter table public.fr_shares disable trigger fr_shares_limite; insert into public.fr_shares (owner, section, kind, title, payload) select '${U.alex}', 'sport', 'record', 'x', '{}' from generate_series(1, 4998); alter table public.fr_shares enable trigger fr_shares_limite;`);
  check("5 000 publications au plus", /espace Amis plein/.test((await as2("alex", pub(9))).err || ""));
  check("… on peut toujours en retirer, puis publier", !(await as2("alex", `select public.fr_unpublish('${id(2)}')`)).err && !(await as2("alex", pub(9))).err);
  await d.exec(`delete from public.fr_shares where owner = '${U.alex}'`); const gros = `(select jsonb_agg(md5(random()::text || x)) from generate_series(1, 5000) x)`;
  await d.exec(`alter table public.fr_shares disable trigger fr_shares_limite; insert into public.fr_shares (id, owner, section, kind, title, payload) select ('cccccccc-0000-4000-8000-' || lpad(g::text, 12, '0'))::uuid, '${U.alex}', 'sport', 'record', 'x', ${gros} from generate_series(1, 120) g; alter table public.fr_shares enable trigger fr_shares_limite;`);
  check("20 Mo au plus : ajout refusé", /espace Amis plein/.test((await as2("alex", pub(10))).err || ""), (await q(`select sum(pg_column_size(payload)) o from public.fr_shares where owner = '${U.alex}'`))[0]);
  check("… alléger une publication passe", !(await as2("alex", `update public.fr_shares set payload = '{}' where id = 'cccccccc-0000-4000-8000-000000000001'`)).err);
  await d.exec(`delete from public.fr_shares where owner = '${U.alex}'`); await as2("alex", pub(20)); await as2("alex", pub(21));
  await as2("lucas", `select public.fr_react('${id(20)}', '🔥')`); await plein("reaction", 300, "lucas"); check("réactions limitées", lim(await as2("lucas", `select public.fr_react('${id(21)}', '🔥')`)));
  check("… changer la sienne reste possible", !(await as2("lucas", `select public.fr_react('${id(20)}', '👏')`)).err);
  await plein("commentaire", 200, "lucas"); check("commentaires limités, même en écrivant dans la table", lim(await as2("lucas", `select public.fr_comment('${id(30)}', '${id(20)}', null, 'a')`)) && lim(await as2("lucas", `insert into public.fr_comments (share_id, body) values ('${id(20)}', 'a')`)));
  await plein("signalement", 20, "lucas"); check("signalements limités", lim(await as2("lucas", `select public.fr_report('${U.alex}', null, null, 'x')`)));
  await plein("demande", 50, "lucas"); check("demandes d'ami limitées", lim(await as2("lucas", `select public.fr_request('${U.ines}')`)));
  check("recherche normale", (await as2("ines", "select * from public.fr_search('ale')")).rows?.length === 1); await plein("recherche", 500, "ines"); check("recherche limitée", lim(await as2("ines", "select * from public.fr_search('ale')")));
  const ph = (who, n, dos = who) => as2(who, `insert into storage.objects (bucket_id, name) values ('fr-photos', '${U[dos]}/${n}')`);
  check("photo : nom inventé refusé", !!(await ph("alex", "x.jpg")).err && !!(await ph("alex", `a/${id(1)}.jpg`)).err && !!(await ph("alex", `${id(1)}.jpg.exe`)).err && !!(await ph("alex", `${id(1)}.jpg`, "lucas")).err);
  await d.exec(`insert into storage.objects (bucket_id, name, owner, metadata) select 'fr-photos', '${U.alex}/dddddddd-0000-4000-8000-' || lpad(g::text, 12, '0') || '.jpg', '${U.alex}', '{"size": 100000}' from generate_series(1, 199) g`);
  check("O9 : la 200e photo passe, la 201e est refusée", !(await ph("alex", `${id(1)}.jpg`)).err && !!(await ph("alex", `${id(2)}.jpg`)).err);
  check("… l'autre compte peut envoyer la sienne", !(await ph("lucas", `${id(3)}.jpg`)).err);
  await d.exec(`insert into storage.objects (bucket_id, name, owner, metadata) select 'fr-photos', '${U.ines}/eeeeeeee-0000-4000-8000-' || lpad(g::text, 12, '0') || '.jpg', '${U.ines}', '{"size": 512000}' from generate_series(1, 103) g`);
  check("O9 : place pleine (50 Mo) : refusée même avec moins de 200 photos", !!(await ph("ines", `${id(4)}.jpg`)).err);
  await d.exec(`delete from storage.objects where name like '${U.ines}/eeeeeeee-%' and name > '${U.ines}/eeeeeeee-0000-4000-8000-000000000100'`);
  check("… avec un peu de place libérée, elle passe", !(await ph("ines", `${id(4)}.jpg`)).err);
  // points de la relecture du 25/12
  await d.exec(`delete from fr_priv.compteurs`);
  check("texte qui se compresse bien : la vraie taille compte", !!(await as2("alex", `insert into public.fr_shares (section, kind, title, payload) values ('sport', 'record', 'x', jsonb_build_object('a', repeat('a', 3000000)))`)).err);
  check("référence géante refusée", !!(await as2("alex", `insert into public.fr_shares (section, kind, title, ref, payload) values ('sport', 'record', 'x', repeat('a', 5000), '{}')`)).err);
  check("réglages géants refusés", !!(await as2("alex", `select public.fr_set_prefs(jsonb_build_object('a', repeat('a', 100000)))`)).err);
  for (let i = 0; i < 5; i++) await as2("alex", "select public.fr_contacts_set(null, '{}')");
  check("contacts : 5 par jour, même en refaisant son profil", lim(await as2("alex", "select public.fr_contacts_set(null, '{}')")) && !(await as2("alex", "select public.fr_leave()")).err && !(await as2("alex", "select public.fr_save_profile('alex', 'Alex', 'Nantes')")).err && lim(await as2("alex", "select public.fr_contacts_set(null, '{}')")));
  await plein("pseudo", 300, "ines"); check("pseudos essayés : limités", lim(await as2("ines", "select public.fr_pseudo_free('abc')")));
  await as2("ines", `select public.fr_request('${U.alex}')`); const vil = async (w, o) => [(await as2(w, `select city from public.fr_friends() where user_id = '${U[o]}'`)).rows?.[0]?.city, (await as2(w, "select city from public.fr_search('ale')")).rows?.[0]?.city];
  check("ville : pas donnée après une simple demande", JSON.stringify(await vil("ines", "alex")) === "[null,null]", await vil("ines", "alex"));
  check("… ni en lisant la table", !!(await as2("ines", "select city from public.fr_profiles")).err);
  await as2("alex", `select public.fr_answer('${U.ines}', true)`); check("… donnée une fois ami", JSON.stringify(await vil("ines", "alex")) === '["Nantes","Nantes"]', await vil("ines", "alex"));
  check("modifier son profil garde le reste", (await as2("alex", "select public.fr_save_profile('alex', 'Al', 'Nantes') p")).rows?.[0]?.p?.name === "Al");
  const code = (await q(`select code from public.fr_profiles where user_id = '${U.alex}'`))[0].code; await as2("alex", `select public.fr_block('${U.ines}')`);
  check("bloqué : même réponse qu'un code inconnu", (await as2("ines", `select public.fr_add('${code}')`)).err === (await as2("ines", "select public.fr_add('ZZZZZZZZ')")).err);
  check("photo : pas de déplacement dans un sous-dossier", !!(await as2("alex", `update storage.objects set name = '${U.alex}/a/b.jpg' where name = '${U.alex}/${id(1)}.jpg'`)).err && (await as2("alex", `update storage.objects set owner = owner where name = '${U.alex}/${id(1)}.jpg'`)).n === 1);
  await d.exec("update storage.buckets set public = true, file_size_limit = null"); await d.exec(schema); check("dossier des photos : privé et limité, même s'il existait", (await q("select public p, file_size_limit::int l from storage.buckets"))[0].l === 512000 && !(await q("select public p from storage.buckets"))[0].p);
  await as2("alex", pub(40)); // (« Désactiver » plus haut a retiré ses publications)
  await d.exec(`delete from auth.users where id = '${U.lucas}'`);
  check("compte supprimé : plus rien de lui dans Amis, l'autre garde le sien", (await q(`select (select count(*) from fr_priv.compteurs where user_id = '${U.lucas}') + (select count(*) from public.fr_links) + (select count(*) from public.fr_reactions) + (select count(*) from public.fr_profiles where user_id = '${U.lucas}') n`))[0].n == 0 && (await q(`select count(*)::int n from public.fr_shares where owner = '${U.alex}'`))[0].n === 1);
}

// --- scénario complet ---
const db = await fresh();
await db.exec(schema);
await db.exec(Object.values(U).map(id => `insert into auth.users values ('${id}');`).join("") + AGES);
// exécute du SQL comme un compte (ou anon) ; renvoie { rows } ou { err }
async function as(who, sql, params) {
  const sub = who === "anon" ? "" : U[who];
  await db.exec(`select set_config('request.jwt.claim.sub', '${sub}', false); set role ${who === "anon" ? "anon" : "authenticated"};`);
  try { const r = await db.query(sql, params || []); return { rows: r.rows, n: r.affectedRows }; }
  catch (x) { return { err: x.message }; }
  finally { await db.exec("reset role;"); }
}
const rpc = (who, fn, args = "") => as(who, `select * from public.${fn}(${args})`);

// profils
check("pseudo valide accepté", !(await as("alex", "insert into public.fr_profiles (pseudo, name, city) values ('alex', 'Alex', 'Nantes')")).err);
for (const bad of ["ab", "Abc", "a b", ".abc", "abc.", "x".repeat(21), "été"]) check(`pseudo refusé « ${bad} »`, !!(await as("lucas", "insert into public.fr_profiles (pseudo, name) values ($1, 'L')", [bad])).err);
check("pseudo déjà pris refusé", !!(await as("lucas", "insert into public.fr_profiles (pseudo, name) values ('alex', 'Lucas')")).err);
check("fr_pseudo_free : pris", (await rpc("lucas", "fr_pseudo_free", "'Alex'")).rows[0].fr_pseudo_free === false);
check("fr_pseudo_free : libre", (await rpc("lucas", "fr_pseudo_free", "'lucas_m'")).rows[0].fr_pseudo_free === true);
for (const [u, ps, nm, ct] of [["lucas", "lucas_m", "Lucas", null], ["ines", "ines.fit", "Inès", "Lyon"], ["karim", "karim92", "Karim", null], ["emma", "alex.dupont", "Alex", "Lyon"], ["zoe", "alexfit92", "Alex", "Nantes"]])
  check(`profil ${ps}`, !(await as(u, "insert into public.fr_profiles (pseudo, name, city) values ($1, $2, $3)", [ps, nm, ct])).err);
check("nom trop long refusé", !!(await as("alex", "update public.fr_profiles set name = $1 where user_id = auth.uid()", ["n".repeat(41)])).err);
check("le code d'invitation ne se lit pas dans la table", !!(await as("alex", "select code from public.fr_profiles")).err);
const me = (await rpc("alex", "fr_me")).rows[0].fr_me;
check("fr_me donne le code et les réglages", me && /^[A-HJ-NP-Z]{6}$/.test(me.code) && me.prefs && me.name === "Alex", me);
check("anon : aucun accès aux profils", !!(await as("anon", "select user_id from public.fr_profiles")).err);
check("anon : aucune fonction", !!(await rpc("anon", "fr_me")).err);
check("on ne voit pas un profil sans lien", (await as("lucas", `select user_id from public.fr_profiles where user_id = '${U.alex}'`)).rows.length === 0);
check("on ne peut pas lister tous les comptes", (await as("lucas", "select user_id from public.fr_profiles")).rows.length === 1);
check("on ne modifie pas le profil d'un autre", (await as("lucas", `update public.fr_profiles set name = 'X' where user_id = '${U.alex}'`)).n === 0);

// recherche
check("recherche : moins de 3 caractères = rien", (await rpc("alex", "fr_search", "'al'")).rows.length === 0);
let s = await rpc("alex", "fr_search", "'alex'");
check("recherche par identifiant : alex.dupont et alexfit92, sans leur prénom", s.rows.length === 2 && s.rows.every(r => r.name === null && r.status === "none"), s.rows);
check("O6 : plus de recherche par le prénom (« Inès » ne trouve pas ines.fit)", (await rpc("alex", "fr_search", "'inès'")).rows.length === 0);
check("recherche avec @", (await rpc("alex", "fr_search", "'@alexfit'")).rows.length === 1);
check("recherche : jamais soi-même", (await rpc("alex", "fr_search", "'vuth'")).rows.length === 0);
check("recherche : _ n'est pas un joker", (await rpc("alex", "fr_search", "'lu_'")).rows.length === 0);
check("recherche : la ville d'un inconnu n'est pas donnée", s.rows.every(r => r.city === null), s.rows);

// demandes d'amis
let r = await rpc("alex", "fr_request", `'${U.lucas}'`);
check("demande envoyée (en attente)", r.rows?.[0]?.fr_request?.status === "pending", r);
check("demande en double : pas d'erreur, toujours en attente", (await rpc("alex", "fr_request", `'${U.lucas}'`)).rows?.[0]?.fr_request?.status === "pending");
check("on ne crée pas de lien directement", !!(await as("alex", `insert into public.fr_links (requester, target, status) values ('${U.alex}', '${U.ines}', 'accepted')`)).err);
check("la personne demandée voit le profil", (await as("lucas", `select pseudo from public.fr_profiles where user_id = '${U.alex}'`)).rows.length === 1);
check("notification de demande", (await rpc("lucas", "fr_inbox")).rows.some(n => n.kind === "request" && n.pseudo === "alex"));
check("on n'accepte pas sa propre demande", (await rpc("alex", "fr_answer", `'${U.lucas}', true`), (await as("alex", "select status from public.fr_links")).rows[0].status === "pending"));
await rpc("lucas", "fr_answer", `'${U.alex}', true`);
check("demande acceptée", (await as("alex", "select status from public.fr_links")).rows[0].status === "accepted");
check("notification d'acceptation", (await rpc("alex", "fr_inbox")).rows.some(n => n.kind === "accept" && n.pseudo === "lucas_m"));
r = await rpc("ines", "fr_add", `'${me.code.toLowerCase()}'`);
check("ajout par code d'invitation (minuscules) = demande", r.rows?.[0]?.fr_add?.status === "pending", r);
r = await rpc("alex", "fr_request", `'${U.ines}'`);
check("demande croisée = amitié acceptée", r.rows?.[0]?.fr_add === undefined && r.rows?.[0]?.fr_request?.status === "accepted", r);
check("mauvais code : « introuvable », sans erreur (pour que l'essai compte)", (await rpc("karim", "fr_add", "'ZZZZZZ'")).rows[0].fr_add.status === "none");
await rpc("karim", "fr_request", `'${U.ines}'`); await rpc("ines", "fr_answer", `'${U.karim}', true`);
await rpc("karim", "fr_request", `'${U.lucas}'`); await rpc("lucas", "fr_answer", `'${U.karim}', false`);
await db.query(`insert into public.fr_links (requester, target) values ('${U.zoe}', '${U.emma}')`);
let dup = null; try { await db.query(`insert into public.fr_links (requester, target) values ('${U.emma}', '${U.zoe}')`); } catch (x) { dup = x.message; }
check("une seule ligne par paire (deux demandes croisées au même instant)", !!dup, dup);
await db.query(`delete from public.fr_links where requester = '${U.zoe}' and target = '${U.emma}'`);
check("demande refusée = retirée", (await as("karim", `select 1 from public.fr_links where target = '${U.lucas}'`)).rows.length === 0);
let F = (await rpc("alex", "fr_friends")).rows;
check("fr_friends : 2 amis avec nom", F.length === 2 && F.every(x => x.status === "friends" && x.name), F);
check("amis en commun (Inès et Karim : 0 ; alex-ines via personne)", F.find(x => x.pseudo === "ines.fit").mutual === 0);

// publications
const W1 = "aaaaaaaa-0000-4000-8000-000000000001", W2 = "aaaaaaaa-0000-4000-8000-000000000002";
const ins = (who, id, kind = "workout", owner) => as(who, `insert into public.fr_shares (id, ${owner ? "owner, " : ""}section, kind, ref, title, summary, payload) values ($1, ${owner ? `'${owner}', ` : ""}'sport', $2, 'w-1', 'Pecs / Dos', '52 min', '{"dur":52}')`, [id, kind]);
check("publication de séance", !(await ins("alex", W1)).err);
check("publication au nom d'un autre refusée", !!(await ins("alex", W2, "workout", U.lucas)).err);
check("type inconnu refusé", !!(await ins("alex", W2, "weight")).err);
check("renvoi de la même publication (file d'attente) = mise à jour", !(await as("alex", `insert into public.fr_shares (id, section, kind, title, payload) values ('${W1}', 'sport', 'workout', 'Pecs / Dos', '{"dur":53}') on conflict (id) do update set payload = excluded.payload, updated_at = now()`)).err);
check("un autre ne peut pas écraser ma publication", !!(await as("lucas", `insert into public.fr_shares (id, section, kind, title, payload) values ('${W1}', 'sport', 'workout', 'X', '{}') on conflict (id) do update set title = excluded.title`)).err);
check("photo rangée chez un autre refusée", !!(await as("alex", `update public.fr_shares set photo = '${U.lucas}/${W1}.jpg' where id = '${W1}'`)).err);
check("photo rangée chez soi acceptée", !(await as("alex", `update public.fr_shares set photo = '${U.alex}/${W1}.jpg' where id = '${W1}'`)).err);
check("un ami lit la publication", (await as("lucas", "select id from public.fr_shares")).rows.length === 1);
check("un non-ami ne la lit pas", (await as("karim", "select id from public.fr_shares")).rows.length === 0);
check("anon ne la lit pas", !!(await as("anon", "select id from public.fr_shares")).err);
check("demande en attente ne suffit pas", (await rpc("alex", "fr_request", `'${U.zoe}'`), (await as("zoe", "select id from public.fr_shares")).rows.length === 0));

// réactions
check("réaction d'un ami", !(await as("lucas", `insert into public.fr_reactions (share_id, emoji) values ('${W1}', '🔥')`)).err);
check("une seule réaction par personne : changer = remplacer", !(await as("lucas", `insert into public.fr_reactions (share_id, emoji) values ('${W1}', '💪') on conflict (share_id, user_id) do update set emoji = excluded.emoji`)).err
  && (await as("alex", "select emoji from public.fr_reactions")).rows.map(x => x.emoji).join() === "💪");
check("emoji inconnu refusé", !!(await as("ines", `insert into public.fr_reactions (share_id, emoji) values ('${W1}', '💩')`)).err);
check("pas de réaction à sa propre publication", !!(await as("alex", `insert into public.fr_reactions (share_id, emoji) values ('${W1}', '🔥')`)).err);
check("pas de réaction d'un non-ami", !!(await as("karim", `insert into public.fr_reactions (share_id, emoji) values ('${W1}', '🔥')`)).err);
check("réaction au nom d'un autre refusée", !!(await as("ines", `insert into public.fr_reactions (share_id, user_id, emoji) values ('${W1}', '${U.lucas}', '🔥')`)).err);
await as("ines", `insert into public.fr_reactions (share_id, emoji) values ('${W1}', '🔥')`);
let feed = (await rpc("alex", "fr_feed")).rows;
check("fil : réactions comptées", feed[0].reactions["💪"] === 1 && feed[0].reactions["🔥"] === 1 && feed[0].my_reaction === null, feed[0]);
check("fil : ma réaction", (await rpc("lucas", "fr_feed")).rows[0].my_reaction === "💪");
check("notification de réaction", (await rpc("alex", "fr_inbox")).rows.filter(n => n.kind === "reaction").length === 2);

// commentaires
const C1 = "cccccccc-0000-4000-8000-000000000001", C2 = "cccccccc-0000-4000-8000-000000000002";
check("commentaire d'un ami", !(await as("lucas", `insert into public.fr_comments (id, share_id, body) values ('${C1}', '${W1}', 'Monstre 😮')`)).err);
check("commentaire renvoyé (file d'attente) = refusé sans doublon", !!(await as("lucas", `insert into public.fr_comments (id, share_id, body) values ('${C1}', '${W1}', 'Monstre 😮')`)).err);
check("commentaire vide refusé", !!(await as("ines", `insert into public.fr_comments (share_id, body) values ('${W1}', '   ')`)).err);
check("commentaire d'un non-ami refusé", !!(await as("karim", `insert into public.fr_comments (share_id, body) values ('${W1}', 'salut')`)).err);
check("réponse", !(await as("alex", `insert into public.fr_comments (id, share_id, parent_id, body) values ('${C2}', '${W1}', '${C1}', 'Merci')`)).err);
check("réponse à une réponse refusée", !!(await as("ines", `insert into public.fr_comments (share_id, parent_id, body) values ('${W1}', '${C2}', 'x')`)).err);
check("notification de commentaire", (await rpc("alex", "fr_inbox")).rows.some(n => n.kind === "comment"));
check("notification de réponse", (await rpc("lucas", "fr_inbox")).rows.some(n => n.kind === "reply" && n.pseudo === "alex"));
let th = (await rpc("ines", "fr_thread", `'${W1}'`)).rows;
check("fil de commentaires avec les noms (Lucas n'est pas l'ami d'Inès)", th.length === 2 && th[0].name === "Lucas" && th[1].parent_id === C1, th);
check("Inès ne lit pas le profil de Lucas directement", (await as("ines", `select 1 from public.fr_profiles where user_id = '${U.lucas}'`)).rows.length === 0);
check("non-ami : fil de commentaires refusé", !!(await rpc("karim", "fr_thread", `'${W1}'`)).err);
check("réaction sur un commentaire", !(await as("ines", `insert into public.fr_comment_reactions (comment_id, emoji) values ('${C1}', '❤️')`)).err);
check("pas de réaction à son propre commentaire", !!(await as("lucas", `insert into public.fr_comment_reactions (comment_id, emoji) values ('${C1}', '❤️')`)).err);
check("réactions du commentaire dans le fil", (await rpc("alex", "fr_thread", `'${W1}'`)).rows[0].reactions["❤️"] === 1);
check("fil : 2 commentaires comptés", (await rpc("alex", "fr_feed")).rows[0].comments === 2);
check("Inès ne peut pas retirer le commentaire de Lucas", (await as("ines", `delete from public.fr_comments where id = '${C1}'`)).n === 0);
check("Alex retire un commentaire sous sa publication", (await as("alex", `delete from public.fr_comments where id = '${C1}'`)).n === 1);
check("la réponse part avec", (await rpc("alex", "fr_feed")).rows[0].comments === 0);
await as("lucas", `insert into public.fr_comments (share_id, body) values ('${W1}', 'Bravo')`);
check("Lucas retire son commentaire", (await as("lucas", `delete from public.fr_comments where body = 'Bravo'`)).n === 1);

// relances
let nu = await rpc("karim", "fr_nudge", `'${U.ines}'`);
check("relance d'un ami sans séance depuis 2 jours", !nu.err, nu);
check("une seule relance par jour", /déjà relancé/.test((await rpc("karim", "fr_nudge", `'${U.ines}'`)).err || ""));
check("pas de relance d'un non-ami", !!(await rpc("karim", "fr_nudge", `'${U.alex}'`)).err);
check("pas de relance si séance publiée il y a moins de 2 jours", /entraîné/.test((await rpc("lucas", "fr_nudge", `'${U.alex}'`)).err || ""));
check("notification de relance", (await rpc("ines", "fr_inbox")).rows.some(n => n.kind === "nudge" && n.name === "Karim"));
await as("ines", `update public.fr_profiles set prefs = '{"nudge":false}' where user_id = auth.uid()`);
check("relances coupées", /coupées/.test((await rpc("alex", "fr_nudge", `'${U.ines}'`)).err || ""));
check("on ne crée pas de relance directement", !!(await as("alex", `insert into public.fr_nudges (to_user) values ('${U.ines}')`)).err);
await as("alex", `update public.fr_profiles set prefs = '{"n_react":false}' where user_id = auth.uid()`);
const nb = (await rpc("alex", "fr_inbox")).rows.length;
await as("ines", `delete from public.fr_reactions where user_id = auth.uid()`); await as("ines", `insert into public.fr_reactions (share_id, emoji) values ('${W1}', '👏')`);
check("notifications de réactions coupées", (await rpc("alex", "fr_inbox")).rows.length === nb);
await rpc("alex", "fr_read");
check("tout marqué lu", (await rpc("alex", "fr_inbox")).rows.every(n => n.read));
check("on ne lit pas les notifications des autres", (await as("alex", "select id from public.fr_notifs")).rows.every(() => true) && (await as("lucas", `select id from public.fr_notifs where user_id = '${U.alex}'`)).rows.length === 0);

// suggestions et amis en commun
let sg = (await rpc("alex", "fr_suggest")).rows;
check("suggestion d'ami d'ami (Karim, via Inès) avec 1 ami en commun", sg.length === 1 && sg[0].pseudo === "karim92" && sg[0].mutual === 1 && sg[0].why === "friends", sg);
await rpc("karim", "fr_request", `'${U.lucas}'`); await rpc("lucas", "fr_answer", `'${U.karim}', true`);
check("2 amis en commun", (await rpc("alex", "fr_suggest")).rows[0].mutual === 2);
check("pas de suggestion pour une demande déjà envoyée (Zoé)", !(await rpc("alex", "fr_suggest")).rows.some(x => x.pseudo === "alexfit92"));

// contacts hachés
const h = n => (BigInt(n) * 7919n).toString(16).padStart(64, "0");
check("contacts : empreinte invalide refusée", !!(await rpc("alex", "fr_contacts_set", `'${h(1)}', array['1234']`)).err);
await rpc("emma", "fr_contacts_set", `'${h(5)}', array[]::text[]`);
await rpc("alex", "fr_contacts_set", `'${h(1)}', array['${h(5)}','${h(6)}']`);
check("contact pas réciproque (Emma n'a pas le numéro d'Alex) : pas de suggestion", !(await rpc("alex", "fr_suggest")).rows.some(x => x.why === "contact"));
await rpc("emma", "fr_contacts_set", `'${h(5)}', array['${h(1)}']`);
sg = (await rpc("alex", "fr_suggest")).rows;
check("contact suggéré quand chacun a le numéro de l'autre", sg[0]?.pseudo === "alex.dupont" && sg[0]?.why === "contact", sg);
for (let i = 0; i < 3; i++) await rpc("emma", "fr_contacts_set", `'${h(5)}', array['${h(1)}']`);
check("contacts : 5 envois par jour au plus", /demain/.test((await rpc("emma", "fr_contacts_set", `'${h(5)}', array['${h(1)}']`)).err || ""));
check("pas de contact si l'autre n'a pas activé (Zoé : pas de numéro)", !sg.some(x => x.pseudo === "alexfit92"));
await rpc("alex", "fr_contacts_off");
check("contacts coupés : plus de suggestion de contact", !(await rpc("alex", "fr_suggest")).rows.some(x => x.why === "contact"));
await rpc("alex", "fr_contacts_set", `'${h(1)}', array['${h(5)}']`);
check("on ne lit pas les contacts des autres (seulement les siens)", (await as("emma", "select user_id from public.fr_contacts")).rows.every(x => x.user_id === U.emma) && (await as("emma", "select user_id from public.fr_phones")).rows.every(x => x.user_id === U.emma));
check("on n'écrit pas ses contacts directement", !!(await as("emma", `insert into public.fr_contacts (h) values ('${h(9)}')`)).err);

// photos (Storage)
check("photo dans son dossier", !(await as("alex", `insert into storage.objects (bucket_id, name) values ('fr-photos', '${U.alex}/${W1}.jpg')`)).err);
check("photo dans le dossier d'un autre refusée", !!(await as("alex", `insert into storage.objects (bucket_id, name) values ('fr-photos', '${U.lucas}/x.jpg')`)).err);
check("un ami voit la photo", (await as("lucas", "select name from storage.objects")).rows.length === 1);
check("un non-ami ne la voit pas", (await as("karim", "select name from storage.objects")).rows.length === 0);
await as("alex", `insert into storage.objects (bucket_id, name) values ('fr-photos', '${U.alex}/aaaaaaaa-0000-4000-8000-0000000000ff.jpg')`);
check("une photo qu'aucune publication n'utilise : invisible pour un ami, visible pour moi", (await as("lucas", "select name from storage.objects")).rows.length === 1 && (await as("alex", "select name from storage.objects")).rows.length === 2);
check("un ami ne retire pas la photo", (await as("lucas", "delete from storage.objects")).n === 0);

// blocage
await as("lucas", `insert into public.fr_comments (share_id, body) values ('${W1}', 'avant blocage')`);
const L1 = "bbbbbbbb-0000-4000-8000-000000000001";
await ins("lucas", L1); await as("alex", `insert into public.fr_reactions (share_id, emoji) values ('${L1}', '🔥')`);
check("Inès voit le commentaire de Lucas avant blocage", (await rpc("ines", "fr_thread", `'${W1}'`)).rows.some(c => c.name === "Lucas"));
await as("ines", `insert into public.fr_comments (share_id, body) values ('${W1}', 'commentaire d''Inès')`);
await rpc("ines", "fr_block", `'${U.lucas}'`);
check("bloqué : Inès ne voit plus les commentaires de Lucas chez un ami commun", !(await rpc("ines", "fr_thread", `'${W1}'`)).rows.some(c => c.name === "Lucas"));
check("bloqué dans les deux sens : Lucas ne voit plus ceux d'Inès", !(await rpc("lucas", "fr_thread", `'${W1}'`)).rows.some(c => c.name === "Inès"));
check("bloqué : absent de la recherche", (await rpc("ines", "fr_search", "'lucas'")).rows.length === 0 && (await rpc("lucas", "fr_search", "'ines'")).rows.length === 0);
check("bloqué : pas de demande possible (dans les deux sens)", !!(await rpc("lucas", "fr_request", `'${U.ines}'`)).err && !!(await rpc("ines", "fr_request", `'${U.lucas}'`)).err);
check("liste des bloqués avec le nom", (await rpc("ines", "fr_blocked")).rows[0]?.name === "Lucas");
check("l'autre ne voit pas qu'il est bloqué", (await as("lucas", "select * from public.fr_blocks")).rows.length === 0);
await rpc("alex", "fr_block", `'${U.lucas}'`);
check("bloqué : amitié retirée", (await as("alex", `select 1 from public.fr_links where requester = '${U.lucas}' or target = '${U.lucas}'`)).rows.length === 0);
check("bloqué : plus de lecture de mes publications", (await as("lucas", `select 1 from public.fr_shares where owner = '${U.alex}'`)).rows.length === 0);
check("bloqué : plus de lecture des siennes", (await as("alex", `select 1 from public.fr_shares where owner = '${U.lucas}'`)).rows.length === 0);
check("bloqué : ses commentaires et réactions sous mes publications retirés", (await as("alex", `select 1 from public.fr_comments where user_id = '${U.lucas}'`)).rows.length === 0
  && (await as("alex", `select 1 from public.fr_reactions where user_id = '${U.lucas}'`)).rows.length === 0);
check("bloqué : ma réaction sur sa publication retirée", (await as("lucas", `select 1 from public.fr_reactions where user_id = '${U.alex}'`)).rows.length === 0);
check("bloqué : son profil invisible", (await as("alex", `select 1 from public.fr_profiles where user_id = '${U.lucas}'`)).rows.length === 0);
check("bloqué : photo invisible", (await as("lucas", "select name from storage.objects")).rows.length === 0);
await rpc("alex", "fr_unblock", `'${U.lucas}'`);
check("débloqué : pas d'amitié retrouvée toute seule", (await as("lucas", `select 1 from public.fr_shares where owner = '${U.alex}'`)).rows.length === 0);

// fonctions d'écriture de l'app (droits du compte connecté)
const W3 = "aaaaaaaa-0000-4000-8000-000000000003";
check("fr_publish : publier", !(await rpc("ines", "fr_publish", `'{"id":"${W3}","section":"sport","kind":"record","title":"Squat","summary":"150 kg × 3","payload":{"w":150,"r":3}}'::jsonb`)).err);
check("fr_publish : renvoi = mise à jour", !(await rpc("ines", "fr_publish", `'{"id":"${W3}","section":"sport","kind":"record","title":"Squat","summary":"155 kg × 3","payload":{"w":155,"r":3}}'::jsonb`)).err
  && (await as("karim", `select summary from public.fr_shares where id = '${W3}'`)).rows[0]?.summary === "155 kg × 3");
check("fr_publish : on n'écrase pas la publication d'un autre", !!(await rpc("karim", "fr_publish", `'{"id":"${W3}","section":"sport","kind":"record","title":"X","payload":{}}'::jsonb`)).err);
await as("karim", `insert into public.fr_shares (id, section, kind, title, payload, created_at) values ('aaaaaaaa-0000-4000-8000-000000000005', 'sport', 'workout', 'Futur', '{}', '2099-01-01')`);
check("écriture directe : date future ramenée à maintenant aussi", (await as("karim", "select created_at from public.fr_shares where id = 'aaaaaaaa-0000-4000-8000-000000000005'")).rows[0].created_at < new Date(Date.now() + 60000));
check("fr_publish : date future ramenée à maintenant", (await rpc("karim", "fr_publish", `'{"id":"aaaaaaaa-0000-4000-8000-000000000004","section":"sport","kind":"workout","title":"Jambes","payload":{},"created_at":"2099-01-01T00:00:00Z"}'::jsonb`),
  (await as("karim", "select created_at from public.fr_shares where id = 'aaaaaaaa-0000-4000-8000-000000000004'")).rows[0].created_at < new Date(Date.now() + 60000)));
check("fr_react : réagir puis changer", !(await rpc("karim", "fr_react", `'${W3}', '🔥'`)).err && !(await rpc("karim", "fr_react", `'${W3}', '👏'`)).err
  && (await as("ines", `select emoji from public.fr_reactions where share_id = '${W3}'`)).rows.map(x => x.emoji).join() === "👏");
check("fr_react : retirer", !(await rpc("karim", "fr_react", `'${W3}', null`)).err && (await as("ines", `select 1 from public.fr_reactions where share_id = '${W3}'`)).rows.length === 0);
check("fr_react : non-ami refusé", !!(await rpc("zoe", "fr_react", `'${W3}', '🔥'`)).err);
const C5 = "cccccccc-0000-4000-8000-000000000005";
check("fr_comment : commenter deux fois le même id = un seul commentaire", !(await rpc("karim", "fr_comment", `'${C5}', '${W3}', null, ' Énorme '`)).err && !(await rpc("karim", "fr_comment", `'${C5}', '${W3}', null, ' Énorme '`)).err
  && (await rpc("ines", "fr_thread", `'${W3}'`)).rows.filter(c => c.body === "Énorme").length === 1);
check("fr_comment_react", !(await rpc("ines", "fr_comment_react", `'${C5}', '❤️'`)).err && (await rpc("ines", "fr_thread", `'${W3}'`)).rows[0].my_reaction === "❤️");
check("fr_uncomment : la propriétaire de la publication retire", !(await rpc("ines", "fr_uncomment", `'${C5}'`)).err && (await rpc("ines", "fr_thread", `'${W3}'`)).rows.length === 0);
check("fr_unpublish : un autre ne retire pas", (await rpc("karim", "fr_unpublish", `'${W3}'`), (await as("ines", `select 1 from public.fr_shares where id = '${W3}'`)).rows.length === 1));
check("fr_unpublish", (await rpc("ines", "fr_unpublish", `'${W3}'`), (await as("ines", `select 1 from public.fr_shares where id = '${W3}'`)).rows.length === 0));
check("fr_save_profile : modifier nom et ville", (await rpc("karim", "fr_save_profile", `'Karim92', 'Karim B', ' Paris '`)).rows[0].fr_save_profile.city === "Paris");
check("fr_save_profile : pseudo pris refusé", !!(await rpc("karim", "fr_save_profile", `'ines.fit', 'Karim', null`)).err);
check("fr_set_prefs", !(await rpc("karim", "fr_set_prefs", `'{"n_com":false}'::jsonb`)).err && (await rpc("karim", "fr_me")).rows[0].fr_me.prefs.n_com === false);
check("fr_unfriend", (await rpc("karim", "fr_unfriend", `'${U.ines}'`), (await as("karim", `select 1 from public.fr_links where requester = '${U.ines}' or target = '${U.ines}'`)).rows.length === 0));
check("fr_report", !(await rpc("zoe", "fr_report", `'${U.karim}', null, null, 'spam'`)).err);

// signalement
check("signalement : jamais écrit directement dans le tableau (seulement par fr_report, qui garde une copie)", !!(await as("karim", `insert into public.fr_reports (target_user, reason) values ('${U.alex}', 'spam')`)).err);
check("on ne lit que ses signalements", (await as("alex", "select id from public.fr_reports")).rows.length === 0);

// désactiver
await rpc("alex", "fr_leave");
check("désactiver : profil retiré", (await rpc("alex", "fr_me")).rows[0].fr_me === null);
check("désactiver : publications retirées", (await as("ines", `select 1 from public.fr_shares where owner = '${U.alex}'`)).rows.length === 0);
check("désactiver : liens et contacts retirés", (await as("ines", `select 1 from public.fr_links where requester = '${U.alex}' or target = '${U.alex}'`)).rows.length === 0
  && (await db.query(`select count(*)::int n from public.fr_contacts where user_id = '${U.alex}'`)).rows[0].n === 0);
check("désactiver : plus de demande possible vers lui", !!(await rpc("ines", "fr_request", `'${U.alex}'`)).err);


// ===================== lot 3 : la communauté (code de 6 lettres, jours, classement, défis) =====================
{
  const L = await fresh(); await L.exec(schema);
  await L.exec(Object.values(U).map(id => `insert into auth.users values ('${id}');`).join("") + AGES);
  const as3 = async (who, sql, params) => { await L.exec(`select set_config('request.jwt.claim.sub', '${who === "anon" ? "" : U[who]}', false); set role ${who === "anon" ? "anon" : "authenticated"};`);
    try { const r = await L.query(sql, params || []); return { rows: r.rows }; } catch (x) { return { err: x.message }; } finally { await L.exec("reset role;"); } };
  const r3 = (who, fn, args = "") => as3(who, `select * from public.${fn}(${args})`);
  for (const n of ["alex", "lucas", "ines", "karim", "zoe"]) await as3(n, `select public.fr_save_profile('${n}x', '${n}', null)`);
  const friends = async (a, b) => { await r3(a, "fr_request", `'${U[b]}'`); await r3(b, "fr_answer", `'${U[a]}', true`); };
  await friends("alex", "lucas"); await friends("alex", "ines"); await friends("lucas", "karim");
  // O3 : sans le choix « Participer au classement et aux défis », rien ne part
  check("O3 : choix éteint au départ : mes jours sont refusés", /classement coupé/.test((await r3("alex", "fr_day_set", `jsonb_build_array(jsonb_build_object('day', current_date, 'seances', 1))`)).err || ""));
  check("O3 : choix éteint : pas de défi", /active d'abord/.test((await r3("alex", "fr_defi_new", `'${U.lucas}', 'seances', 3`)).err || ""));
  for (const n of ["alex", "lucas", "ines", "karim"]) await as3(n, `select public.fr_set_prefs('{"board": true}'::jsonb)`); // Zoé ne participe pas
  const code = async who => (await r3(who, "fr_me")).rows[0].fr_me.code;
  const codes = []; for (const n of ["alex", "lucas", "ines", "karim", "zoe"]) codes.push(await code(n)); // l'un après l'autre : une seule session
  check("lot 3 : codes de 6 lettres, sans I ni O, tous différents", codes.every(c => /^[A-HJ-NP-Z]{6}$/.test(c)) && new Set(codes).size === 5, codes);
  const zc = codes[4];
  const za = await r3("karim", "fr_add", `'${zc.slice(0, 3).toLowerCase()} ${zc.slice(3)}'`);
  check("lot 3 : code tapé en minuscules avec un espace accepté", za.rows && za.rows[0].fr_add.status === "pending", za);
  check("lot 3 : son propre code = introuvable", (await r3("zoe", "fr_add", `'${zc}'`)).rows[0].fr_add.status === "none");
  check("lot 3 : visiteur refusé", !!(await r3("anon", "fr_add", `'${zc}'`)).err && !!(await r3("anon", "fr_board", "current_date")).err && !!(await r3("anon", "fr_defis")).err);
  await L.exec(`insert into fr_priv.compteurs values ('${U.ines}', 'code', current_date, 30) on conflict (user_id, k) do update set n = 30, jour = current_date`);
  check("lot 3 : 31e essai de code du jour refusé (deviner un code est limité)", /limite du jour/.test((await r3("ines", "fr_add", `'${zc}'`)).err || ""));
  const old = await code("lucas"), nw = (await r3("lucas", "fr_code_new")).rows[0].fr_code_new;
  check("lot 3 : nouveau code ; l'ancien ne marche plus", /^[A-HJ-NP-Z]{6}$/.test(nw) && nw !== old && (await r3("zoe", "fr_add", `'${old}'`)).rows[0].fr_add.status === "none");
  await L.exec(`update public.fr_profiles set code = 'AB12CD34' where user_id = '${U.karim}'`);
  check("lot 3 : un ancien code de 8 caractères reste valable", (await r3("zoe", "fr_add", "'ab12cd34'")).rows[0].fr_add.status !== "none");

  // jours : seulement les miens, dates bornées, jamais lus par un autre
  const mon = (await L.query("select (current_date - (extract(isodow from current_date)::int - 1))::text m")).rows[0].m;
  const days = (who, arr) => r3(who, "fr_day_set", `'${JSON.stringify(arr.map(x => Object.assign({ min: 60 * (x.seances || 0) }, x)))}'::jsonb`); // l'app envoie aussi les minutes
  check("lot 3 : enregistrer mes jours", !(await days("alex", [{ day: mon, seances: 2, noted: true }, { day: "2000-01-01", seances: 5 }])).err);
  check("lot 3 : une date trop vieille est ignorée, un nombre énorme est borné", (await as3("alex", "select day::text, seances from public.fr_days")).rows.length === 1
    && !(await days("alex", [{ day: mon, seances: 999, noted: true }])).err && (await as3("alex", "select seances from public.fr_days")).rows[0].seances === 6);
  await days("alex", [{ day: mon, seances: 2, noted: true }]);
  check("lot 3 : écrire directement dans la table refusé", !!(await as3("alex", `insert into public.fr_days (day, seances) values (current_date - 1, 3)`)).err
    && !!(await as3("alex", `update public.fr_days set seances = 9`)).err);
  check("lot 3 : les jours d'un autre ne se lisent jamais (même ami)", (r => !!r.err || r.rows.length === 0)(await as3("lucas", "select * from public.fr_days")));
  check("lot 3 : plus de 15 jours d'un coup refusé", !!(await days("alex", Array.from({ length: 16 }, () => ({ day: mon, seances: 1 })))).err);
  await days("lucas", [{ day: mon, seances: 3, noted: false }]); await days("karim", [{ day: mon, seances: 4 }]); await days("zoe", [{ day: mon, seances: 6 }]);
  const board = (await r3("alex", "fr_board", `'${mon}'`)).rows;
  check("lot 3 : classement = moi et mes amis seulement, totaux de la semaine", board.length === 3 && board.find(x => x.me).seances === 2 && board.find(x => x.me).jours === 1
    && board.some(x => x.pseudo === "lucasx" && x.seances === 3) && !board.some(x => x.pseudo === "karimx" || x.pseudo === "zoex"), board);
  check("lot 3 : classement d'une semaine trop ancienne ou d'un mardi refusé", !!(await r3("alex", "fr_board", "current_date - 30")).err
    && !!(await r3("alex", "fr_board", `'${mon}'::date + 1`)).err);
  check("lot 3 : comparer avec un ami", (await r3("alex", "fr_compare", `'${U.lucas}', '${mon}'`)).rows.length === 2);
  check("O1 : comparer seulement depuis le 1er du mois ou un lundi (jamais jour par jour)", !(await r3("alex", "fr_compare", `'${U.lucas}', date_trunc('month', current_date)::date`)).err
    && !!(await r3("alex", "fr_compare", `'${U.lucas}', (select d::date from generate_series(current_date - 6, current_date, interval '1 day') d where extract(isodow from d) <> 1 and extract(day from d) <> 1 limit 1)`)).err);
  { // 02/01/2027 : le 1er du mois (ou le lundi) de l'appareil peut être « demain » pour le serveur (UTC) : accepté jusqu'à demain, pas après
    const q = k => `(select d::date from generate_series(current_date + ${k}, current_date + 40, interval '1 day') d where extract(isodow from d) = 1 or extract(day from d) = 1 limit 1)`;
    const dem = (await L.query("select (extract(isodow from current_date + 1) = 1 or extract(day from current_date + 1) = 1) ok")).rows[0].ok;
    const c1 = await r3("alex", "fr_compare", `'${U.lucas}', current_date + 1`), c2 = await r3("alex", "fr_compare", `'${U.lucas}', ${q(2)}`);
    check("comparer : demain accepté s'il est un 1er ou un lundi (jour de l'appareil en avance sur le serveur), plus tard refusé",
      (dem ? !c1.err : !!c1.err) && !!c2.err && /période refusée/.test(c2.err), { dem, c1: c1.err, c2: c2.err });
    check("comparer : la règle « jusqu'à demain » est bien dans la fonction", (await L.query("select pg_get_functiondef('fr_priv.fr_compare(uuid, date)'::regprocedure) d")).rows[0].d.includes("p_from > current_date + 1"));
    const mig = readFileSync(here + "migrations/2027-01-02-amis-compare-jour.sql", "utf8");
    check("comparer : la migration du 02/01 passe deux fois de suite et la porte publique reste gardée", await L.exec(mig).then(() => L.exec(mig)).then(() => true, () => false)
      && (await L.query("select pg_get_functiondef('public.fr_compare(uuid, date)'::regprocedure) d")).rows[0].d.includes("fr_priv.acces_gate()")
      && !(await r3("alex", "fr_compare", `'${U.lucas}', date_trunc('month', current_date)::date`)).err);
  }
  check("lot 3 : comparer avec quelqu'un qui n'est pas ami refusé", !!(await r3("alex", "fr_compare", `'${U.karim}', '${mon}'`)).err && !!(await r3("alex", "fr_compare", `'${U.lucas}', current_date - 40`)).err);

  // défis
  check("lot 3 : défi à un non-ami refusé", !!(await r3("alex", "fr_defi_new", `'${U.karim}', 'seances', 12`)).err);
  check("lot 3 : défi mal formé refusé", !!(await r3("alex", "fr_defi_new", `'${U.lucas}', 'poids', 12`)).err && !!(await r3("alex", "fr_defi_new", `'${U.lucas}', 'seances', 99`)).err
    && !!(await r3("alex", "fr_defi_new", `'${U.lucas}', 'jours', 30, 7`)).err);
  const D1 = (await r3("alex", "fr_defi_new", `'${U.lucas}', 'seances', 12`)).rows[0].fr_defi_new;
  check("lot 3 : défi lancé, Lucas prévenu", !!D1 && (await r3("lucas", "fr_inbox", "50")).rows.some(n => n.kind === "defi"));
  check("lot 3 : défi en attente vu des deux", (await r3("alex", "fr_defis")).rows[0].status === "pending" && (await r3("lucas", "fr_defis")).rows[0].status === "pending");
  check("lot 3 : ni lu ni modifié par un autre compte", (await r3("ines", "fr_defis")).rows.length === 0 && (r => !!r.err || r.rows.length === 0)(await as3("ines", "select * from public.fr_defis"))
    && !!(await r3("ines", "fr_defi_answer", `'${D1}', true`)).err && !!(await as3("lucas", `update public.fr_defis set target = 2`)).err);
  check("lot 3 : celui qui lance ne peut pas accepter à la place de l'autre", !!(await r3("alex", "fr_defi_answer", `'${D1}', true`)).err);
  check("lot 3 : accepter", !(await r3("lucas", "fr_defi_answer", `'${D1}', true`)).err && (await r3("alex", "fr_inbox", "50")).rows.some(n => n.kind === "defi_ok"));
  const d1 = (await r3("alex", "fr_defis")).rows[0];
  check("lot 3 : avancée de chacun (séances depuis le début du défi)", d1.status === "active" && d1.my_n === (mon === (await L.query("select current_date::text d")).rows[0].d ? 2 : 0) && d1.target === 12, d1);
  const D2 = (await r3("lucas", "fr_defi_new", `'${U.alex}', 'jours', 5`)).rows[0].fr_defi_new;
  await r3("alex", "fr_defi_answer", `'${D2}', false`);
  check("lot 3 : refus jamais annoncé (toujours « en attente » chez celui qui l'a lancé)", (await r3("lucas", "fr_defis")).rows.find(x => x.id === D2).status === "pending"
    && !(await r3("alex", "fr_defis")).rows.some(x => x.id === D2) && !(await r3("lucas", "fr_inbox", "50")).rows.some(n => n.kind === "defi_ok" && n.actor === U.alex && false));
  check("lot 3 : arrêter un défi", !(await r3("alex", "fr_defi_stop", `'${D1}'`)).err && !(await r3("lucas", "fr_defis")).rows.some(x => x.id === D1));
  // lot D (31/12) : le défi commence le jour de celui qui accepte (heure locale), borné à la veille, aujourd'hui ou demain
  const today3 = (await L.query("select current_date::text d, (current_date + 1)::text t")).rows[0];
  const D3 = (await r3("lucas", "fr_defi_new", `'${U.alex}', 'seances', 5`)).rows[0].fr_defi_new;
  check("lot D : accepter avec son jour (demain en UTC, entre minuit et 1 h en France) → le défi commence ce jour-là", !(await r3("alex", "fr_defi_answer", `'${D3}', true, '${today3.t}'`)).err
    && (await L.query(`select starts::text s from public.fr_defis where id = '${D3}'`)).rows[0].s === today3.t);
  const D4 = (await r3("lucas", "fr_defi_new", `'${U.alex}', 'seances', 5`)).rows[0].fr_defi_new;
  await r3("alex", "fr_defi_answer", `'${D4}', true, '2000-01-01'`);
  check("lot D : un jour trop loin est ignoré (le défi commence aujourd'hui)", (await L.query(`select starts::text s from public.fr_defis where id = '${D4}'`)).rows[0].s === today3.d);
  await r3("alex", "fr_defi_stop", `'${D3}'`); await r3("alex", "fr_defi_stop", `'${D4}'`);
  // lot D : « qui peut voir » à trois valeurs ; « tout le monde » refusé par le serveur
  const W9 = "cccccccc-0000-4000-8000-000000000009";
  check("lot D : publier avec « tout le monde » ou « moi » est refusé (rien n'est changé sans le dire)", /visibilité refusée/.test((await r3("alex", "fr_publish", `'{"id":"${W9}","section":"sport","kind":"record","title":"S","vis":"all","payload":{}}'::jsonb`)).err || "")
    && /visibilité refusée/.test((await r3("alex", "fr_publish", `'{"id":"${W9}","section":"sport","kind":"record","title":"S","vis":"me","payload":{}}'::jsonb`)).err || ""));
  await r3("alex", "fr_publish", `'{"id":"${W9}","section":"sport","kind":"record","title":"S","vis":"friends","payload":{}}'::jsonb`);
  check("lot D : une publication arrive « mes amis »", ((await L.query(`select vis from public.fr_shares where id = '${W9}'`)).rows[0] || {}).vis === "friends");
  // trois photos au plus, rangées <moi>/<publication>.jpg, -2.jpg, -3.jpg
  const ph = n => `${U.alex}/${W9}${n}.jpg`, pub = (arr, id = W9) => r3("alex", "fr_publish", `'${JSON.stringify({ id, section: "sport", kind: "record", title: "S", payload: {}, photos: arr })}'::jsonb`);
  check("lot D : trois photos acceptées, la première sert aussi de « photo »", !(await pub([ph(""), ph("-2"), ph("-3")])).err
    && JSON.stringify((await L.query(`select photo, photos from public.fr_shares where id = '${W9}'`)).rows[0]) === JSON.stringify({ photo: ph(""), photos: [ph(""), ph("-2"), ph("-3")] }));
  check("lot D : une 4e photo, un doublon, un autre nom ou le dossier d'un autre sont refusés", !!(await pub([ph(""), ph("-2"), ph("-3"), ph("-4")])).err && !!(await pub([ph(""), ph("")])).err
    && !!(await pub([ph(""), `${U.alex}/autre.jpg`])).err && !!(await pub([`${U.lucas}/${W9}.jpg`])).err && !!(await pub([ph("-2")])).err);
  const fd = (await r3("lucas", "fr_feed", "null, 50, null")).rows.find(x => x.id === W9);
  check("lot D : le fil donne les trois photos à un ami", fd && fd.photos && fd.photos.length === 3, fd && fd.photos);
  check("lot D : une seule photo (ancienne app) : toujours acceptée", !(await r3("alex", "fr_publish", `'${JSON.stringify({ id: W9, section: "sport", kind: "record", title: "S", payload: {}, photo: ph("") })}'::jsonb`)).err);
  let visErr = ""; try { await L.exec(`update public.fr_shares set vis = 'all' where id = '${W9}'`); } catch (e) { visErr = String(e.message || e); }
  check("lot D : « tout le monde » refusé par la base, même par une écriture directe", /fr_shares_vis_ok/.test(visErr), visErr);
  check("lot D : ni un compte ni un visiteur ne peut changer la visibilité", !!(await as3("alex", `update public.fr_shares set vis = 'all' where id = '${W9}'`)).err || (await L.query(`select vis from public.fr_shares where id = '${W9}'`)).rows[0].vis === "friends");
  await r3("ines", "fr_block", `'${U.alex}'`);
  check("lot 3 : après un blocage, plus de classement ni de défi entre eux", !(await r3("alex", "fr_board", `'${mon}'`)).rows.some(x => x.pseudo === "inesx")
    && !!(await r3("alex", "fr_defi_new", `'${U.ines}', 'seances', 5`)).err);
  await L.exec(`insert into fr_priv.compteurs values ('${U.alex}', 'defi', current_date, 20) on conflict (user_id, k) do update set n = 20, jour = current_date`);
  check("lot 3 : 21e défi du jour refusé", /limite du jour/.test((await r3("alex", "fr_defi_new", `'${U.lucas}', 'seances', 5`)).err || ""));
  const fns = (await L.query("select p.proname n from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('fr_code_new','fr_day_set','fr_board','fr_compare','fr_defi_new','fr_defi_answer','fr_defi_stop','fr_defis') and (p.prosecdef or has_function_privilege('anon', p.oid, 'execute'))")).rows;
  check("lot 3 : nouvelles portes « invoker », fermées aux visiteurs", fns.length === 0, fns);
}

// ===================== lot E du rangement : les groupes =====================
{
  const L = await fresh(); await L.exec(schema);
  await L.exec(Object.values(U).map(id => `insert into auth.users values ('${id}');`).join("") + AGES);
  const as5 = async (who, sql) => { await L.exec(`select set_config('request.jwt.claim.sub', '${who === "anon" ? "" : U[who]}', false); set role ${who === "anon" ? "anon" : "authenticated"};`);
    try { const r = await L.query(sql); return { rows: r.rows }; } catch (x) { return { err: x.message }; } finally { await L.exec("reset role;"); } };
  const r5 = (who, fn, args = "") => as5(who, `select * from public.${fn}(${args})`);
  const v5 = async (who, fn, args = "") => { const r = await r5(who, fn, args); return r.err ? { err: r.err } : Object.values(r.rows[0] || {})[0]; };
  for (const n of ["alex", "lucas", "ines", "karim", "zoe"]) await as5(n, `select public.fr_save_profile('${n}x', '${n}', null)`);
  const friends = async (a, b) => { await r5(a, "fr_request", `'${U[b]}'`); await r5(b, "fr_answer", `'${U[a]}', true`); };
  await friends("alex", "lucas"); await friends("alex", "ines");
  check("lot E : visiteur refusé partout", !!(await r5("anon", "fr_group_new", "'G', 0, '{}'")).err && !!(await r5("anon", "fr_groups_mine")).err && !!(await r5("anon", "fr_group_peek", "'ABCDEF'")).err);
  check("lot E : sans profil Amis, pas de groupe", !!(await r5("emma", "fr_group_new", "'G', 0, '{}'")).err);
  check("lot E : nom vide ou trop long refusé", !!(await r5("alex", "fr_group_new", "'  ', 0, '{}'")).err && !!(await r5("alex", "fr_group_new", `'${"x".repeat(41)}', 0, '{}'`)).err && !!(await r5("alex", "fr_group_new", "'G', 9, '{}'")).err);
  const G = await v5("alex", "fr_group_new", `'Salle du midi', 2, array['${U.lucas}', '${U.karim}']::uuid[]`);
  check("lot E : groupe créé, Alex responsable", typeof G === "string" && (await v5("alex", "fr_groups_mine"))[0].role === "admin");
  check("lot E : l'ami coché est invité et prévenu ; un non-ami n'est pas ajouté", (await v5("lucas", "fr_groups_mine"))[0]?.role === "invited"
    && (await r5("lucas", "fr_inbox", "50")).rows.some(n => n.kind === "g_inv") && (await v5("karim", "fr_groups_mine")).length === 0);
  check("lot E : un invité ne voit pas encore le groupe", !!(await r5("lucas", "fr_group_get", `'${G}'`)).err);
  check("lot E : un autre compte ne voit rien, ni en lecture directe", !!(await r5("ines", "fr_group_get", `'${G}'`)).err
    && (r => !!r.err || r.rows.length === 0)(await as5("ines", "select * from public.fr_groups")) && (r => !!r.err || r.rows.length === 0)(await as5("alex", "select * from public.fr_gmembers")));
  check("lot E : accepter l'invitation", !(await r5("lucas", "fr_group_answer", `'${G}', true`)).err && (await v5("lucas", "fr_group_get", `'${G}'`)).members.length === 2);
  // code de 7 jours
  const c1 = await v5("lucas", "fr_group_code", `'${G}'`);
  check("lot E : seul un responsable a le code", !!c1.err);
  const c = await v5("alex", "fr_group_code", `'${G}'`);
  check("lot E : code de 6 lettres, 7 jours, le même tant qu'il marche", /^[A-HJ-NP-Z]{6}$/.test(c.code) && (await v5("alex", "fr_group_code", `'${G}'`)).code === c.code);
  const pk = await v5("zoe", "fr_group_peek", `'${c.code.toLowerCase()}'`);
  check("lot E : avant d'entrer : nom, qui invite, combien (sans membres ni séances)", pk && pk.name === "Salle du midi" && pk.n === 2 && pk.by === "alex" && !("members" in pk), pk);
  check("lot E : entrer avec le code", (await v5("zoe", "fr_group_join", `'${c.code}'`)) === G && (await v5("zoe", "fr_group_get", `'${G}'`)).members.length === 3);
  const c2 = await v5("alex", "fr_group_code", `'${G}', true`);
  check("lot E : nouveau code, l'ancien ne marche plus", c2.code !== c.code && (await v5("ines", "fr_group_peek", `'${c.code}'`)) === null && (await r5("ines", "fr_group_join", `'${c.code}'`)).rows?.[0]?.fr_group_join === null);
  await L.exec(`update public.fr_groups set code_until = now() - interval '1 minute' where id = '${G}'`);
  check("lot E : code périmé après 7 jours", (await v5("ines", "fr_group_peek", `'${c2.code}'`)) === null && (await r5("ines", "fr_group_join", `'${c2.code}'`)).rows?.[0]?.fr_group_join === null);
  // rendez-vous
  const today = (await L.query("select current_date::text d")).rows[0].d;
  check("lot E : un rendez-vous avec une position ou un lieu trop long est refusé", !!(await r5("zoe", "fr_group_meet", `'${G}', current_date + 1, '18:30', 'Jambes', '${"x".repeat(61)}', false`)).err
    && !!(await r5("ines", "fr_group_meet", `'${G}', current_date + 1, '18:30', null, null, false`)).err);
  const M = await v5("zoe", "fr_group_meet", `'${G}', current_date + 1, '18:30', 'Jambes', 'Salle du campus', true`);
  check("lot E : se retrouver : celui qui propose vient, les autres sont prévenus", typeof M === "string" && (await v5("alex", "fr_group_get", `'${G}'`)).meet.answers.some(a => a.user_id === U.zoe && a.answer === "yes")
    && (await r5("alex", "fr_inbox", "50")).rows.some(n => n.kind === "g_meet"));
  check("lot E : Je viens / Peut-être / Non", !(await r5("alex", "fr_group_rsvp", `'${M}', 'maybe'`)).err && !!(await r5("alex", "fr_group_rsvp", `'${M}', 'peut-etre'`)).err
    && !!(await r5("ines", "fr_group_rsvp", `'${M}', 'yes'`)).err && (await v5("lucas", "fr_group_get", `'${G}'`)).meet.at === "18:30");
  // chaque semaine : la semaine passée, le rendez-vous revient 7 jours plus tard et les réponses repartent de zéro
  await L.exec(`update public.fr_gmeets set day = current_date - 6 where id = '${M}'; update public.fr_grsvp set day = current_date - 6 where meet_id = '${M}'`);
  const wk = (await v5("alex", "fr_group_get", `'${G}'`)).meet;
  check("lot E : rendez-vous de chaque semaine : prochaine date, réponses remises à zéro", wk.day === (await L.query("select (current_date + 1)::text d")).rows[0].d && wk.answers.length === 0, wk);
  check("lot E : répondre pour la nouvelle semaine", !(await r5("alex", "fr_group_rsvp", `'${M}', 'yes'`)).err && (await v5("alex", "fr_group_get", `'${G}'`)).meet.answers.length === 1);
  // phrases
  check("lot E : phrases toutes prêtes seulement (1 à 6)", !(await r5("lucas", "fr_group_say", `'${G}', 1`)).err && !!(await r5("lucas", "fr_group_say", `'${G}', 7`)).err
    && (await v5("alex", "fr_group_get", `'${G}'`)).says[0].k === 1 && !!(await r5("ines", "fr_group_say", `'${G}', 4`)).err);
  // couper sans que le groupe le sache
  const before = (await r5("alex", "fr_inbox", "50")).rows.filter(n => n.kind === "g_say").length;
  await r5("alex", "fr_group_mute", `'${G}', 'infinity'`);
  await r5("lucas", "fr_group_say", `'${G}', 4`);
  check("lot E : groupe coupé : plus de notification, et rien ne se voit chez les autres", (await r5("alex", "fr_inbox", "50")).rows.filter(n => n.kind === "g_say").length === before
    && !JSON.stringify(await v5("lucas", "fr_group_get", `'${G}'`)).includes("infinity"));
  await r5("alex", "fr_group_mute", `'${G}', null`);
  // défi du groupe
  await r5("lucas", "fr_day_set", `'[{"day":"${today}","seances":2,"min":90,"noted":true}]'::jsonb`);
  await r5("zoe", "fr_day_set", `'[{"day":"${today}","seances":1,"min":45,"noted":false}]'::jsonb`);
  check("lot E : défi refusé si les réglages sont faux", !!(await r5("alex", "fr_group_defi_new", `'${G}', 'ensemble', 12, 3, current_date`)).err && !!(await r5("alex", "fr_group_defi_new", `'${G}', 'autre', 12, 7, current_date`)).err);
  const D = await v5("alex", "fr_group_defi_new", `'${G}', 'ensemble', 12, 14, current_date`);
  check("lot E : un seul défi en cours", typeof D === "string" && !!(await r5("zoe", "fr_group_defi_new", `'${G}', 'plus', 10, 7, current_date`)).err);
  await r5("lucas", "fr_group_defi_in", `'${D}', true`);
  const g1 = await v5("alex", "fr_group_get", `'${G}'`);
  const p = id => g1.defi.people.find(x => x.user_id === id);
  check("lot E : chacun dit s'il est partant ; celui qui ne répond pas n'est pas compté ; une séance par jour au plus", p(U.lucas).n === 1 && !p(U.zoe) && p(U.alex).ok === true, g1.defi);
  check("lot E : seul un responsable arrête le défi pour tous", !!(await r5("lucas", "fr_group_defi_stop", `'${D}'`)).err && !(await r5("alex", "fr_group_defi_stop", `'${D}'`)).err
    && (await v5("zoe", "fr_group_get", `'${G}'`)).defi === null);
  const D2 = await v5("zoe", "fr_group_defi_new", `'${G}', 'repas5', 5, 7, current_date`);
  await r5("lucas", "fr_group_defi_in", `'${D2}', true`);
  check("lot E : défi des repas : compte les jours notés, jamais ce qu'on mange", (await v5("alex", "fr_group_get", `'${G}'`)).defi.people.find(x => x.user_id === U.lucas).n === 1
    && !/kcal|calor|poids|weight/i.test(JSON.stringify(await v5("alex", "fr_group_get", `'${G}'`))));
  check("lot E : sortir du défi ne fait pas quitter le groupe", !(await r5("lucas", "fr_group_defi_in", `'${D2}', false`)).err && (await v5("lucas", "fr_group_get", `'${G}'`)).members.length === 3);
  // responsables
  check("lot E : un membre ne peut ni retirer, ni nommer, ni renommer, ni supprimer", !!(await r5("lucas", "fr_group_kick", `'${G}', '${U.zoe}'`)).err && !!(await r5("lucas", "fr_group_admin", `'${G}', '${U.lucas}'`)).err
    && !!(await r5("lucas", "fr_group_edit", `'${G}', 'X', 1`)).err && !!(await r5("lucas", "fr_group_delete", `'${G}'`)).err);
  check("lot E : nom et couleur (responsable)", !(await r5("alex", "fr_group_edit", `'${G}', 'Les lève-tôt', 5`)).err && (await v5("zoe", "fr_group_get", `'${G}'`)).group.color === 5);
  check("lot E : le dernier responsable doit choisir qui prend la suite", /choisis/.test((await r5("alex", "fr_group_leave", `'${G}'`)).err || "")
    && !(await r5("alex", "fr_group_leave", `'${G}', '${U.lucas}'`)).err && (await v5("lucas", "fr_group_get", `'${G}'`)).role === "admin" && (await v5("alex", "fr_groups_mine")).length === 0);
  check("lot E : quitter garde ses séances (rien d'effacé dans ses jours)", (await L.query(`select count(*)::int n from public.fr_days where user_id = '${U.lucas}'`)).rows[0].n === 1);
  check("lot E : retirer quelqu'un", !(await r5("lucas", "fr_group_kick", `'${G}', '${U.zoe}'`)).err && !!(await r5("zoe", "fr_group_get", `'${G}'`)).err
    && (await L.query(`select count(*)::int n from public.fr_days where user_id = '${U.zoe}'`)).rows[0].n === 1);
  // blocage : un groupe dont le responsable m'a bloqué ne s'ouvre pas avec le code
  const c3 = await v5("lucas", "fr_group_code", `'${G}', true`);
  await r5("lucas", "fr_block", `'${U.karim}'`);
  check("lot E : bloqué par le responsable : code inconnu", (await v5("karim", "fr_group_peek", `'${c3.code}'`)) === null && (await r5("karim", "fr_group_join", `'${c3.code}'`)).rows?.[0]?.fr_group_join === null);
  // supprimer
  check("lot E : supprimer pour tout le monde (responsable) ; les séances restent", !(await r5("lucas", "fr_group_delete", `'${G}'`)).err
    && (await L.query(`select count(*)::int n from public.fr_groups`)).rows[0].n === 0 && (await L.query(`select count(*)::int n from public.fr_gmeets`)).rows[0].n === 0
    && (await L.query(`select count(*)::int n from public.fr_days`)).rows[0].n === 2);
  const G2 = await v5("ines", "fr_group_new", "'Solo', 0, '{}'");
  check("lot E : le dernier membre qui part emporte le groupe", !(await r5("ines", "fr_group_leave", `'${G2}'`)).err && (await L.query(`select count(*)::int n from public.fr_groups`)).rows[0].n === 0);
  await L.exec(`insert into fr_priv.compteurs values ('${U.ines}', 'groupe', current_date, 10) on conflict (user_id, k) do update set n = 10, jour = current_date`);
  check("lot E : 11e groupe du jour refusé", /limite du jour/.test((await r5("ines", "fr_group_new", "'G', 0, '{}'")).err || ""));
  const bad = (await L.query(`select p.proname n from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'fr_group%' and (p.prosecdef or has_function_privilege('anon', p.oid, 'execute'))`)).rows;
  const tb = (await L.query(`select c.relname n from pg_class c where c.relnamespace = 'public'::regnamespace and c.relname in ('fr_groups','fr_gmembers','fr_gmeets','fr_grsvp','fr_gsays','fr_gdefis','fr_gdefi_in') and (not c.relrowsecurity or has_table_privilege('authenticated', c.oid, 'select') or has_table_privilege('anon', c.oid, 'select'))`)).rows;
  const pr = (await L.query(`select p.proname n from pg_proc p where p.pronamespace = 'fr_priv'::regnamespace and p.proname in ('gin','gadmin','gnotify') and has_function_privilege('authenticated', p.oid, 'execute')`)).rows;
  check("lot E : portes « invoker » fermées aux visiteurs, tables sans droit direct, petites fonctions fermées", bad.length === 0 && tb.length === 0 && pr.length === 0, { bad, tb, pr });
}

// ===================== lot D du rangement : « On a mangé pareil » =====================
{
  const L = await fresh(); await L.exec(schema);
  await L.exec(Object.values(U).map(id => `insert into auth.users values ('${id}');`).join("") + AGES);
  const as6 = async (who, sql) => { await L.exec(`select set_config('request.jwt.claim.sub', '${who === "anon" ? "" : U[who]}', false); set role ${who === "anon" ? "anon" : "authenticated"};`);
    try { const r = await L.query(sql); return { rows: r.rows }; } catch (x) { return { err: x.message }; } finally { await L.exec("reset role;"); } };
  const r6 = (who, fn, args = "") => as6(who, `select * from public.${fn}(${args})`);
  const v6 = async (who, fn, args = "") => { const r = await r6(who, fn, args); return r.err ? { err: r.err } : Object.values(r.rows[0] || {})[0]; };
  for (const n of ["alex", "lucas", "ines", "karim", "zoe"]) await as6(n, `select public.fr_save_profile('${n}x', '${n}', null)`);
  const friends = async (a, b) => { await r6(a, "fr_request", `'${U[b]}'`); await r6(b, "fr_answer", `'${U[a]}', true`); };
  await friends("alex", "lucas"); await friends("alex", "ines"); await friends("alex", "karim");
  const dish = `'{"name":"Curry de pois chiches","per100":{"kcal":148,"p":6.2,"c":19,"f":4.8},"extra":"x"}'::jsonb`;
  const to = a => `'${JSON.stringify(a.map(([u, g]) => ({ u: U[u], g })))}'::jsonb`;
  const id1 = "c1000000-0000-4000-8000-000000000001", id2 = "c1000000-0000-4000-8000-000000000002", id3 = "c1000000-0000-4000-8000-000000000003";
  check("repas : visiteur refusé", !!(await r6("anon", "fr_meal_send", `'${id1}', current_date, 3, ${dish}, ${to([["lucas", 300]])}`)).err && !!(await r6("anon", "fr_meal_inbox")).err);
  check("repas : seulement à des amis", !!(await r6("alex", "fr_meal_send", `'${id1}', current_date, 3, ${dish}, ${to([["zoe", 300]])}`)).err
    && (await L.query("select count(*)::int n from public.fr_meals")).rows[0].n === 0);
  check("repas : 6 amis, quantité folle, jour lointain, plat sans nom ou valeurs folles : refusés",
    !!(await r6("alex", "fr_meal_send", `'${id1}', current_date, 3, ${dish}, ${to([["lucas", 1], ["ines", 1], ["karim", 1], ["lucas", 2], ["ines", 2], ["karim", 2]])}`)).err
    && !!(await r6("alex", "fr_meal_send", `'${id1}', current_date, 3, ${dish}, ${to([["lucas", 5000]])}`)).err
    && !!(await r6("alex", "fr_meal_send", `'${id1}', current_date - 10, 3, ${dish}, ${to([["lucas", 300]])}`)).err
    && !!(await r6("alex", "fr_meal_send", `'${id1}', current_date, 3, '{"name":" ","per100":{"kcal":1,"p":1,"c":1,"f":1}}'::jsonb, ${to([["lucas", 300]])}`)).err
    && !!(await r6("alex", "fr_meal_send", `'${id1}', current_date, 3, '{"name":"X","per100":{"kcal":5000,"p":1,"c":1,"f":1}}'::jsonb, ${to([["lucas", 300]])}`)).err);
  check("repas : envoyé à Lucas (300 g) et Inès (420 g)", !(await r6("alex", "fr_meal_send", `'${id1}', current_date, 3, ${dish}, ${to([["lucas", 300], ["ines", 420]])}`)).err);
  const inb = await v6("lucas", "fr_meal_inbox");
  check("repas : Lucas le voit (plat, 300 g, dîner), sans rien d'autre que ce qui est prévu", inb.length === 1 && inb[0].g === 300 && inb[0].meal === 3 && inb[0].dish.name === "Curry de pois chiches"
    && !("extra" in inb[0].dish) && inb[0].from === U.alex, inb);
  check("repas : Lucas est prévenu une fois", (await L.query(`select count(*)::int n from public.fr_notifs where user_id = '${U.lucas}' and kind = 'meal'`)).rows[0].n === 1);
  check("repas : un renvoi du même envoi ne fait pas de doublon", !(await r6("alex", "fr_meal_send", `'${id1}', current_date, 3, ${dish}, ${to([["lucas", 300]])}`)).err
    && (await v6("lucas", "fr_meal_inbox")).length === 1);
  check("repas : Karim et un autre compte ne voient rien ; pas de lecture directe", (await v6("karim", "fr_meal_inbox")).length === 0 && (await v6("zoe", "fr_meal_inbox")).length === 0
    && !!(await as6("lucas", "select * from public.fr_meals")).err);
  check("repas : un autre ne peut pas répondre à la place de Lucas", !!(await r6("karim", "fr_meal_answer", `'${id1}', '${U.alex}', true`)).err);
  check("repas : Lucas dit oui → l'invitation disparaît", !(await r6("lucas", "fr_meal_answer", `'${id1}', '${U.alex}', true`)).err && (await v6("lucas", "fr_meal_inbox")).length === 0
    && !!(await r6("lucas", "fr_meal_answer", `'${id1}', '${U.alex}', false`)).err);
  check("repas : Inès dit non ; Alex n'en sait rien (aucune notification pour lui)", !(await r6("ines", "fr_meal_answer", `'${id1}', '${U.alex}', false`)).err
    && (await L.query(`select count(*)::int n from public.fr_notifs where user_id = '${U.alex}' and kind = 'meal'`)).rows[0].n === 0);
  check("repas : après un non, un nouvel envoi n'arrive pas chez Inès pendant 7 jours (sans erreur pour Alex)", !(await r6("alex", "fr_meal_send", `'${id2}', current_date, 1, ${dish}, ${to([["ines", 200], ["lucas", 200]])}`)).err
    && (await v6("ines", "fr_meal_inbox")).length === 0 && (await v6("lucas", "fr_meal_inbox")).length === 1);
  check("repas : une seule notification par personne et par 24 h", (await L.query(`select count(*)::int n from public.fr_notifs where user_id = '${U.lucas}' and kind = 'meal'`)).rows[0].n === 1);
  await L.exec(`update public.fr_meals set created_at = now() - interval '4 days' where id = '${id2}'`);
  check("repas : une invitation de plus de 3 jours disparaît", (await v6("lucas", "fr_meal_inbox")).length === 0);
  await r6("alex", "fr_meal_send", `'${id3}', current_date, 0, ${dish}, ${to([["karim", 100]])}`);
  await r6("karim", "fr_block", `'${U.alex}'`);
  check("repas : bloqué → l'invitation ne s'affiche plus, et plus d'envoi possible", (await v6("karim", "fr_meal_inbox")).length === 0
    && !!(await r6("alex", "fr_meal_send", `'${id3}', current_date, 0, ${dish}, ${to([["karim", 100]])}`)).err);
  await L.exec(`insert into fr_priv.compteurs values ('${U.alex}', 'repas', current_date, 20) on conflict (user_id, k) do update set n = 20, jour = current_date`);
  check("repas : 21e envoi du jour refusé", /limite du jour/.test((await r6("alex", "fr_meal_send", `'${id1}', current_date, 3, ${dish}, ${to([["ines", 300]])}`)).err || ""));
  const bad = (await L.query(`select p.proname n from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'fr_meal%' and (p.prosecdef or has_function_privilege('anon', p.oid, 'execute'))`)).rows;
  const tb = (await L.query(`select 1 from information_schema.role_table_grants where table_name = 'fr_meals' and grantee in ('anon', 'authenticated', 'PUBLIC')`)).rows;
  check("repas : portes « invoker » fermées aux visiteurs, table sans droit direct", bad.length === 0 && tb.length === 0, { bad, tb });
}
// ===================== lot D du rangement : identifiants proposés =====================
{
  const L = await fresh(); await L.exec(schema);
  await L.exec(Object.values(U).map(id => `insert into auth.users values ('${id}');`).join("") + AGES);
  const as7 = async (who, sql) => { await L.exec(`select set_config('request.jwt.claim.sub', '${who === "anon" ? "" : U[who]}', false); set role ${who === "anon" ? "anon" : "authenticated"};`);
    try { const r = await L.query(sql); return { rows: r.rows }; } catch (x) { return { err: x.message }; } finally { await L.exec("reset role;"); } };
  const ideas = async (who, p) => { const r = await as7(who, `select public.fr_pseudo_ideas('${p}') v`); return r.err ? { err: r.err } : r.rows[0].v.map(x => x.p); };
  await as7("karim", "select public.fr_save_profile('karim', 'Karim', null)"); await as7("lucas", "select public.fr_save_profile('karim.lift', 'Karim', null)");
  const I = await ideas("alex", "karim");
  check("identifiants : « karim » pris → 3 propositions libres, du même début, valables", I.length === 3 && I.every(x => x.startsWith("karim") && /^[a-z0-9][a-z0-9._]{1,18}[a-z0-9]$/.test(x)) && !I.includes("karim.lift") && !I.includes("karim"), I);
  const I2 = await ideas("alex", " Ka rim!!..");
  check("identifiants : texte mal tapé nettoyé (espaces, majuscules, signes)", I2.length === 3 && I2.every(x => x.startsWith("karim")), I2);
  const I3 = await ideas("alex", "un-nom-beaucoup-trop-long-pour-un-pseudo");
  check("identifiants : nom trop long raccourci, propositions de 20 caractères au plus", I3.length === 3 && I3.every(x => x.length <= 20), I3);
  check("identifiants : rien à proposer pour un texte vide", (await ideas("alex", "..")).length === 0);
  check("identifiants : visiteur refusé", !!(await ideas("anon", "karim")).err);
  await L.exec(`insert into fr_priv.compteurs values ('${U.alex}', 'pseudo', current_date, 300) on conflict (user_id, k) do update set n = 300, jour = current_date`);
  check("identifiants : même limite du jour que « est-il libre ? »", /limite du jour/.test((await ideas("alex", "karim")).err || ""));
}

// ===================== sécurité avant l'ouverture (31/12) =====================
{
  const L = await fresh(); await L.exec(schema);
  await L.exec(Object.values(U).map(id => `insert into auth.users values ('${id}');`).join("") + AGES);
  const as8 = async (who, sql) => { await L.exec(`select set_config('request.jwt.claim.sub', '${who === "anon" ? "" : U[who]}', false); set role ${who === "anon" ? "anon" : "authenticated"};`);
    try { const r = await L.query(sql); return { rows: r.rows }; } catch (x) { return { err: x.message }; } finally { await L.exec("reset role;"); } };
  const r8 = (who, fn, args = "") => as8(who, `select * from public.${fn}(${args})`);
  const v8 = async (who, fn, args = "") => { const r = await r8(who, fn, args); return r.err ? { err: r.err } : Object.values(r.rows[0] || {})[0]; };
  const n8 = async (t, w) => (await L.query(`select count(*)::int n from public.${t} where ${w}`)).rows[0].n;
  for (const n of ["alex", "lucas", "ines", "karim", "zoe"]) await as8(n, `select public.fr_save_profile('${n}x', '${n}', null)`);
  const friends = async (a, b) => { await r8(a, "fr_request", `'${U[b]}'`); await r8(b, "fr_answer", `'${U[a]}', true`); };
  await friends("alex", "lucas"); await friends("alex", "ines");
  const prefs = (who, j) => as8(who, `select public.fr_set_prefs('${j}'::jsonb)`);
  // O3 : le choix « Participer au classement et aux défis »
  await prefs("alex", '{"board": true}'); await prefs("lucas", '{"board": true}');
  const day1 = who => as8(who, `select public.fr_day_set(jsonb_build_array(jsonb_build_object('day', current_date, 'seances', 2, 'min', 90, 'noted', true)))`);
  await day1("alex"); await day1("lucas");
  const mon8 = (await L.query("select (current_date - (extract(isodow from current_date)::int - 1))::text m")).rows[0].m;
  const bd = (await r8("alex", "fr_board", `'${mon8}'`)).rows.map(r => r.name).sort();
  check("O3 : classement : seulement ceux qui participent (Inès n'a rien choisi : absente)", JSON.stringify(bd) === '["alex","lucas"]', bd);
  check("O3 : comparer avec quelqu'un qui ne participe pas : rien de lui", (await r8("alex", "fr_compare", `'${U.ines}', date_trunc('month', current_date)::date`)).rows?.every(r => r.user_id !== U.ines));
  await prefs("lucas", '{"board": false}');
  check("O3 : éteindre le choix efface tout de suite ses jours", await n8("fr_days", `user_id = '${U.lucas}'`) === 0 && !(await r8("alex", "fr_board", `'${mon8}'`)).rows.some(r => r.name === "lucas"));
  await prefs("lucas", '{"board": true}');
  // O2 : Désactiver retire tout
  await as8("alex", `select public.fr_day_set(jsonb_build_array(jsonb_build_object('day', current_date, 'seances', 1, 'min', 40, 'noted', true)))`);
  await r8("alex", "fr_defi_new", `'${U.lucas}', 'seances', 3, 7`);
  const G1 = await v8("alex", "fr_group_new", `'Midi', 0, array['${U.lucas}']::uuid[]`); await r8("lucas", "fr_group_answer", `'${G1}', true`);
  const G2 = await v8("alex", "fr_group_new", "'Seul', 0, '{}'");
  await r8("alex", "fr_meal_send", `'e1000000-0000-4000-8000-000000000001', current_date, 3, '{"name":"X","per100":{"kcal":1,"p":1,"c":1,"f":1}}'::jsonb, '[{"u":"${U.ines}","g":100}]'::jsonb`);
  const avant = [await n8("fr_days", `user_id = '${U.alex}'`), await n8("fr_defis", `a = '${U.alex}'`), await n8("fr_gmembers", `user_id = '${U.alex}'`), await n8("fr_meals", `from_u = '${U.alex}'`)];
  check("O2 : avant : des jours, un défi, deux groupes, un repas", JSON.stringify(avant) === "[1,1,2,1]", avant);
  check("O2 : Désactiver Amis", !(await r8("alex", "fr_leave")).err);
  const apres = [await n8("fr_days", `user_id = '${U.alex}'`), await n8("fr_defis", `'${U.alex}' in (a, b)`), await n8("fr_gmembers", `user_id = '${U.alex}'`), await n8("fr_meals", `'${U.alex}' in (from_u, to_u)`)];
  check("O2 : après : plus de jours, de défis, de groupes, de repas", JSON.stringify(apres) === "[0,0,0,0]", apres);
  check("O2 : le groupe où il reste Lucas lui revient ; le groupe vide disparaît", (await v8("lucas", "fr_groups_mine")).some(g => g.id === G1 && g.role === "admin") && await n8("fr_groups", `id = '${G2}'`) === 0);
  // O5 : signaler garde une copie, même si le contenu disparaît ensuite
  const S5 = "f5000000-0000-4000-8000-000000000001", C5 = "c5000000-0000-4000-8000-000000000001";
  await friends("ines", "karim");
  await as8("ines", `select public.fr_publish('{"id":"${S5}","section":"sport","kind":"workout","ref":"w5","title":"Séance","summary":"s","payload":{"ex":[]},"vis":"friends"}'::jsonb)`);
  await as8("karim", `select public.fr_comment('${C5}', '${S5}', null, 'texte méchant')`);
  check("O5 : Zoé (rien à voir) ne peut pas signaler le commentaire", !!(await r8("zoe", "fr_report", `null, null, '${C5}', 'x'`)).err);
  check("O5 : Lucas ne voit pas la publication d'Inès : il ne peut pas la signaler", !!(await r8("lucas", "fr_report", `null, '${S5}', null, 'x'`)).err);
  check("O5 : Inès signale le commentaire de Karim", !(await r8("ines", "fr_report", `null, null, '${C5}', 'commentaire'`)).err);
  await r8("karim", "fr_report", `null, '${S5}', null, 'publication'`);
  check("O5 : signaler une publication garde son contenu", (await L.query(`select evidence from public.fr_reports where reporter = '${U.karim}' and share_id = '${S5}'`)).rows[0]?.evidence?.share?.title === "Séance");
  await r8("ines", "fr_block", `'${U.karim}'`);
  const rp = (await L.query(`select target_user, evidence, comment_id from public.fr_reports where reporter = '${U.ines}'`)).rows[0] || {};
  check("O5 : bloquer efface le commentaire, la copie reste (texte, auteur)", await n8("fr_comments", `id = '${C5}'`) === 0 && rp.target_user === U.karim && rp.evidence?.comment?.body === "texte méchant", rp);
  check("O5 : la copie n'est lisible par personne depuis l'app", !!(await as8("ines", "select evidence from public.fr_reports")).err);
  check("O5 : on ne se signale pas soi-même", !!(await r8("ines", "fr_report", `'${U.ines}', null, null, 'x'`)).err);
  // O7 : une notification par personne et par sujet en 24 h ; plus de notification de demande après un refus
  const nreq = () => n8("fr_notifs", `user_id = '${U.lucas}' and actor = '${U.zoe}' and kind = 'request'`);
  await r8("zoe", "fr_request", `'${U.lucas}'`); await r8("zoe", "fr_unfriend", `'${U.lucas}'`); await r8("zoe", "fr_request", `'${U.lucas}'`);
  check("O7 : demander, annuler, redemander : une seule notification", await nreq() === 1, await nreq());
  await L.exec(`delete from public.fr_notifs where user_id = '${U.lucas}' and actor = '${U.zoe}'`);
  await r8("lucas", "fr_answer", `'${U.zoe}', false`);
  await L.exec(`update fr_priv.notif_vu set at = now() - interval '2 days' where actor = '${U.zoe}'`);
  check("O7 : après un refus, redemander passe (en attente) mais sans notification", !(await r8("zoe", "fr_request", `'${U.lucas}'`)).err && await nreq() === 0
    && await n8("fr_links", `requester = '${U.zoe}' and target = '${U.lucas}' and status = 'pending'`) === 1);
  await friends("lucas", "ines");
  const nrea = () => n8("fr_notifs", `user_id = '${U.ines}' and actor = '${U.lucas}' and kind = 'reaction'`);
  for (let k = 0; k < 5; k++) { await r8("lucas", "fr_react", `'${S5}', '🔥'`); await r8("lucas", "fr_react", `'${S5}', null`); }
  check("O7 : réagir et retirer 5 fois : une seule notification", await nrea() === 1, await nrea());
  await L.exec(`update fr_priv.notif_vu set at = now() - interval '25 hours' where actor = '${U.lucas}' and kind = 'reaction'`);
  await r8("lucas", "fr_react", `'${S5}', '💪'`);
  check("O7 : le lendemain, une nouvelle réaction prévient de nouveau", await nrea() === 2, await nrea());
  // M2 et M3 : défis (Lucas et Inès sont amis ici)
  await prefs("ines", '{"board": true}');
  const D5 = await v8("lucas", "fr_defi_new", `'${U.ines}', 'seances', 3, 7`); await r8("ines", "fr_defi_answer", `'${D5}', false`);
  check("M2 : défi refusé : Lucas le voit « en attente » et peut l'annuler sans erreur", (await r8("lucas", "fr_defis")).rows.some(d => d.id === D5 && d.status === "pending") && !(await r8("lucas", "fr_defi_stop", `'${D5}'`)).err);
  const D6 = await v8("lucas", "fr_defi_new", `'${U.ines}', 'seances', 3, 7`); await r8("ines", "fr_defi_answer", `'${D6}', true`);
  await r8("ines", "fr_unfriend", `'${U.lucas}'`);
  check("M3 : retirer un ami arrête vos défis tout de suite", (await L.query(`select status from public.fr_defis where id = '${D6}'`)).rows[0]?.status === "cancelled");
  await friends("lucas", "ines");
  check("M3 : redevenus amis, l'ancien défi ne revient pas", !(await r8("lucas", "fr_defis")).rows.some(d => d.id === D6));
  // M4 : effacer son commentaire après un retrait d'ami
  const C4 = "c4000000-0000-4000-8000-000000000004";
  await as8("lucas", `select public.fr_comment('${C4}', '${S5}', null, 'mon commentaire')`);
  const c4a = await n8("fr_comments", `id = '${C4}'`);
  await r8("ines", "fr_unfriend", `'${U.lucas}'`);
  await r8("lucas", "fr_uncomment", `'${C4}'`);
  check("M4 : plus amis, Lucas efface quand même son commentaire chez Inès", c4a === 1 && await n8("fr_comments", `id = '${C4}'`) === 0);
  await friends("lucas", "ines");
  // M5 : une ancienne notification ne montre plus le titre d'une publication qu'on ne voit plus
  const S6 = "f6000000-0000-4000-8000-000000000006";
  await as8("lucas", `select public.fr_publish('{"id":"${S6}","section":"sport","kind":"workout","ref":"w6","title":"Titre secret","summary":"s","payload":{"ex":[]},"vis":"friends"}'::jsonb)`);
  await as8("ines", `select public.fr_comment('c6000000-0000-4000-8000-000000000006', '${S6}', null, 'bravo')`);
  await as8("lucas", `select public.fr_comment('c6000000-0000-4000-8000-000000000007', '${S6}', 'c6000000-0000-4000-8000-000000000006', 'merci')`);
  const t5 = async () => (await r8("ines", "fr_inbox")).rows.filter(r => r.actor === U.lucas && r.kind === "reply").map(r => r.title);
  const t5a = await t5();
  await r8("ines", "fr_unfriend", `'${U.lucas}'`);
  const t5b = await t5();
  check("M5 : amis : le titre ; plus amis : plus de titre", t5a.includes("Titre secret") && t5b.length > 0 && !t5b.includes("Titre secret"), [t5a, t5b]);
  await friends("lucas", "ines");
  // M7 : la règle des 10 minutes vérifiée aussi par le serveur
  await as8("lucas", `select public.fr_day_set(jsonb_build_array(jsonb_build_object('day', current_date, 'seances', 5, 'min', 25, 'noted', true)))`);
  const s7 = (await L.query(`select seances from public.fr_days where user_id = '${U.lucas}' and day = current_date`)).rows[0]?.seances;
  await as8("lucas", `select public.fr_day_set(jsonb_build_array(jsonb_build_object('day', current_date, 'seances', 3, 'noted', true)))`);
  const s7b = (await L.query(`select seances from public.fr_days where user_id = '${U.lucas}' and day = current_date`)).rows[0]?.seances;
  check("M7 : 5 séances en 25 minutes → 2 comptées ; sans les minutes → 0", s7 === 2 && s7b === 0, [s7, s7b]);
  // M14 : pseudos réservés
  check("M14 : « admin » et « support.fr » refusés à l'enregistrement", !!(await as8("zoe", "select public.fr_save_profile('admin', 'Zoé', null)")).err && !!(await as8("zoe", "select public.fr_save_profile('support.fr', 'Zoé', null)")).err);
  check("M14 : « admin » n'est pas libre ; « adminette » et « zoe.team » le sont", await v8("zoe", "fr_pseudo_free", "'admin'") === false && await v8("zoe", "fr_pseudo_free", "'adminette'") === true && await v8("zoe", "fr_pseudo_free", "'zoe.team'") === true);
  check("M14 : jamais proposé", !JSON.stringify(await v8("zoe", "fr_pseudo_ideas", "'admin'")).includes("admin"));
  // relecture du 31/12 : pseudos écrits avec des chiffres
  check("relecture : « adm1n » et « s3curite.fr » ne sont pas libres ; « team1 » non plus", await v8("zoe", "fr_pseudo_free", "'adm1n'") === false && await v8("zoe", "fr_pseudo_free", "'s3curite.fr'") === false && await v8("zoe", "fr_pseudo_free", "'team1'") === false);
  // relecture : un seul signalement par personne et par contenu
  await r8("karim", "fr_report", `null, '${S5}', null, 'publication encore'`);
  check("relecture : signaler deux fois la même publication : une seule copie", await n8("fr_reports", `reporter = '${U.karim}' and share_id = '${S5}' and comment_id is null`) === 1);
  // relecture : éteindre le classement arrête aussi les défis à deux, même dans un groupe ; sans participer, on ne voit pas les autres
  await prefs("lucas", '{"board": true}'); await prefs("ines", '{"board": true}');
  const GR = await v8("lucas", "fr_group_new", `'Relecture', 0, array['${U.ines}']::uuid[]`); await r8("ines", "fr_group_answer", `'${GR}', true`);
  const DR = await v8("lucas", "fr_defi_new", `'${U.ines}', 'seances', 3, 7`); await r8("ines", "fr_defi_answer", `'${DR}', true`);
  await as8("ines", `select public.fr_day_set(jsonb_build_array(jsonb_build_object('day', current_date, 'seances', 1, 'min', 40, 'noted', true)))`);
  await prefs("ines", '{"board": false}');
  check("relecture : classement éteint dans un groupe : jours gardés pour le groupe, défi à deux arrêté", await n8("fr_days", `user_id = '${U.ines}'`) > 0
    && (await L.query(`select status from public.fr_defis where id = '${DR}'`)).rows[0]?.status === "cancelled" && !(await r8("lucas", "fr_defis")).rows.some(d => d.id === DR));
  check("relecture : … et Lucas ne la voit plus au classement", !(await r8("lucas", "fr_board", `'${mon8}'`)).rows.some(r => r.user_id === U.ines));
  const bi = await r8("ines", "fr_board", `'${mon8}'`), ci = await r8("ines", "fr_compare", `'${U.lucas}', date_trunc('month', current_date)::date`);
  check("relecture : sans participer, Inès ne voit ni le classement ni la comparaison", !bi.err && bi.rows.length === 0 && !ci.err && ci.rows.length === 0, [bi, ci]);
  await prefs("ines", '{"board": true}');
  // relecture : dans un groupe, rien de qui m'a bloqué
  const CR = (await v8("lucas", "fr_group_code", `'${GR}', false`)).code;
  check("relecture : Karim (bloqué par Inès) entre par le code", !(await r8("karim", "fr_group_join", `'${CR}'`)).err);
  const MR = await v8("lucas", "fr_group_meet", `'${GR}', current_date + 1, '18:00', 'Jambes', 'Salle', false`); await r8("ines", "fr_group_rsvp", `'${MR}', 'yes'`);
  const DG = await v8("lucas", "fr_group_defi_new", `'${GR}', 'seances', 3, 7, current_date`); await r8("ines", "fr_group_defi_in", `'${DG}', true`);
  const gk = await v8("karim", "fr_group_get", `'${GR}'`), gl = await v8("lucas", "fr_group_get", `'${GR}'`);
  const has = (g, id) => JSON.stringify([g?.members, g?.meet, g?.defi]).includes(id);
  check("relecture : Karim ne voit Inès nulle part (membres, rendez-vous, défi) ; Lucas la voit", !has(gk, U.ines) && has(gl, U.ines), [gk, gl]);
  // relecture : retirer quelqu'un périme le code du groupe
  await r8("lucas", "fr_group_kick", `'${GR}', '${U.karim}'`);
  check("relecture : retiré, Karim ne rentre plus avec l'ancien code", (await r8("karim", "fr_group_join", `'${CR}'`)).rows?.[0]?.fr_group_join === null && (await v8("lucas", "fr_group_code", `'${GR}', false`)).code !== CR);
  // idée 25 : savoir qu'on t'a copié (Lucas et Inès sont amis ; Karim ne voit pas les publications de Lucas)
  const SC = "fc000000-0000-4000-8000-00000000000c", SR = "fc000000-0000-4000-8000-00000000000d";
  await as8("lucas", `select public.fr_publish('{"id":"${SC}","section":"sport","kind":"workout","ref":"wc","title":"Jambes","summary":"s","payload":{"ex":[]},"vis":"friends"}'::jsonb)`);
  await as8("lucas", `select public.fr_publish('{"id":"${SR}","section":"food","kind":"recipe","ref":"rc","title":"Pâtes","summary":"s","payload":{"name":"Pâtes","ings":[]},"vis":"friends"}'::jsonb)`);
  const ncp = k => n8("fr_notifs", `user_id = '${U.lucas}' and kind = '${k}' and share_id in ('${SC}', '${SR}')`);
  check("copies : Inès fait la séance de Lucas : il est prévenu", !(await r8("ines", "fr_copied", `'${SC}', 'did'`)).err && await ncp("did") === 1);
  await r8("ines", "fr_copied", `'${SC}', 'did'`);
  check("copies : deux fois le même jour : une seule notification", await ncp("did") === 1);
  check("copies : « cuisiné » seulement pour une recette, « fait » seulement pour une séance", !!(await r8("ines", "fr_copied", `'${SC}', 'cooked'`)).err && !!(await r8("ines", "fr_copied", `'${SR}', 'did'`)).err && !(await r8("ines", "fr_copied", `'${SR}', 'cooked'`)).err && await ncp("cooked") === 1);
  check("copies : Karim (pas ami) et Lucas lui-même ne peuvent pas prévenir", !!(await r8("karim", "fr_copied", `'${SC}', 'did'`)).err && !!(await r8("lucas", "fr_copied", `'${SC}', 'did'`)).err && !!(await r8("anon", "fr_copied", `'${SC}', 'did'`)).err);
  check("copies : autre mot refusé (« copy » aussi : pas de notification à la copie)", !!(await r8("ines", "fr_copied", `'${SC}', 'vu'`)).err && !!(await r8("ines", "fr_copied", `'${SC}', 'copy'`)).err);
  const ib = (await r8("lucas", "fr_inbox")).rows.filter(r => ["copy", "did", "cooked"].includes(r.kind));
  check("copies : dans les notifications de Lucas, avec le titre", ib.length === 2 && ib.every(r => r.actor === U.ines && r.title), ib);
  await prefs("lucas", '{"board": true, "n_com": false}');
  await L.exec(`delete from fr_priv.notif_vu where actor = '${U.ines}'`); await L.exec(`delete from public.fr_notifs where actor = '${U.ines}' and kind = 'cooked'`);
  await r8("ines", "fr_copied", `'${SR}', 'cooked'`);
  check("copies : Lucas a coupé « commentaires et autres » : rien", await ncp("cooked") === 0);
  await prefs("lucas", '{"board": true}');
  // choix de la Coordination (31/12, à valider) : le créateur ne peut pas être retiré ; la notification dit le nom du groupe ; phrases d'un ancien membre sans son nom
  const gi = (await r8("ines", "fr_inbox")).rows.find(r => r.kind === "g_inv" && r.group_id === GR);
  check("groupe : la notification d'invitation porte le nom du groupe", gi?.group_name === "Relecture", gi);
  await r8("lucas", "fr_group_admin", `'${GR}', '${U.ines}'`);
  const kk = await r8("ines", "fr_group_kick", `'${GR}', '${U.lucas}'`);
  check("groupe : un responsable nommé ne peut pas retirer le créateur", /créateur/.test(kk.err || "") && await n8("fr_gmembers", `group_id = '${GR}' and user_id = '${U.lucas}'`) === 1, kk);
  await r8("ines", "fr_group_say", `'${GR}', 2`);
  await r8("ines", "fr_group_leave", `'${GR}', null`);
  const sy = (await v8("lucas", "fr_group_get", `'${GR}'`)).says || [];
  check("groupe : Inès part, sa phrase reste sans son identifiant (« Ancien membre »)", sy.length >= 1 && sy.some(x => x.user_id === null && x.k === 2) && !JSON.stringify(sy).includes(U.ines), sy);
  const gi2 = (await r8("ines", "fr_inbox")).rows.find(r => r.kind === "g_inv");
  check("groupe : partie, Inès ne voit plus le nom du groupe dans ses notifications", gi2 && gi2.group_name === null && gi2.group_id === null, gi2);
  // relecture : supprimer son compte passe par « quitter Amis » (groupe transmis, groupe vide effacé, traces effacées)
  await L.exec(`create or replace function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$; grant execute on function auth.jwt() to authenticated;`);
  await L.exec(readFileSync(here + "supprimer-compte.sql", "utf8")); // installé après schema.sql, comme sur une base neuve
  await as8("emma", "select public.fr_save_profile('emmax', 'emma', null)"); await friends("emma", "lucas");
  const GZ = await v8("emma", "fr_group_new", `'Emma', 0, array['${U.lucas}']::uuid[]`); await r8("lucas", "fr_group_answer", `'${GZ}', true`);
  const GV = await v8("emma", "fr_group_new", "'Vide', 0, '{}'");
  await L.exec(`select set_config('request.jwt.claims', json_build_object('amr', json_build_array(json_build_object('method', 'password', 'timestamp', extract(epoch from now())::bigint)))::text, false)`);
  const sup = await as8("emma", "select public.supprimer_mon_compte(true)");
  check("relecture : compte de Emma supprimé", !sup.err && await n8("fr_profiles", `user_id = '${U.emma}'`) === 0, sup);
  check("relecture : son groupe passe à Lucas, le groupe vide disparaît", (await v8("lucas", "fr_groups_mine")).some(g => g.id === GZ && g.role === "admin") && await n8("fr_groups", `id = '${GV}'`) === 0);
  const tr = (await L.query(`select (select count(*) from fr_priv.notif_vu where '${U.emma}' in (user_id, actor)) + (select count(*) from fr_priv.refus where '${U.emma}' in (user_id, actor)) n`)).rows[0].n;
  check("relecture : plus aucune trace de Emma dans les notifications vues et les refus", Number(tr) === 0, tr);
  // O9 : empreinte du fil, et fil sans les très gros contenus
  const st1 = await v8("lucas", "fr_stamp"), st2 = await v8("lucas", "fr_stamp");
  check("O9 : empreinte : la même tant que rien ne change", typeof st1 === "string" && st1.length === 32 && st1 === st2, [st1, st2]);
  const z1 = await v8("zoe", "fr_stamp");
  const S9 = "f9000000-0000-4000-8000-000000000009";
  await as8("ines", `select public.fr_publish(jsonb_build_object('id', '${S9}', 'section', 'food', 'kind', 'diet', 'title', 'Grosse diète', 'summary', 's', 'payload', jsonb_build_object('t', repeat('x', 20000)), 'vis', 'friends'))`);
  check("O9 : un ami publie : l'empreinte change", await v8("lucas", "fr_stamp") !== st1);
  check("… mais pas celle de quelqu'un qui ne le voit pas", await v8("zoe", "fr_stamp") === z1);
  const f9 = (await r8("lucas", "fr_feed", "null, 30, null")).rows.find(r => r.id === S9), o9 = (await r8("lucas", "fr_feed", `null, 30, '${U.ines}'`)).rows.find(r => r.id === S9);
  check("O9 : fil : le très gros contenu n'est pas envoyé ; à l'ouverture du profil, il est complet", f9?.payload?._cut === true && (o9?.payload?.t || "").length === 20000, [f9?.payload, (o9?.payload?.t || "").length]);
  // relecture des idées 22-25 (point 11) : relancer un fichier plus ancien avec une notification « a fait » déjà là
  await L.exec(`insert into public.fr_notifs (user_id, kind, actor, share_id) values ('${U.lucas}', 'did', null, '${SC}')`);
  const mig = f => readFileSync(here + "migrations/" + f, "utf8"); let rerr = "";
  for (const f of ["2026-12-30-amis-communaute.sql", "2026-12-31-amis-groupes.sql", "2026-12-31-amis-repas.sql", "2026-12-31-amis-securite.sql"]) { try { await L.exec(mig(f)); } catch (x) { rerr += f + " : " + x.message + " ; "; } }
  check("point 11 : communauté, groupes, repas et sécurité se relancent avec une notification « a fait » déjà là", rerr === "", rerr);
  await prefs("lucas", '{"n_com": true}');
  await L.exec(`delete from public.fr_notifs where user_id = '${U.lucas}' and kind = 'did'; delete from fr_priv.notif_vu where user_id = '${U.lucas}'`);
  await L.exec(`insert into public.fr_notifs (user_id, kind, actor, share_id) values ('${U.lucas}', 'did', '${U.ines}', '${SC}'), ('${U.lucas}', 'did', '${U.ines}', '${SC}')`);
  check("point 11 : sécurité relancée après copies : « a fait » reste une seule fois par jour", await n8("fr_notifs", `user_id = '${U.lucas}' and kind = 'did'`) === 1);
  let cerr = ""; try { await L.exec(mig("2026-12-31-amis-copies.sql")); await L.exec(schema); } catch (x) { cerr = x.message; }
  check("point 11 : copies puis schema.sql entier se relancent aussi", cerr === "", cerr);
  // effacement automatique des copies de signalement (durées à valider) : 6 mois après l'examen, 12 mois au plus
  const rep = (ago, rev) => L.query(`insert into public.fr_reports (reporter, target_user, reason, evidence, target_name, created_at, reviewed_at)
    values ('${U.ines}', '${U.karim}', 'essai', '{"share": {"title": "copie"}}', 'karimx · karim', now() - interval '${ago}', ${rev ? `now() - interval '${rev}'` : "null"}) returning id`).then(r => r.rows[0].id);
  const RA = await rep("13 months"), RB = await rep("8 months", "7 months"), RC = await rep("2 months", "1 month"), RD = await rep("11 months");
  const kept = async id => (await L.query(`select evidence is not null and target_name is not null k from public.fr_reports where id = '${id}'`)).rows[0].k;
  const np = (await L.query("select fr_priv.purge_signalements(true) n")).rows[0].n;
  check("purge : copie effacée 12 mois après le signalement, et 6 mois après l'examen", np === 2 && !(await kept(RA)) && !(await kept(RB)), np);
  check("purge : gardée si examinée il y a 1 mois, ou pas examinée depuis 11 mois", await kept(RC) && await kept(RD));
  check("purge : la ligne du signalement reste (seule la copie part)", await n8("fr_reports", `id in ('${RA}', '${RB}')`) === 2);
  const RE = await rep("13 months");
  check("purge : au plus une fois par jour (relancée tout de suite : rien)", (await L.query("select fr_priv.purge_signalements() n")).rows[0].n === 0 && await kept(RE));
  await L.exec("update fr_priv.purges set at = now() - interval '2 days'");
  await L.exec(`insert into public.fr_notifs (user_id, kind, actor) values ('${U.lucas}', 'nudge', null)`);
  check("purge : lancée toute seule par une notification, le lendemain", !(await kept(RE)));
  await L.exec("update fr_priv.purges set at = now() - interval '2 days'"); const RF = await rep("13 months");
  await r8("lucas", "fr_report", `'${U.karim}', null, null, 'essai'`);
  check("purge : lancée aussi par un nouveau signalement", !(await kept(RF)));
  check("purge : personne ne peut la lancer ni lire la date d'examen", !!(await as8("lucas", "select fr_priv.purge_signalements(true)")).err && !!(await as8("ines", "select reviewed_at from public.fr_reports")).err);

}

// ===================== l'âge pour Amis (O6, 31/12) : dès 16 ans, ou l'âge du pays s'il est plus haut =====================
{
  const L = await fresh(); await L.exec(schema);
  await L.exec(Object.values(U).map(id => `insert into auth.users values ('${id}');`).join("") + " insert into fr_priv.acces (user_id) select id from auth.users;"); // sans âge : chacun le donne lui-même (tous dans la liste d'accès)
  const as8 = async (who, sql) => { await L.exec(`select set_config('request.jwt.claim.sub', '${who === "anon" ? "" : U[who]}', false); set role ${who === "anon" ? "anon" : "authenticated"};`);
    try { const r = await L.query(sql); return { rows: r.rows }; } catch (x) { return { err: x.message }; } finally { await L.exec("reset role;"); } };
  const v8 = async (who, fn, args = "") => { const r = await as8(who, `select * from public.${fn}(${args})`); return r.err ? { err: r.err } : Object.values(r.rows[0] || {})[0] ?? {}; };
  const ans = (y, extra = "") => `(current_date - interval '${y} years'${extra})::date`;
  const setAge = (who, birth, pays = "FR") => v8(who, "fr_age_set", `${birth}, '${pays}'`);
  const fermé = r => /amis_age/.test((r && r.err) || "");
  // sans date
  const st0 = await v8("karim", "fr_age_state", "'FR'");
  check("âge : sans date : « pas donné », Amis fermé, 16 ans demandés", st0.set === false && st0.ok === false && st0.min === 16, st0);
  check("âge : sans date : les portes d'Amis refusent (profil, recherche, fil)", fermé(await v8("karim", "fr_save_profile", "'karim92', 'Karim', null")) && fermé(await v8("karim", "fr_search", "'alex'")) && fermé(await as8("karim", "select * from public.fr_feed(null, 10, null)")), await v8("karim", "fr_save_profile", "'karim92', 'Karim', null"));
  check("âge : sans date : écrire directement dans les tables refusé aussi", fermé(await as8("karim", "insert into public.fr_profiles (pseudo, name) values ('karim92', 'Karim')")));
  // 15 ans
  const a15 = await setAge("zoe", ans(15));
  check("âge : 15 ans : refusé, l'âge et le jour d'ouverture sont rendus (pour l'écran)", a15.ok === false && a15.age === 15 && a15.min === 16 && !!a15.from, a15);
  const mois = j => `(date_trunc('month', current_date - interval '15 years' - interval '6 months') + interval '${j} days')::date`;
  const f1 = await setAge("alex", mois(2)), f2 = await setAge("alex", mois(20));
  check("âge : moins de 16 ans : le jour gardé est le 1er du mois après l'anniversaire, le même pour deux dates du même mois (il ne redonne pas la date)", typeof a15.from === "string" && a15.from.endsWith("-01") && f1.from === f2.from && f1.from.endsWith("-01") && f1.ok === false, [a15.from, f1, f2]);
  check("âge : 15 ans : profil, demande d'ami, publication : refusés, même en appelant le serveur directement", fermé(await v8("zoe", "fr_save_profile", "'zoe_run', 'Zoé', null")) && fermé(await v8("zoe", "fr_add", "'ABCDEF'"))
    && fermé(await as8("zoe", "insert into public.fr_shares (id, section, kind, title, summary, payload) values (gen_random_uuid(), 'sport', 'workout', 't', 's', '{}')")), await v8("zoe", "fr_add", "'ABCDEF'"));
  check("âge : 15 ans : quitter Amis reste possible", !(await v8("zoe", "fr_leave")).err);
  // le jour de l'anniversaire, puis la veille
  await L.exec(`update fr_priv.ages set ok_from = current_date + 1 where user_id = '${U.zoe}'`);
  check("âge : la veille de ses 16 ans : encore fermé", fermé(await v8("zoe", "fr_me")));
  await L.exec(`update fr_priv.ages set ok_from = current_date where user_id = '${U.zoe}'`);
  check("âge : le jour de ses 16 ans : ouvert tout seul, sans rien redonner", !(await v8("zoe", "fr_save_profile", "'zoe_run', 'Zoé', null")).err && (await v8("zoe", "fr_age_state", "'FR'")).ok === true);
  // 16 ans le jour même
  const a16 = await setAge("ines", ans(16));
  check("âge : 16 ans aujourd'hui : ouvert", a16.ok === true && a16.age === 16 && a16.from === null && !(await v8("ines", "fr_save_profile", "'ines.fit', 'Inès', null")).err, a16);
  const a16b = await setAge("emma", ans(16, " - interval '1 day'")), a16c = await setAge("karim", ans(16, " + interval '1 day'"));
  check("âge : 16 ans depuis hier : ouvert ; 16 ans demain : fermé jusqu'à demain", a16b.ok === true && a16c.ok === false && a16c.age === 15, [a16b, a16c]);
  // 25 ans qui s'est trompé d'année, puis corrige
  const err1 = await setAge("lucas", "date '2015-06-01'"), corr = await setAge("lucas", ans(25));
  check("âge : 25 ans qui tape 2015 : fermé ; il corrige : ouvert, 25 ans", err1.ok === false && corr.ok === true && corr.age === 25 && !(await v8("lucas", "fr_save_profile", "'lucas_m', 'Lucas', null")).err, [err1, corr]);
  check("âge : 5 corrections par jour au plus", await (async () => { for (let i = 0; i < 3; i++) await setAge("lucas", ans(25)); return /limite du jour/.test((await setAge("lucas", ans(25))).err || ""); })());
  // pays plus strict (une ligne dans la table, facile à changer)
  await L.exec(`insert into fr_priv.age_pays values ('XX', 18, 'essai') on conflict (pays) do update set age = 18`);
  const sx = await setAge("alex", ans(17), "XX"), sf = await setAge("emma", ans(17), "fr");
  check("âge : pays qui demande 18 ans : 17 ans fermé (l'écran dira 18) ; en France, 17 ans ouvert", sx.ok === false && sx.min === 18 && sf.ok === true && sf.min === 16, [sx, sf]);
  check("âge : un pays à 15 ans dans la table ne descend jamais sous 16", !!(await L.query("insert into fr_priv.age_pays values ('YY', 15, 'x')").then(() => null, e => e.message)));
  // dates impossibles, visiteur
  check("âge : date future, avant 1900 ou vide : refusée", !!(await setAge("alex", "current_date + 1")).err && !!(await setAge("alex", "date '1890-01-01'")).err && !!(await setAge("alex", "null")).err);
  check("âge : un visiteur sans compte ne peut rien", !!(await v8("anon", "fr_age_set", `${ans(30)}, 'FR'`)).err && !!(await v8("anon", "fr_age_state", "'FR'")).err);
  // ce qui est gardé
  const cols = (await L.query("select column_name from information_schema.columns where table_schema = 'fr_priv' and table_name = 'ages' order by ordinal_position")).rows.map(r => r.column_name);
  const rowA = (await L.query(`select ok_from from fr_priv.ages where user_id = '${U.lucas}'`)).rows[0], rowZ = (await L.query(`select ok_from from fr_priv.ages where user_id = '${U.karim}'`)).rows[0];
  check("âge : gardé : seulement le compte et, pour un plus jeune, le jour d'ouverture (ni date de naissance, ni âge, ni pays)", JSON.stringify(cols) === '["user_id","ok_from"]' && rowA.ok_from === null && rowZ.ok_from !== null, [cols, rowA, rowZ]);
  check("âge : personne ne lit la table des âges ni la table des pays", !!(await as8("lucas", "select * from fr_priv.ages")).err && !!(await as8("lucas", "select * from fr_priv.age_pays")).err);
  // chaque porte contrôle l'âge, même relancée par un autre fichier
  const sans = async () => (await L.query("select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'fr\\_%' and p.proname not in ('fr_age_set', 'fr_age_state', 'fr_leave', 'fr_acces_state') and position('fr_priv.age_gate()' in p.prosrc) = 0")).rows.map(r => r.proname);
  check("âge : toutes les portes d'Amis commencent par le contrôle de l'âge", (await sans()).length === 0, await sans());
  await L.exec(readFileSync(here + "migrations/2026-12-31-amis-copies.sql", "utf8"));
  const s1 = await sans(); await L.exec(readFileSync(here + "migrations/2026-12-31-amis-age.sql", "utf8"));
  check("âge : un autre fichier relancé recrée une porte sans contrôle ; relancer le fichier de l'âge le remet", s1.includes("fr_copied") && (await sans()).length === 0, s1);
  check("âge : relancé deux fois, le contrôle n'est pas mis en double", (await L.query("select prosrc from pg_proc where proname = 'fr_me' and pronamespace = 'public'::regnamespace")).rows[0].prosrc.split("age_gate").length === 2);
}

// ===================== la liste d'accès (essai d'Amis du 31/12) : Amis seulement pour les comptes de la liste, contrôlé par le serveur =====================
{
  const L = await fresh(); await L.exec("alter table auth.users add column email text;"); await L.exec(schema);
  await L.exec(Object.values(U).map((id, i) => `insert into auth.users values ('${id}', 'essai${i + 1}@example.test');`).join("") + " insert into fr_priv.ages (user_id) select id from auth.users;");
  const as9 = async (who, sql) => { await L.exec(`select set_config('request.jwt.claim.sub', '${who === "anon" ? "" : U[who]}', false); set role ${who === "anon" ? "anon" : "authenticated"};`);
    try { const r = await L.query(sql); return { rows: r.rows, n: r.affectedRows }; } catch (x) { return { err: x.message }; } finally { await L.exec("reset role;"); } };
  const v9 = async (who, fn, args = "") => { const r = await as9(who, `select * from public.${fn}(${args})`); return r.err ? { err: r.err } : Object.values(r.rows[0] || {})[0] ?? {}; };
  const st = async who => (await v9(who, "fr_acces_state")).ok;
  const team = sql => L.query(sql).then(r => r.rows, x => ({ err: x.message }));
  // liste vide : personne
  check("liste vide : personne n'a Amis", (await team("select count(*)::int n from fr_priv.acces"))[0].n === 0 && (await st("alex")) === false && (await v9("alex", "fr_me")).err === "amis_ferme");
  // ajouter : par e-mail (majuscules et espaces acceptés) ou par identifiant ; inconnu refusé
  check("équipe : ajouter par e-mail", (await team("select fr_priv.acces_ajouter(' ESSAI1@example.test ', 'test') u"))[0].u === U.alex);
  check("équipe : ajouter par identifiant de compte", (await team(`select fr_priv.acces_ajouter('${U.lucas}') u`))[0].u === U.lucas);
  check("équipe : ajouter deux fois ne fait pas de doublon", !(await team(`select fr_priv.acces_ajouter('${U.lucas}', 'deux')`)).err && (await team("select count(*)::int n from fr_priv.acces"))[0].n === 2);
  check("équipe : compte inconnu refusé", /introuvable/.test((await team("select fr_priv.acces_ajouter('personne@example.test')")).err || "") && /introuvable/.test((await team("select fr_priv.acces_ajouter('pas une adresse')")).err || ""));
  // dans la liste : tout marche ; hors liste : tout est refusé
  check("dans la liste : « ouvert », et les portes marchent", (await st("alex")) === true && !(await v9("alex", "fr_save_profile", "'alex.x', 'Alex', ''")).err && !(await v9("lucas", "fr_save_profile", "'lucas.x', 'Lucas', ''")).err);
  check("hors liste : « fermé », rien d'autre n'est dit", JSON.stringify((await as9("karim", "select public.fr_acces_state() r")).rows[0].r) === '{"ok":false}');
  const PUB = (await L.query("select p.oid::regprocedure::text f, p.proname n, p.pronargs a from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'fr\\_%' order by 1")).rows;
  const nul = a => Array(a).fill("null").join(", ");
  const refus = []; for (const f of PUB) { if (["fr_acces_state", "fr_leave"].includes(f.n)) continue; const r = await as9("karim", `select public.${f.n}(${nul(f.a)})`); if (r.err !== "amis_ferme") refus.push(f.f + " : " + (r.err || "passe")); }
  check(`hors liste : chacune des ${PUB.length - 2} portes refuse en premier (appel direct du serveur)`, refus.length === 0 && PUB.length > 60, refus);
  const src = (await L.query("select p.proname, p.prosrc from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'fr\\_%'")).rows;
  check("le contrôle de la liste passe avant celui de l'âge, une seule fois", src.filter(x => !["fr_acces_state", "fr_leave"].includes(x.proname)).every(x => x.prosrc.split("fr_priv.acces_gate()").length === 2 && (x.prosrc.indexOf("fr_priv.age_gate()") < 0 || x.prosrc.indexOf("fr_priv.acces_gate()") < x.prosrc.indexOf("fr_priv.age_gate()"))));
  // lecture et écriture directes des tables et des photos, hors liste
  await v9("alex", "fr_request", `'${U.lucas}'`); await v9("lucas", "fr_answer", `'${U.alex}', true`);
  await as9("alex", `insert into storage.objects (bucket_id, name) values ('fr-photos', '${U.alex}/aaaaaaaa-0000-4000-8000-000000000001.jpg')`);
  const pubR = await v9("alex", "fr_publish", `'${JSON.stringify({ id: "bbbbbbbb-0000-4000-8000-000000000001", section: "sport", kind: "record", title: "Jambes", payload: {}, photo: U.alex + "/aaaaaaaa-0000-4000-8000-000000000001.jpg" })}'::jsonb`);
  check("dans la liste : l'ami lit le profil, la publication et la photo", (await as9("lucas", "select 1 from public.fr_profiles")).rows.length === 2 && (await as9("lucas", "select 1 from public.fr_shares")).rows.length === 1 && (await as9("lucas", "select 1 from storage.objects")).rows.length === 1, [pubR, (await as9("lucas", "select 1 from public.fr_shares")), (await as9("lucas", "select 1 from storage.objects"))]);
  await team(`select fr_priv.acces_retirer('${U.lucas}')`);
  check("retiré après coup : « fermé », et les portes refusent", (await st("lucas")) === false && (await v9("lucas", "fr_feed")).err === "amis_ferme" && (await v9("lucas", "fr_me")).err === "amis_ferme");
  const T = (await L.query("select c.relname t from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and c.relname like 'fr\\_%' order by 1")).rows.map(x => x.t);
  const vus = []; for (const t of T) { const r = await as9("lucas", `select 1 from public.${t}`); if (!r.err && r.rows.length) vus.push(t); }
  check(`retiré : ne lit plus rien directement dans les ${T.length} tables d'Amis`, vus.length === 0 && T.length >= 23, vus);
  check("retiré : ne voit plus la photo de son ami", (await as9("lucas", "select 1 from storage.objects")).rows.length === 0);
  check("retiré : ne peut plus écrire directement (profil, publication, réaction, photo)", (await as9("lucas", `update public.fr_profiles set name = 'X' where user_id = '${U.lucas}'`)).n !== 1
    && !!(await as9("lucas", `insert into public.fr_shares (owner, kind, payload, visibility) values ('${U.lucas}', 'workout', '{}', 'friends')`)).err
    && !!(await as9("lucas", `insert into storage.objects (bucket_id, name) values ('fr-photos', '${U.lucas}/aaaaaaaa-0000-4000-8000-000000000002.jpg')`)).err);
  check("retiré : peut encore quitter Amis (tout est effacé)", !(await v9("lucas", "fr_leave")).err && (await team(`select count(*)::int n from public.fr_profiles where user_id = '${U.lucas}'`))[0].n === 0);
  check("hors liste : peut effacer ses propres photos (suppression du compte)", (await as9("alex", `insert into storage.objects (bucket_id, name) values ('fr-photos', '${U.alex}/aaaaaaaa-0000-4000-8000-000000000003.jpg')`)).n === 1
    && !(await team(`select fr_priv.acces_retirer('${U.alex}')`)).err && (await as9("alex", `delete from storage.objects where name = '${U.alex}/aaaaaaaa-0000-4000-8000-000000000003.jpg'`)).n === 1);
  check("les autres dossiers de photos ne changent pas", (await L.query("select count(*)::int n from pg_policies where tablename = 'objects' and policyname like 'fr photos acces%' and qual not like '%fr-photos%' and coalesce(with_check, '') not like '%fr-photos%'")).rows[0].n === 0);
  // la liste elle-même : personne d'autre que l'équipe
  await team(`select fr_priv.acces_ajouter('${U.alex}')`);
  const fx = ["select * from fr_priv.acces", `insert into fr_priv.acces (user_id) values ('${U.karim}')`, `select fr_priv.acces_ajouter('${U.karim}')`, `select fr_priv.acces_retirer('${U.alex}')`, `select fr_priv.acces_qui('${U.alex}')`, "delete from fr_priv.acces"];
  const pass = []; for (const w of ["alex", "karim", "anon"]) for (const q of fx) { const r = await as9(w, q); if (!r.err) pass.push(w + " : " + q); }
  check("la liste : ni un compte dans la liste, ni un hors liste, ni un visiteur ne la lit ou ne l'écrit", pass.length === 0, pass);
  check("visiteur sans compte : aucune porte, même « ouvert ? »", !!(await as9("anon", "select public.fr_acces_state()")).err && !!(await as9("anon", "select public.fr_me()")).err && (await as9("anon", "select 1 from public.fr_profiles")).rows?.length !== 1);
  await team(`select fr_priv.acces_ajouter('${U.emma}')`); const avant = (await team(`select count(*)::int n from fr_priv.acces where user_id = '${U.emma}'`))[0].n; await team(`delete from auth.users where id = '${U.emma}'`);
  check("compte effacé : sorti de la liste tout seul", avant === 1 && (await team(`select count(*)::int n from fr_priv.acces where user_id = '${U.emma}'`))[0].n === 0);
  // relancer les autres fichiers puis celui-ci : le contrôle revient, jamais en double
  const M = f => readFileSync(here + "migrations/" + f + ".sql", "utf8");
  await L.exec(M("2026-12-31-amis-securite")); await L.exec(M("2026-12-31-amis-copies")); await L.exec(M("2026-12-31-amis-age"));
  check("après un autre fichier relancé sans celui-ci : la porte recréée n'a plus le contrôle (d'où « à relancer en dernier »)", (await v9("karim", "fr_report", `null, null, null, 'x'`)).err !== "amis_ferme");
  await L.exec(M("2026-12-31-amis-acces")); await L.exec(M("2026-12-31-amis-acces"));
  check("relancé (deux fois) : le contrôle revient partout, une seule fois", (await v9("karim", "fr_report", `null, null, null, 'x'`)).err === "amis_ferme" && (await L.query("select prosrc from pg_proc where proname = 'fr_report' and pronamespace = 'public'::regnamespace")).rows[0].prosrc.split("fr_priv.acces_gate()").length === 2);
}

// ===================== relecture du serveur (31/12) : comptes cachés, âge dans les règles, groupes, empreinte =====================
{
  const L = await fresh(); await L.exec("alter table auth.users add column email text;"); await L.exec(schema);
  await L.exec(Object.values(U).map((id, i) => `insert into auth.users values ('${id}', 'essai${i + 1}@example.test');`).join("") + " insert into fr_priv.ages (user_id) select id from auth.users; insert into fr_priv.acces (user_id) select id from auth.users;");
  const as9 = async (who, sql) => { await L.exec(`select set_config('request.jwt.claim.sub', '${U[who]}', false); set role authenticated;`);
    try { const r = await L.query(sql); return { rows: r.rows, n: r.affectedRows }; } catch (x) { return { err: x.message }; } finally { await L.exec("reset role;"); } };
  const v9 = async (who, fn, args = "") => { const r = await as9(who, `select public.${fn}(${args}) v`); return r.err ? { err: r.err } : r.rows[0].v; };
  const team = sql => L.query(sql).then(r => r.rows, x => ({ err: x.message }));
  for (const n of Object.keys(U)) await v9(n, "fr_save_profile", `'${n}.x', '${n[0].toUpperCase() + n.slice(1)}', ''`);
  const pals = async (a, b) => { await v9(a, "fr_request", `'${U[b]}'`); await v9(b, "fr_answer", `'${U[a]}', true`); };
  await pals("alex", "lucas"); await pals("alex", "ines"); await pals("lucas", "karim");
  await as9("alex", `insert into storage.objects (bucket_id, name) values ('fr-photos', '${U.alex}/aaaaaaaa-0000-4000-8000-000000000011.jpg')`);
  await v9("alex", "fr_publish", `'${JSON.stringify({ id: "bbbbbbbb-0000-4000-8000-000000000011", section: "sport", kind: "record", title: "Dos", payload: {}, photo: U.alex + "/aaaaaaaa-0000-4000-8000-000000000011.jpg" })}'::jsonb`);
  const vu = async (who, nom) => { const pf = (await as9(who, `select 1 from public.fr_profiles where user_id = '${U[nom]}'`)).rows.length, sh = (await as9(who, `select 1 from public.fr_shares where owner = '${U[nom]}'`)).rows.length,
    ph = (await as9(who, `select 1 from storage.objects where name like '${U[nom]}/%'`)).rows.length, am = JSON.stringify(await v9(who, "fr_friends") ?? null).includes(U[nom]) || JSON.stringify((await as9(who, "select * from public.fr_friends()")).rows).includes(U[nom]),
    fil = JSON.stringify((await as9(who, "select * from public.fr_feed()")).rows).includes(U[nom]), ch = JSON.stringify((await as9(who, `select * from public.fr_search('${nom}.x')`)).rows).includes(U[nom]);
    return { pf, sh, ph, am, fil, ch }; };
  // S9 : un compte retiré de la liste est caché chez ses amis, sans rien effacer, et revient s'il est remis
  const avant = await vu("lucas", "alex");
  await team(`select fr_priv.acces_retirer('${U.alex}')`); const retire = await vu("lucas", "alex");
  check("retiré : ses amis le voient avant (profil, publication, photo, liste d'amis, fil, recherche)", avant.pf && avant.sh && avant.ph && avant.am && avant.fil && avant.ch, avant);
  check("retiré : caché partout chez ses amis (profil, publication, photo, amis, fil, recherche)", !retire.pf && !retire.sh && !retire.ph && !retire.am && !retire.fil && !retire.ch, retire);
  check("retiré : rien n'est effacé (profil, publication, amitié gardés)", (await team(`select (select count(*) from public.fr_profiles where user_id = '${U.alex}') + (select count(*) from public.fr_shares where owner = '${U.alex}') + (select count(*) from public.fr_links where '${U.alex}' in (requester, target)) n`))[0].n == 4);
  check("retiré : une demande vers lui est refusée comme pour un compte bloqué", !!(await v9("karim", "fr_request", `'${U.alex}'`)).err);
  await team(`select fr_priv.acces_ajouter('${U.alex}')`); const remis = await vu("lucas", "alex");
  check("remis dans la liste : il réapparaît chez ses amis", remis.pf && remis.sh && remis.ph && remis.am && remis.fil && remis.ch, remis);
  // S7 : l'âge dans les règles des tables et des photos ; un moins de 16 ans hors de la recherche et des demandes
  await team(`update fr_priv.ages set ok_from = current_date + 200 where user_id = '${U.ines}'`);
  check("âge : un compte de la liste devenu trop jeune ne lit plus directement les tables ni les photos", (await as9("ines", "select 1 from public.fr_profiles")).rows.length === 0 && (await as9("ines", "select 1 from public.fr_shares")).rows.length === 0 && (await as9("ines", "select 1 from storage.objects where name not like '" + U.ines + "/%'")).rows.length === 0);
  check("âge : il ne peut plus envoyer de photo", !!(await as9("ines", `insert into storage.objects (bucket_id, name) values ('fr-photos', '${U.ines}/aaaaaaaa-0000-4000-8000-000000000012.jpg')`)).err);
  check("âge : hors de la recherche, des amis et des demandes", !(await vu("alex", "ines")).ch && !(await vu("alex", "ines")).am && !(await vu("lucas", "ines")).ch && !!(await v9("lucas", "fr_request", `'${U.ines}'`)).err);
  await team(`update fr_priv.ages set ok_from = null where user_id = '${U.ines}'`);
  check("âge atteint : il réapparaît", (await vu("alex", "ines")).am && (await vu("lucas", "ines")).ch);
  // S2 : une personne invitée qui n'a pas répondu : le responsable ne voit pas ses séances
  const g = await v9("alex", "fr_group_new", `'G', 1, array['${U.lucas}', '${U.ines}']::uuid[]`); await v9("lucas", "fr_group_answer", `'${g}', true`);
  const mem = (await v9("alex", "fr_group_get", `'${g}'`)).members || [];
  const inv = mem.find(m => m.user_id === U.ines), mb = mem.find(m => m.user_id === U.lucas);
  check("groupe : pas de séances de la semaine pour une invitée qui n'a pas répondu (elles restent pour un membre)", inv && inv.role === "invited" && inv.week == null && mb && mb.week === 0, mem);
  // S3 : un mauvais code de groupe compte dans les 30 essais du jour (rien n'est annulé)
  const co = (await v9("alex", "fr_group_code", `'${g}'`)).code; const jo = [];
  for (let i = 0; i < 31; i++) { const r = await as9("karim", "select public.fr_group_join('ZZZZZZ') v"); jo.push(r.err ? "err" : r.rows[0].v === null ? "null" : "?"); }
  check("groupe : 30 mauvais codes rendent « rien », le 31e est refusé (le compteur tient)", jo.slice(0, 30).every(x => x === "null") && jo[30] === "err" && !!(await as9("karim", `select public.fr_group_join('${co}')`)).err, jo.join(","));
  // S8 : bloquer quelqu'un du groupe cache son prénom, le lieu et la séance qu'il a écrits
  await v9("alex", "fr_group_meet", `'${g}', current_date + 1, '18:00', 'Dos', 'Salle du coin'`);
  const g0 = await v9("lucas", "fr_group_get", `'${g}'`); await v9("lucas", "fr_block", `'${U.alex}'`); const g1 = await v9("lucas", "fr_group_get", `'${g}'`);
  check("groupe : avant le blocage, le lieu, la séance et le prénom du créateur se voient", g0.meet && g0.meet.place === "Salle du coin" && g0.meet.session === "Dos" && g0.group.by === "Alex", g0);
  check("groupe : après le blocage, ni prénom, ni lieu, ni séance de la personne bloquée", g1.meet && g1.meet.place == null && g1.meet.session == null && g1.group.by == null && !(g1.members || []).some(m => m.user_id === U.alex), g1);
  const mine = JSON.stringify(await v9("lucas", "fr_groups_mine"));
  check("mes groupes : le prénom de la personne bloquée n'y est pas", !mine.includes("Alex"), mine);
  await v9("lucas", "fr_unblock", `'${U.alex}'`);
  // S8 : l'empreinte ne change pas quand un inconnu me bloque (on ne doit pas le deviner) ; elle change pour mes propres blocages
  const e0 = await v9("zoe", "fr_stamp"); await v9("emma", "fr_block", `'${U.zoe}'`); const e1 = await v9("zoe", "fr_stamp"); await v9("zoe", "fr_block", `'${U.karim}'`); const e2 = await v9("zoe", "fr_stamp");
  check("empreinte : être bloqué par un inconnu ne la change pas ; bloquer quelqu'un, si", e0 === e1 && e1 !== e2 && /^[0-9a-f]{32}$/.test(e0), [e0, e1, e2]);
  // S6 : quitter Amis efface le lieu écrit à la main et le nom du créateur dans les groupes et les défis
  await v9("alex", "fr_group_defi_new", `'${g}', 'ensemble', 10, 7, current_date`);
  const tr = async () => (await team(`select (select count(*) from public.fr_gmeets where created_by = '${U.alex}') + (select count(*) from public.fr_groups where created_by = '${U.alex}') + (select count(*) from public.fr_gdefis where created_by = '${U.alex}') + (select count(*) from public.fr_gmembers where invited_by = '${U.alex}') n`))[0].n;
  const t0 = await tr(); await v9("alex", "fr_leave"); const t1 = await tr();
  check("quitter : rendez-vous écrits, créateur du groupe et du défi, « invité par » : plus rien à son nom", t0 >= 3 && t1 == 0 && (await team(`select count(*)::int n from public.fr_groups where id = '${g}'`))[0].n === 1, [t0, t1]);
}

// ===================== relecture de caac222 : un responsable caché ne ferme pas le code, et ne reprend pas le groupe =====================
{
  const L = await fresh(); await L.exec("alter table auth.users add column email text;"); await L.exec(schema);
  await L.exec(Object.values(U).map((id, i) => `insert into auth.users values ('${id}', 'essai${i + 1}@example.test');`).join("") + " insert into fr_priv.ages (user_id) select id from auth.users; insert into fr_priv.acces (user_id) select id from auth.users;");
  const as9 = async (who, sql) => { await L.exec(`select set_config('request.jwt.claim.sub', '${U[who]}', false); set role authenticated;`);
    try { const r = await L.query(sql); return { rows: r.rows, n: r.affectedRows }; } catch (x) { return { err: x.message }; } finally { await L.exec("reset role;"); } };
  const v9 = async (who, fn, args = "") => { const r = await as9(who, `select public.${fn}(${args}) v`); return r.err ? { err: r.err } : r.rows[0].v; };
  const team = sql => L.query(sql).then(r => r.rows, x => ({ err: x.message }));
  for (const n of Object.keys(U)) await v9(n, "fr_save_profile", `'${n}.x', '${n[0].toUpperCase() + n.slice(1)}', ''`);
  const pals = async (a, b) => { await v9(a, "fr_request", `'${U[b]}'`); await v9(b, "fr_answer", `'${U[a]}', true`); };
  await pals("alex", "lucas"); await pals("alex", "ines");
  const g = await v9("alex", "fr_group_new", `'G', 1, array['${U.lucas}', '${U.ines}']::uuid[]`); await v9("lucas", "fr_group_answer", `'${g}', true`); await v9("ines", "fr_group_answer", `'${g}', true`);
  await v9("alex", "fr_group_admin", `'${g}', '${U.lucas}'`); const co = (await v9("alex", "fr_group_code", `'${g}'`)).code;
  await team(`select fr_priv.acces_retirer('${U.lucas}')`);
  const pk = await v9("karim", "fr_group_peek", `'${co}'`);
  check("code de groupe : un 2e responsable caché ne rend pas le code « inconnu » pour les autres", pk && pk.id === g && (await v9("karim", "fr_group_join", `'${co}'`)) === g, pk);
  await v9("emma", "fr_block", `'${U.alex}'`);
  check("code de groupe : un vrai blocage avec un responsable le rend toujours « inconnu »", (await v9("emma", "fr_group_peek", `'${co}'`)) === null && (await v9("emma", "fr_group_join", `'${co}'`)) === null);
  // lucas (caché) redevient simple membre, plus ancien qu'Inès : quand Alex, seul responsable, part, c'est Inès qui reprend
  await team(`update public.fr_gmembers set role = 'member', joined_at = now() - interval '10 days' where group_id = '${g}' and user_id = '${U.lucas}'`);
  await v9("alex", "fr_leave");
  const ro = await team(`select user_id, role from public.fr_gmembers where group_id = '${g}' and role = 'admin'`);
  check("quitter : le seul responsable part, un membre non caché reprend (même s'il est plus récent)", ro.length === 1 && ro[0].user_id === U.ines, ro);
  check("le fichier de la sécurité relancé n'écrase pas la vraie fonction « compte caché »", !(await L.exec(readFileSync(here + "migrations/2026-12-31-amis-securite.sql", "utf8")).then(() => null, e => e)) && (await team(`select fr_priv.masque('${U.lucas}') m`))[0].m === true);
}

console.log(`SQL Amis : ${ok}/${ok + ko} vérifications OK`);
process.exit(ko ? 1 : 0);
