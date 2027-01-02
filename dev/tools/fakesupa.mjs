// Faux Supabase pour les tests (dev/testamis.py) : le VRAI SQL de dev/schema.sql sur un Postgres jetable (PGlite), derrière
// une petite imitation de l'API Supabase (seulement ce que l'app utilise) :
//   POST /rest/v1/rpc/<fonction>            → appel de la fonction avec les droits du compte (RLS, comme PostgREST)
//   GET / POST /rest/v1/docs                → synchronisation des données de l'app (Store)
//   POST/PUT/GET/DELETE /storage/v1/object  → photos (règles de storage.objects appliquées)
//   POST /auth/v1/token?grant_type=refresh_token
//   POST /__test/sql                        → SQL direct (préparation des tests, superutilisateur)
// Jeton d'accès = l'id du compte (« Bearer <uuid> ») ; sans jeton = anon. Rien n'est écrit sur le disque.
// Lancer : PGLITE=…/pglite/dist/index.js node dev/tools/fakesupa.mjs 8790
import http from "node:http";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const P = process.env.PGLITE;
const { PGlite } = await import(P ? pathToFileURL(P).href : "@electric-sql/pglite");
const port = +process.argv[2] || 8790;
const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const db = new PGlite();
// FAKE_TZ (facultatif) : fuseau de la fausse base, pour essayer les heures où son jour n'est pas celui de l'appareil (le vrai serveur compte en UTC)
if (process.env.FAKE_TZ) await db.exec(`set time zone '${process.env.FAKE_TZ.replace(/[^A-Za-z0-9_+\/-]/g, "")}'`);
await db.exec(`
create role anon nologin; create role authenticated nologin;
create schema auth; create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets, name text, owner uuid default auth.uid(), metadata jsonb, unique (bucket_id, name));
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language plpgsql as $$ declare p text[]; begin p := string_to_array(name, '/'); return p[1:array_length(p, 1) - 1]; end $$;
grant usage on schema storage to authenticated; grant select, insert, update, delete on storage.objects to authenticated; grant execute on function storage.foldername(text) to authenticated;
`);
await db.exec(schema);
const FN = {}; // signatures des fonctions publiques
(await db.query(`select p.proname n, p.proargnames a, array(select format_type(t, null) from unnest(p.proargtypes) t) t, pg_get_function_result(p.oid) r, p.proretset s
  from pg_proc p where p.pronamespace = 'public'::regnamespace`)).rows.forEach(f => FN[f.n] = f);
