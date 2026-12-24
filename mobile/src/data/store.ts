// Données de l'app : MÊME format et MÊME synchro que l'app web (dev/src/platform_pwa.js), pour retrouver
// toutes les données de Supabase (table `docs` : user_id, id, data, deleted, updated_at, server_ts).
// - documents : « d-AAAA-MM-JJ » (journée), « w-… » (séances), « profile », « program », « fridge »…
// - stockage sur l'appareil (AsyncStorage), sous les mêmes clés que le localStorage du web :
//   muscu_v1 (documents), muscu_meta (suivi de synchro), muscu_sess (session du compte)
// - synchro : récupérer ce qui a changé ailleurs (server_ts), puis envoyer ce qui a changé ici ;
//   en cas de conflit, la dernière écriture gagne (comme le web) ;
// - chaque compte a son espace sur l'appareil (24/12, comptes.ts) : clés avec un suffixe, compte écrit dans meta.own. On n'envoie que
//   l'espace du compte connecté ; se déconnecter ouvre un espace sans compte, sans rien effacer.
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { anonSlot, bootSlot, keysOf, slotFor, slotIds, type Meta, type Slot } from '@/data/comptes';
import { SUPABASE_ANON, SUPABASE_URL } from '@/data/config';

export type Session = { access_token: string; refresh_token: string; expires_at: number; user: { id: string; email: string } };
type Docs = Record<string, unknown>;

const K = { sess: 'muscu_sess', cur: 'muscu_cur' };
const readJSON = async <T,>(k: string, d: T): Promise<T> => { try { const v = await AsyncStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; } };
const writeJSON = (k: string, v: unknown) => AsyncStorage.setItem(k, JSON.stringify(v)).catch(() => {});

const readSlots = async (): Promise<Slot[]> => { const ids = slotIds(await AsyncStorage.getAllKeys().catch(() => [] as string[])); return Promise.all(ids.map(async s => ({ s, meta: await readJSON<Partial<Meta>>(keysOf(s).meta, {}) }))); };
const STOP = new Error('stop'); // la session a changé pendant un échange : on arrête, sans message

type Listener = () => void;
let online = true;

export const Store = {
  docs: {} as Docs,
  meta: { upd: {}, dirty: {}, lastPull: null } as Meta,
  session: null as Session | null,
  sfx: '', // espace ouvert (comptes.ts)
  loaded: false,
  syncing: false,
  syncErr: '',
  lastSync: 0,
  listeners: new Set<Listener>(),

  async init() {
    if (this.loaded) return;
    const sess = await readJSON<Session | null>(K.sess, null), cur = await readJSON<string | null>(K.cur, null);
    await this.open(bootSlot(sess?.user.id ?? null, cur, await readSlots(), Date.now()), sess?.user.id);
    this.session = sess;
    this.loaded = true;
    this.emit();
    NetInfo.addEventListener(s => { const was = online; online = !!s.isConnected; if (online && !was) Sync.run(); this.emit(); });
    AppState.addEventListener('change', st => { if (st === 'active') Sync.run(); });
    setInterval(() => Sync.run(), 60000);
    Sync.run();
  },
  // ouvre un espace ; own : le compte à qui il appartient
  async open(s: string, own?: string) {
    const k = keysOf(s), docs = (await readJSON<Docs>(k.docs, {})) || {}, meta: Meta = Object.assign({ upd: {}, dirty: {}, lastPull: null }, await readJSON<Partial<Meta>>(k.meta, {}), own ? { own } : {});
    Object.keys(docs).forEach(d => { if (docs[d] === null && !meta.dirty[d]) delete docs[d]; });
    this.sfx = s; this.docs = docs; this.meta = meta; await writeJSON(k.meta, meta); await writeJSON(K.cur, s);
  },
  persist() { const k = keysOf(this.sfx); return Promise.all([writeJSON(k.docs, this.docs), writeJSON(k.meta, this.meta)]); },
  get<T>(id: string, def: T): T { const v = this.docs[id]; return v !== undefined && v !== null ? (v as T) : def; },
  set(id: string, obj: unknown) { this.docs[id] = obj; this.meta.upd[id] = Date.now(); this.meta.dirty[id] = true; this.persist(); this.emit(); Sync.soon(); },
  del(id: string) { this.docs[id] = null; this.meta.upd[id] = Date.now(); this.meta.dirty[id] = true; this.persist(); this.emit(); Sync.soon(); },
  ids(prefix: string) { return Object.keys(this.docs).filter(k => k.startsWith(prefix) && this.docs[k]); },
  on(fn: Listener) { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; },
  emit() { this.listeners.forEach(f => f()); },
};

