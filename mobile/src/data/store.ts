// Données de l'app : MÊME format et MÊME synchro que l'app web (dev/src/platform_pwa.js), pour retrouver
// toutes les données de Supabase (table `docs` : user_id, id, data, deleted, updated_at, server_ts).
// - documents : « d-AAAA-MM-JJ » (journée), « w-… » (séances), « profile », « program », « fridge »…
// - stockage sur l'appareil (AsyncStorage), sous les mêmes clés que le localStorage du web :
//   muscu_v1 (documents), muscu_meta (suivi de synchro), muscu_sess (session du compte)
// - synchro : récupérer ce qui a changé ailleurs (server_ts), puis envoyer ce qui a changé ici ;
//   en cas de conflit, la dernière écriture gagne (comme le web).
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { SUPABASE_ANON, SUPABASE_URL } from '@/data/config';

export type Session = { access_token: string; refresh_token: string; expires_at: number; user: { id: string; email: string } };
type Meta = { upd: Record<string, number>; dirty: Record<string, boolean>; lastPull: string | null; firstSync?: boolean };
type Docs = Record<string, unknown>;

const K = { docs: 'muscu_v1', meta: 'muscu_meta', sess: 'muscu_sess' };
const readJSON = async <T,>(k: string, d: T): Promise<T> => { try { const v = await AsyncStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; } };
const writeJSON = (k: string, v: unknown) => AsyncStorage.setItem(k, JSON.stringify(v)).catch(() => {});

type Listener = () => void;
let online = true;

export const Store = {
  docs: {} as Docs,
  meta: { upd: {}, dirty: {}, lastPull: null } as Meta,
  session: null as Session | null,
  loaded: false,
  syncing: false,
  syncErr: '',
  lastSync: 0,
  listeners: new Set<Listener>(),

  async init() {
    if (this.loaded) return;
    this.docs = (await readJSON<Docs>(K.docs, {})) || {};
    this.meta = Object.assign({ upd: {}, dirty: {}, lastPull: null }, await readJSON<Partial<Meta>>(K.meta, {}));
    this.session = await readJSON<Session | null>(K.sess, null);
    Object.keys(this.docs).forEach(k => { if (this.docs[k] === null && !this.meta.dirty[k]) delete this.docs[k]; });
    this.loaded = true;
    this.emit();
    NetInfo.addEventListener(s => { const was = online; online = !!s.isConnected; if (online && !was) Sync.run(); this.emit(); });
    AppState.addEventListener('change', st => { if (st === 'active') Sync.run(); });
    setInterval(() => Sync.run(), 60000);
    Sync.run();
  },
  persist() { writeJSON(K.docs, this.docs); writeJSON(K.meta, this.meta); },
  get<T>(id: string, def: T): T { const v = this.docs[id]; return v !== undefined && v !== null ? (v as T) : def; },
  set(id: string, obj: unknown) { this.docs[id] = obj; this.meta.upd[id] = Date.now(); this.meta.dirty[id] = true; this.persist(); this.emit(); Sync.soon(); },
  del(id: string) { this.docs[id] = null; this.meta.upd[id] = Date.now(); this.meta.dirty[id] = true; this.persist(); this.emit(); Sync.soon(); },
  ids(prefix: string) { return Object.keys(this.docs).filter(k => k.startsWith(prefix) && this.docs[k]); },
  on(fn: Listener) { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; },
  emit() { this.listeners.forEach(f => f()); },
};

async function api(path: string, opts: RequestInit = {}) {
  const s = await Sync.token();
  const r = await fetch(SUPABASE_URL + path, { ...opts, headers: { apikey: SUPABASE_ANON, Authorization: 'Bearer ' + (s ? s.access_token : SUPABASE_ANON), 'Content-Type': 'application/json', ...(opts.headers as Record<string, string> || {}) } });
  if (!r.ok) { let m = String(r.status); try { const j = await r.json(); m = j.msg || j.message || j.error_description || j.error || m; } catch {} throw new Error(m); }
  return r.status === 204 ? null : r.json().catch(() => null);
}