const BLOBS = new Map(); // photos : nom → octets
let chain = Promise.resolve(); // une requête à la fois (le rôle est posé par requête)
const lock = fn => (chain = chain.then(fn, fn));
async function as(sub, fn) {
  await db.exec(`select set_config('request.jwt.claim.sub', '${sub || ""}', false); set role ${sub ? "authenticated" : "anon"};`);
  try { return await fn(); } finally { await db.exec("reset role;"); }
}
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS" };
function send(res, st, body, type = "application/json") {
  res.writeHead(st, Object.assign({ "Content-Type": type }, CORS));
  res.end(body == null ? "" : type === "application/json" ? JSON.stringify(body) : body);
}
const fail = (res, e, st = 400) => send(res, st, { message: String(e?.message || e), code: e?.code || "P0001" });
async function rpc(fname, args, sub) {
  const f = FN[fname]; if (!f) throw Object.assign(new Error(`Could not find the function public.${fname}`), { st: 404, code: "PGRST202" });
  const names = f.a || [], types = f.t || [], parts = [], vals = [];
  Object.entries(args || {}).forEach(([k, v]) => {
    const i = names.indexOf(k); if (i < 0) throw Object.assign(new Error(`argument inconnu ${k}`), { st: 404 });
    const ty = types[i]; vals.push(v === null || v === undefined ? null : ty === "jsonb" || ty === "json" || ty.endsWith("[]") ? JSON.stringify(v) : ty === "boolean" ? v === true || v === "true" : String(v));
    const ph = `$${vals.length}`;
    parts.push(`${k} => ${ty.endsWith("[]") ? `(select coalesce(array_agg(x), '{}') from jsonb_array_elements_text(${ph}::jsonb) x)::${ty}` : `${ph}::${ty}`}`);
  });
  const call = `public.${fname}(${parts.join(", ")})`;
  return as(sub, async () => {
    if (f.s || /^TABLE/.test(f.r)) return { rows: (await db.query(`select * from ${call}`, vals)).rows };
    const r = (await db.query(`select ${call} as v`, vals)).rows[0].v;
    return f.r === "void" ? { none: true } : { value: r };
  });
}
const server = http.createServer((req, res) => {
  let data = []; req.on("data", c => data.push(c)); req.on("end", () => lock(async () => {
    const u = new URL(req.url, "http://x"), path = u.pathname, buf = Buffer.concat(data), m = req.method;
    if (m === "OPTIONS") return send(res, 204, null);
    const tok = (req.headers.authorization || "").replace(/^Bearer /, ""), sub = /^[0-9a-f-]{36}$/.test(tok) ? tok : null;
    try {
      if (path === "/__test/sql") { const r = await db.query(buf.toString()); return send(res, 200, r.rows); }
      // lire une table directement avec les droits d'un compte (ou d'un visiteur) : prouve que la RLS refuse (testcommunaute.py)
      if (path === "/__test/as") { const q = JSON.parse(buf.toString()); try { return send(res, 200, { rows: (await as(q.sub || null, () => db.query(q.q))).rows }); } catch (e) { return send(res, 200, { err: String(e.message) }); } }
      if (path === "/auth/v1/token") return send(res, 200, { access_token: sub || JSON.parse(buf.toString() || "{}").refresh_token, refresh_token: sub || JSON.parse(buf.toString() || "{}").refresh_token, expires_in: 360000 });
      let mm = path.match(/^\/rest\/v1\/rpc\/(\w+)$/);
      if (mm) {
        const r = await rpc(mm[1], buf.length ? JSON.parse(buf.toString()) : {}, sub);
        return r.none ? send(res, 204, null) : send(res, 200, r.rows || r.value);
      }
      if (path === "/rest/v1/docs") {
        if (!sub) return fail(res, "permission denied", 401);
        if (m === "GET") {
          const since = (u.searchParams.get("server_ts") || "gt.1970-01-01T00:00:00Z").slice(3), lim = +u.searchParams.get("limit") || 500;
          return send(res, 200, (await as(sub, () => db.query("select id, data, deleted, server_ts from public.docs where server_ts > $1 order by server_ts limit $2", [since, lim]))).rows);
        }
        const rows = JSON.parse(buf.toString());
        await as(sub, async () => { for (const r of rows) await db.query(`insert into public.docs (id, data, deleted, updated_at) values ($1, $2, $3, $4)
          on conflict (user_id, id) do update set data = excluded.data, deleted = excluded.deleted, updated_at = excluded.updated_at`, [r.id, r.data == null ? null : JSON.stringify(r.data), !!r.deleted, r.updated_at]); });
        return send(res, 201, null);
      }
      mm = path.match(/^\/storage\/v1\/object\/(?:authenticated\/)?([\w-]+)\/(.+)$/);
      if (mm) {
        const [, bucket, name] = mm;
        if (m === "GET") {
          const ok = (await as(sub, () => db.query("select 1 from storage.objects where bucket_id = $1 and name = $2", [bucket, name]))).rows.length;
          return ok && BLOBS.has(name) ? send(res, 200, BLOBS.get(name), "image/jpeg") : fail(res, "Object not found", 400);
        }
        if (m === "DELETE") {
          const r = await as(sub, () => db.query("delete from storage.objects where bucket_id = $1 and name = $2 returning name", [bucket, name]));
          if (r.rows.length) BLOBS.delete(name); return send(res, 200, [{ name }]);
        }
        const lim = (await db.query("select file_size_limit from storage.buckets where id = $1", [bucket])).rows[0];
        if (lim && lim.file_size_limit && buf.length > Number(lim.file_size_limit)) return fail(res, "The object exceeded the maximum allowed size", 413);
        await as(sub, () => db.query(`insert into storage.objects (bucket_id, name) values ($1, $2) on conflict (bucket_id, name) do update set owner = excluded.owner`, [bucket, name]));
        await db.query("update storage.objects set metadata = jsonb_build_object('size', $3::bigint) where bucket_id = $1 and name = $2", [bucket, name, buf.length]); // comme Supabase : la taille est notée après l'envoi
        BLOBS.set(name, buf); return send(res, 200, { Key: `${bucket}/${name}` });
      }
      return fail(res, "route inconnue " + path, 404);
    } catch (e) { return fail(res, e, e.st || (/permission|row-level/.test(String(e.message)) ? 403 : 400)); }
  }));
});
server.listen(port, "127.0.0.1", () => console.log(`fakesupa prêt sur ${port}`));