async function api(path: string, opts: RequestInit = {}) {
  const s = await Sync.token(); if (!s || s.user.id !== Store.meta.own) throw STOP; // jamais avec le jeton d'une autre personne
  const r = await fetch(SUPABASE_URL + path, { ...opts, headers: { apikey: SUPABASE_ANON, Authorization: 'Bearer ' + (s ? s.access_token : SUPABASE_ANON), 'Content-Type': 'application/json', ...(opts.headers as Record<string, string> || {}) } });
  if (!r.ok) { let m = String(r.status); try { const j = await r.json(); m = j.msg || j.message || j.error_description || j.error || m; } catch {} throw Object.assign(new Error(m), { status: r.status }); }
  return r.status === 204 ? null : r.json().catch(() => null);
}

// Envoie un paquet de notes. Refusé car trop gros (413, limites de la base) : une par une, pour que les autres passent quand même ; même
// règle que le web (platform_pwa.js). Renvoie les noms refusés, qui restent « à envoyer » sur l'iPhone. Compte plein : arrêt après 3 refus.
type Row = { user_id?: string; id: string; data: unknown; deleted: boolean; updated_at: string };
const tooBig = (e: unknown) => (e as { status?: number } | null)?.status === 413;
async function push(rows: Row[], guard: () => void): Promise<Set<string>> {
  const no = new Set<string>(), send = (b: Row[]) => api('/rest/v1/docs?on_conflict=user_id,id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(b) });
  try { await send(rows); return no; } catch (e) { if (!tooBig(e)) throw e; }
  let full = 0;
  for (const r of rows) {
    guard(); if (full >= 3) { no.add(r.id); continue; }
    try { await send([r]); } catch (e) { if (!tooBig(e)) throw e; no.add(r.id); if (/plein/.test((e as Error).message)) full++; }
  }
  return no;
}

let timer: ReturnType<typeof setTimeout> | undefined;

export const Sync = {
  setSession(s: Session | null) { Store.session = s; if (s) writeJSON(K.sess, s); else AsyncStorage.removeItem(K.sess).catch(() => {}); Store.emit(); },

  // Connexion avec le même compte que l'app web (e-mail + mot de passe, saisis par l'utilisateur)
  async login(email: string, password: string) {
    const r = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: SUPABASE_ANON, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error_description === 'Invalid login credentials' ? 'E-mail ou mot de passe incorrect.' : (j.msg || j.error_description || j.message || 'Erreur ' + r.status));
    const uid = j.user?.id as string | undefined; if (!uid) throw new Error('Connexion incomplète, réessaie.');
    this.setSession(null); await Store.persist(); await Store.open(slotFor(uid, await readSlots()), uid); // les données de ce compte, jamais celles d'un autre
    this.setSession({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, user: { id: uid, email: j.user?.email } });
    Store.meta.lastPull = null; Store.meta.firstSync = true; Store.persist();
    await this.run(true);
  },
  // rien n'est effacé : ce compte retrouve ses données (et ce qui n'était pas envoyé) à sa prochaine connexion
  // la connexion est aussi fermée sur le serveur (cet iPhone seulement), sans faire attendre plus de 4 secondes ni bloquer hors ligne
  async logout() {
    const s = Store.session;
    if (s && online) {
      const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 4000);
      try {
        const v = await Promise.race([this.token(), new Promise<null>(r => setTimeout(() => r(null), 4000))]);
        if (v && v.user.id === s.user.id) await fetch(SUPABASE_URL + '/auth/v1/logout?scope=local', { method: 'POST', signal: ctl.signal, headers: { apikey: SUPABASE_ANON, Authorization: 'Bearer ' + v.access_token } });
      } catch { /* hors ligne ou déjà fermée : on se déconnecte quand même ici */ } finally { clearTimeout(to); }
    }
    this.setSession(null); await Store.persist(); await Store.open(anonSlot(await readSlots(), Date.now())); Store.emit();
  },

  async token(): Promise<Session | null> {
    let s = Store.session; if (!s) return null;
    if (Date.now() > s.expires_at - 60000) {
      const r = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: SUPABASE_ANON, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh_token }) });
      if (Store.session?.refresh_token !== s.refresh_token) return Store.session; // déconnexion pendant la demande
      if (!r.ok) { if (r.status === 400 || r.status === 401) { this.setSession(null); throw new Error('reconnecte-toi'); } throw new Error('connexion'); }
      const j = await r.json(); if (Store.session?.refresh_token !== s.refresh_token) return Store.session; s = { ...s, access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000 }; this.setSession(s);
    }
    return s;
  },
  soon() { if (timer) clearTimeout(timer); timer = setTimeout(() => this.run(), 1500); },

  async run(force = false) {
    if (!Store.session || Store.session.user.id !== Store.meta.own || !online || (Store.syncing && !force)) return;
    Store.syncing = true; const { docs, meta } = Store, guard = () => { if (Store.docs !== docs || Store.session?.user.id !== meta.own) throw STOP; }; // l'espace a changé pendant l'échange : on arrête
    try {
      const sess = await this.token(); if (!sess) return;
      // 1) récupérer les changements faits sur un autre appareil
      let changed = false; const remoteIds = new Set<string>();
      for (let page = 0; page < 50; page++) {
        const since = Store.meta.lastPull || '1970-01-01T00:00:00Z';
        const rows = (await api(`/rest/v1/docs?select=id,data,deleted,server_ts&server_ts=gt.${encodeURIComponent(since)}&order=server_ts.asc&limit=500`)) as { id: string; data: unknown; deleted: boolean; server_ts: string }[] | null; guard();
        if (!rows || !rows.length) break;
        rows.forEach(r => { remoteIds.add(r.id); if (Store.meta.dirty[r.id]) return; if (r.deleted) delete Store.docs[r.id]; else Store.docs[r.id] = r.data; changed = true; });
        Store.meta.lastPull = rows[rows.length - 1].server_ts; if (rows.length < 500) break;
      }
      if (Store.meta.firstSync) { Object.keys(Store.docs).forEach(k => { if (!remoteIds.has(k) && Store.docs[k]) { Store.meta.dirty[k] = true; Store.meta.upd[k] = Store.meta.upd[k] || Date.now(); } }); Store.meta.firstSync = false; }
      // 2) envoyer ce qui a été modifié ici
      const ids = Object.keys(Store.meta.dirty);
      for (let i = 0; i < ids.length; i += 100) {
        const chunk = ids.slice(i, i + 100);
        const rows = chunk.map(id => ({ user_id: meta.own, id, data: Store.docs[id] ?? null, deleted: Store.docs[id] == null, updated_at: new Date(Store.meta.upd[id] || Date.now()).toISOString() }));
        const sent = new Map(chunk.map(id => [id, Store.meta.upd[id]]));
        const no = await push(rows, guard); guard();
        // modifié pendant l'envoi : reste à envoyer (même règle que le web)
        chunk.forEach(id => { if (no.has(id) || Store.meta.upd[id] !== sent.get(id)) return; delete Store.meta.dirty[id]; if (Store.docs[id] === null) delete Store.docs[id]; });
      }
      Store.syncErr = ''; Store.lastSync = Date.now(); Store.persist(); if (changed || ids.length) Store.emit();
    } catch (e) { if (e === STOP) return; Store.syncErr = e instanceof Error ? e.message : 'erreur réseau'; Store.emit(); }
    finally { Store.syncing = false; }
  },
};

// Hook React : se redessine quand les données ou la session changent
export function useStore() {
  const [, setN] = useState(0);
  useEffect(() => { Store.init(); return Store.on(() => setN(n => n + 1)); }, []);
  return Store;
}