let timer: ReturnType<typeof setTimeout> | undefined;

export const Sync = {
  setSession(s: Session | null) { Store.session = s; if (s) writeJSON(K.sess, s); else AsyncStorage.removeItem(K.sess).catch(() => {}); Store.emit(); },

  // Connexion avec le même compte que l'app web (e-mail + mot de passe, saisis par l'utilisateur)
  async login(email: string, password: string) {
    const r = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: SUPABASE_ANON, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error_description === 'Invalid login credentials' ? 'E-mail ou mot de passe incorrect.' : (j.msg || j.error_description || j.message || 'Erreur ' + r.status));
    this.setSession({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, user: { id: j.user?.id, email: j.user?.email } });
    Store.meta.lastPull = null; Store.meta.firstSync = true; Store.persist();
    await this.run(true);
  },
  logout() { this.setSession(null); },

  async token(): Promise<Session | null> {
    let s = Store.session; if (!s) return null;
    if (Date.now() > s.expires_at - 60000) {
      const r = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: SUPABASE_ANON, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh_token }) });
      if (!r.ok) { if (r.status === 400 || r.status === 401) { this.setSession(null); throw new Error('reconnecte-toi'); } throw new Error('connexion'); }
      const j = await r.json(); s = { ...s, access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000 }; this.setSession(s);
    }
    return s;
  },
  soon() { if (timer) clearTimeout(timer); timer = setTimeout(() => this.run(), 1500); },

  async run(force = false) {
    if (!Store.session || !online || (Store.syncing && !force)) return;
    Store.syncing = true;
    try {
      const sess = await this.token(); if (!sess) return;
      // 1) récupérer les changements faits sur un autre appareil
      let changed = false; const remoteIds = new Set<string>();
      for (let page = 0; page < 50; page++) {
        const since = Store.meta.lastPull || '1970-01-01T00:00:00Z';
        const rows = (await api(`/rest/v1/docs?select=id,data,deleted,server_ts&server_ts=gt.${encodeURIComponent(since)}&order=server_ts.asc&limit=500`)) as { id: string; data: unknown; deleted: boolean; server_ts: string }[] | null;
        if (!rows || !rows.length) break;
        rows.forEach(r => { remoteIds.add(r.id); if (Store.meta.dirty[r.id]) return; if (r.deleted) delete Store.docs[r.id]; else Store.docs[r.id] = r.data; changed = true; });
        Store.meta.lastPull = rows[rows.length - 1].server_ts; if (rows.length < 500) break;
      }
      if (Store.meta.firstSync) { Object.keys(Store.docs).forEach(k => { if (!remoteIds.has(k) && Store.docs[k]) { Store.meta.dirty[k] = true; Store.meta.upd[k] = Store.meta.upd[k] || Date.now(); } }); Store.meta.firstSync = false; }
      // 2) envoyer ce qui a été modifié ici
      const ids = Object.keys(Store.meta.dirty);
      for (let i = 0; i < ids.length; i += 100) {
        const chunk = ids.slice(i, i + 100);
        const rows = chunk.map(id => ({ user_id: sess.user.id, id, data: Store.docs[id] ?? null, deleted: Store.docs[id] == null, updated_at: new Date(Store.meta.upd[id] || Date.now()).toISOString() }));
        await api('/rest/v1/docs?on_conflict=user_id,id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows) });
        chunk.forEach(id => { delete Store.meta.dirty[id]; if (Store.docs[id] === null) delete Store.docs[id]; });
      }
      Store.syncErr = ''; Store.lastSync = Date.now(); Store.persist(); if (changed || ids.length) Store.emit();
    } catch (e) { Store.syncErr = e instanceof Error ? e.message : 'erreur réseau'; Store.emit(); }
    finally { Store.syncing = false; }
  },
};

// Hook React : se redessine quand les données ou la session changent
export function useStore() {
  const [, setN] = useState(0);
  useEffect(() => { Store.init(); return Store.on(() => setN(n => n + 1)); }, []);
  return Store;
}
