// ===================== SÉANCE FAÇON HEVY (web = app iPhone, 06/12) : règles pures =====================
// Copie JavaScript des règles de l'app iPhone, pour que les deux apps se comportent pareil :
//  · mobile/src/data/seance-rows.ts (tableau SÉRIE | PRÉCÉDENT | KG | RÉPS | ✓) ;
//  · mobile/src/data/pad.ts (pavé numérique maison) ;
//  · mobile/src/data/records-live.ts (records pendant la séance, « Records du jour »).
// Ne pas changer une règle d'un seul côté : le test node mobile/src/data/web-twins.test.ts compare les deux copies sur les mêmes cas.
// Données (format additif, rien de renommé) : série notée + « k » facultatif ('d' drop set, 'f' à l'échec) ;
// w.ex[i].pend = lignes pas encore validées (seulement pendant la séance, retiré à la fin).
// Tout est rangé dans un seul nom global (HV) : aucun risque de collision avec les autres fichiers de l'app web.
// Les records utilisent recordKindLive / recordLabel de measure.js (même logique que measure.ts).
const HV = (() => {
  // ---------- tableau (seance-rows.ts) ----------
  const kindOf = s => (s.wu ? "w" : s.k === "d" ? "d" : s.k === "f" ? "f" : "n");
  const clsOf = k => (k === "w" ? "w" : k === "d" ? "d" : "work");
  const asKind = t => (t === "w" || t === "d" || t === "f" ? t : "n");
  const nz = v => { const x = +v; return isFinite(x) ? x : 0; };
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
  const roundTo = (v, step) => { const s = step > 0 ? step : 2.5; return Math.max(0, Math.round(Math.round(v / s) * s * 100) / 100); };

  // lignes de départ : le programme (plan série par série, sinon le nombre de séries) sinon la dernière fois, sinon 3 normales
  function defaultKinds(planK, planN, last) {
    const lastK = (last || []).map(kindOf), n = planN && planN > 0 ? Math.round(planN) : 0;
    if (planK && planK.length) {
      const K = planK.map(asKind), W = K.filter(k => k === "w"), body = K.filter(k => k !== "w");
      const want = n || body.length, out = body.slice(0, want); while (out.length < want) out.push("n");
      return [...W, ...out];
    }
    if (n) return [...lastK.filter(k => k === "w"), ...Array(n).fill("n")];
    return lastK.length ? lastK : ["n", "n", "n"];
  }
  // lignes pas encore validées : celles enregistrées (pend), sinon les lignes de départ moins les séries déjà notées (par classe) ;
  // un échauffement pas fait disparaît dès qu'une série de travail est notée
  function pendingOf(pend, kinds, logged) {
    if (Array.isArray(pend)) return pend.map(p => Object.assign({}, p, { k: asKind(p.k) }));
    const used = { w: 0, work: 0, d: 0 }; logged.forEach(s => { used[clsOf(kindOf(s))]++; });
    const anyWork = logged.some(s => !s.wu), out = [];
    kinds.forEach(k => { const c = clsOf(k); if (used[c] > 0) { used[c]--; return; } if (k === "w" && anyWork) return; out.push({ k }); });
    return out;
  }
  function byCls(sets) { const o = { w: [], work: [], d: [] }; (sets || []).forEach(s => o[clsOf(kindOf(s))].push(s)); return o; }
  const EQ_IN = { barre: "avec la barre", halteres: "en haltères", machine: "à la machine", poulie: "à la poulie", corps: "au poids du corps" };
  const CONV = {
    "barre>halteres": 0.4, "halteres>barre": 2.5, "barre>machine": 1, "machine>barre": 1, "halteres>machine": 2, "machine>halteres": 0.5,
    "barre>poulie": 0.7, "poulie>barre": 1.4, "halteres>poulie": 1.6, "poulie>halteres": 0.6, "machine>poulie": 0.7, "poulie>machine": 1.4,
  };
  function convFactor(from, to) { if (!from || !to) return null; if (from === to) return 1; const f = CONV[`${from}>${to}`]; return f == null ? null : f; }
  // pas de −/+ du pavé : selon le matériel (barre : 2 × le plus petit disque s'il est réglé), sinon le réglage « incrément » (2,5 kg)
  function stepFor(eq, inc, plateMin) {
    if (eq === "barre" && plateMin && plateMin > 0) return Math.round(2 * plateMin * 100) / 100;
    if (eq === "halteres") return 2; if (eq === "machine") return 5;
    return inc > 0 ? inc : 2.5;
  }
  const W_RAMP = [[0.5, 10], [0.7, 6], [0.85, 3]]; // échauffement sans « dernière fois » : 50 % × 10, 70 % × 6, 85 % × 3
  const valsOf = s => ({ w: nz(s.w), r: nz(s.r), sec: s.sec != null ? nz(s.sec) : null, km: s.km != null ? nz(s.km) : null });

  // le tableau complet : séries validées d'abord (dans l'ordre noté), puis les lignes à faire
  function buildRows(x) {
    const { sets, mt, rr, step } = x, lo = rr[0], hi = rr[1];
    const pend = pendingOf(x.pend, defaultKinds(x.planK, x.planN, x.prev), sets);
    const P = byCls(x.prev), cnt = { w: 0, work: 0, d: 0 };
    const sibW = x.prev ? [] : byCls(x.sib && x.sib.sets).work, f = x.sib ? convFactor(x.sib.eq, x.eq) : null;
    const rows = [];
    const head = kind => { const cls = clsOf(kind), rank = cnt[cls]++; const pv = P[cls][rank]; return { kind, cls, rank, prev: pv == null ? null : pv,
      label: kind === "w" ? "W" : kind === "d" ? "D" : kind === "f" ? "F" : String(rank + 1) }; };
    // valeurs grises d'une ligne à faire : charge conseillée, sinon la dernière fois, sinon l'autre variante convertie, sinon la ligne du dessus
    const grey = (h, p, above) => {
      if (p.cp && above) return Object.assign({}, above);
      const pv = h.prev ? valsOf(h.prev) : null;
      if (mt === "time") return { w: 0, r: 0, sec: (pv && pv.sec) || (above && above.sec) || 30, km: null };
      if (mt === "dist") return { w: 0, r: 0, km: (pv && pv.km) || (above && above.km) || 1, sec: (pv && pv.sec) || (above && above.sec) || 600 };
      const repsNext = r0 => (r0 ? (mt === "r" ? Math.max(r0 + 1, lo) : clamp(r0 + 1, lo, hi)) : null);
      if (h.cls === "w") {
        if (pv) return { w: pv.w, r: pv.r };
        const s0 = x.sug && x.sug.w, w0 = byCls(x.prev).work[0], top = s0 != null ? s0 : w0 && w0.w != null ? w0.w : null, kr = W_RAMP[Math.min(h.rank, 2)];
        return { w: mt === "r" ? 0 : top ? roundTo(nz(top) * kr[0], step) : null, r: kr[1] };
      }
      if (h.cls === "d") {
        if (pv) return { w: pv.w, r: pv.r };
        return above ? { w: mt === "r" ? 0 : above.w != null ? roundTo(above.w * 0.75, step) : null, r: above.r } : { w: null, r: null };
      }
      // série de travail
      const sw = sibW[h.rank] != null ? sibW[h.rank] : sibW[sibW.length - 1];
      const conv = sw && f != null && mt === "wr" ? roundTo(nz(sw.w) * f, step) : null;
      const sugW = mt === "wr" && x.sug && x.sug.w != null ? x.sug.w : null;
      const w = mt === "r" ? 0 : sugW != null ? sugW : pv && pv.w != null ? pv.w : conv != null ? conv : above && above.w != null ? above.w : null;
      const r = mt !== "r" && x.sug && x.sug.up ? lo : pv ? repsNext(pv.r) : sw ? clamp(nz(sw.r), lo, hi) : above && above.r != null ? above.r : hi;
      return { w, r };
    };
    sets.forEach((s, idx) => { const h = head(kindOf(s)); const g = h.cls !== "w" && h.prev && typeof setCmp === "function" ? setCmp(s, h.prev, mt, x.bw || 75) : null;
      rows.push(Object.assign({}, h, { logged: true, idx, vals: valsOf(s), rir: s.rir == null ? null : s.rir, typed: { w: true, r: true, sec: true, km: true }, up: g === 1 })); });
    pend.forEach((p, idx) => {
      const h = head(p.k), last = rows[rows.length - 1], above = last ? last.vals : null;
      const g = grey(h, p, above), typed = { w: p.w != null, r: p.r != null, sec: p.sec != null, km: p.km != null };
      rows.push(Object.assign({}, h, { logged: false, idx, typed, up: false, rir: p.rir == null ? null : p.rir,
        vals: { w: typed.w ? nz(p.w) : g.w, r: typed.r ? nz(p.r) : g.r, sec: typed.sec ? nz(p.sec) : g.sec == null ? null : g.sec, km: typed.km ? nz(p.km) : g.km == null ? null : g.km } }));
    });
    return rows;
  }
  // une ligne peut-elle être validée telle quelle ? (jamais « 0 kg × 8 » inventé : sans charge connue, il faut la taper)
  function canLog(v, mt) {
    if (mt === "time") return nz(v.sec) > 0;
    if (mt === "dist") return nz(v.km) > 0;
    if (!(nz(v.r) > 0)) return false;
    return mt === "r" || mt === "lest" || mt === "assist" ? true : v.w != null;
  }
  // une ligne à faire telle qu'enregistrée (seulement ce qui a été tapé ; le gris est recalculé)
  function toPend(r) {
    const p = { k: r.kind };
    if (r.typed.w && r.vals.w != null) p.w = r.vals.w; if (r.typed.r && r.vals.r != null) p.r = r.vals.r;
    if (r.typed.sec && r.vals.sec != null) p.sec = r.vals.sec; if (r.typed.km && r.vals.km != null) p.km = r.vals.km;
    if (r.rir != null) p.rir = r.rir;
    return p;
  }
  // ✓ sur une ligne à faire : la série à noter et les lignes qui restent ; une série de travail notée efface les échauffements
  // pas faits placés AVANT elle (sautés)
  function afterLog(rows, at) {
    const row = rows[at], todo = rows.filter(r => !r.logged), pos = todo.indexOf(row);
    const set = { w: nz(row.vals.w), r: nz(row.vals.r), wu: row.kind === "w" };
    if (row.vals.sec != null && row.vals.sec > 0) set.sec = row.vals.sec; if (row.vals.km != null && row.vals.km > 0) set.km = row.vals.km;
    if (row.kind === "d" || row.kind === "f") set.k = row.kind;
    if (row.kind !== "w" && row.rir != null) set.rir = row.rir;
    const keep = todo.filter((r, k) => k !== pos && !(row.kind !== "w" && r.kind === "w" && k < pos));
    return { set, pend: keep.map(toPend) };
  }
  const pendOf = rows => rows.filter(r => !r.logged).map(toPend);
  // « + Ajouter une série » : une ligne normale (drop set après un drop set) qui reprend en gris la ligne du dessus
  function addRow(rows) { const last = rows[rows.length - 1]; return [...pendOf(rows), { k: last && last.kind === "d" ? "d" : "n", cp: true }]; }
  // retirer une ligne à faire (glisser à gauche) : les suivantes remontent et se recomparent
  function removePending(rows, at) { return rows.filter((r, k) => !r.logged && k !== at).map(toPend); }
  function setKindPending(rows, at, k) { return rows.filter(r => !r.logged).map(r => (r === rows[at] ? Object.assign({}, toPend(r), { k }) : toPend(r))); }
  // taper une valeur dans une ligne à faire : elle devient noire (les autres cases restent grises)
  function typePending(rows, at, field, v) {
    return rows.filter(r => !r.logged).map(r => { if (r !== rows[at]) return toPend(r); const p = toPend(r); if (v == null) delete p[field]; else p[field] = v; return p; });
  }
  // séries pas faites : lignes à faire hors échauffement
  const missing = rows => rows.filter(r => !r.logged && r.kind !== "w").length;
  // « La dernière fois : 2 séries de plus · 85 × 7 · 85 × 6 »
  function moreLastTime(rows, prev, fmt) {
    if (!prev || !prev.length) return null;
    const P = byCls(prev), have = { w: 0, work: 0, d: 0 }; rows.forEach(r => { have[r.cls]++; });
    const extra = [...P.work.slice(have.work).map(s => fmt(s)), ...P.d.slice(have.d).map(s => `D ${fmt(s)}`)];
    if (!extra.length) return null;
    return `La dernière fois : ${extra.length} série${extra.length > 1 ? "s" : ""} de plus · ${extra.join(" · ")}`;
  }
  // « 1re fois en haltères · avec la barre, la dernière fois : 85 × 8 · 85 × 8 »
  function variantLine(sib, eq, prev, fmt) {
    if (!sib || (prev && prev.length)) return null;
    const sets = byCls(sib.sets).work; if (!sets.length) return null;
    const now = eq && EQ_IN[eq] ? `1re fois ${EQ_IN[eq]}` : "1re fois avec cette variante";
    const was = sib.eq && EQ_IN[sib.eq] && sib.eq !== eq ? EQ_IN[sib.eq] : `en ${sib.name}`;
    return `${now} · ${was}, la dernière fois : ${sets.map(fmt).join(" · ")}`;
  }
  // bandeau Durée · Volume · Séries : séries de travail notées (échauffements hors volume), drop sets compris
  function liveTotals(exs) {
    let vol = 0, n = 0;
    exs.forEach(e => (e.sets || []).forEach(s => { if (s.wu) return; if (!(nz(s.r) > 0 || nz(s.sec) > 0 || nz(s.km) > 0)) return; n++;
      if ((e.mt == null ? "wr" : e.mt) === "wr") vol += nz(s.w) * nz(s.r); }));
    return { vol: Math.round(vol), n };
  }

  // ---------- pavé (pad.ts) ----------
  const INT_FIELDS = ["r", "sec"], MAXLEN = 6;
  function padKey(st, key, field) {
    const int = INT_FIELDS.includes(field), dec = 2;
    if (key === "⌫") return st.fresh ? { text: "", fresh: false } : { text: st.text.slice(0, -1), fresh: false };
    if (key === ",") {
      if (int) return st;
      if (st.fresh || st.text === "") return { text: "0,", fresh: false };
      return st.text.includes(",") ? st : { text: st.text + ",", fresh: false };
    }
    if (!/^[0-9]$/.test(key)) return st;
    if (st.fresh) return { text: key, fresh: false };
    const t = st.text === "0" ? key : st.text + key, parts = t.split(",");
    if (parts[1] != null && parts[1].length > dec) return st;
    if (t.replace(",", "").length > MAXLEN) return st;
    return { text: t, fresh: false };
  }
  function padNum(text) {
    if (text === "" || text === "0,") return text === "0," ? 0 : null;
    const v = parseFloat(text.replace(",", ".")); return isFinite(v) ? v : null;
  }
  const fmtNum = v => (v == null ? "" : String(Math.round(v * 100) / 100).replace(".", ","));
  function stepBy(v, step, dir) { return Math.max(0, Math.round(((v == null ? 0 : v) + dir * step) * 100) / 100); }
  const stepLabel = (step, dir) => `${dir < 0 ? "−" : "+"} ${fmtNum(step)}`;
  function nextCell(fields, rows, at) {
    const f = fields.indexOf(at.field);
    if (f >= 0 && f < fields.length - 1) return { row: at.row, field: fields[f + 1] };
    const k = rows.indexOf(at.row); return k >= 0 && k < rows.length - 1 ? { row: rows[k + 1], field: fields[0] } : null;
  }

  // ---------- records pendant la séance (records-live.ts) ----------
  const bs = s => { const o = { w: nz(s.w), r: nz(s.r), d: s.d == null ? null : s.d }; if (nz(s.sec) > 0) o.sec = nz(s.sec); if (nz(s.km) > 0) o.km = nz(s.km); return o; };
  // meilleures séries par type (à égalité : la plus ancienne, celle qui tenait le record)
  function bestsOf(sets, since) {
    const b = { n: 0, charge: null, reps: null, volume: null, aid: null, time: null, dist: null };
    (sets || []).forEach(s => {
      if (since != null && !(nz(s.d) >= since)) return;
      const w = nz(s.w), r = nz(s.r), sec = nz(s.sec), km = nz(s.km);
      if (r > 0) { b.n++;
        if (!b.charge || w > b.charge.w || (w === b.charge.w && r > b.charge.r)) b.charge = bs(s);
        if (!b.reps || r > b.reps.r || (r === b.reps.r && w > b.reps.w)) b.reps = bs(s);
        if (!b.volume || w * r > b.volume.w * b.volume.r) b.volume = bs(s);
        if (!b.aid || w < b.aid.w) b.aid = bs(s); }
      if (sec > 0 && (!b.time || sec > nz(b.time.sec))) b.time = bs(s);
      if (km > 0 && (!b.dist || km > nz(b.dist.km))) b.dist = bs(s);
    });
    return b;
  }
  function priorOf(b) {
    if (!b || (!b.n && !b.time && !b.dist)) return null;
    return { nR: b.n, maxW: b.charge ? b.charge.w : 0, maxR: b.reps ? b.reps.r : 0, maxVol: b.volume ? b.volume.w * b.volume.r : 0, minAid: b.aid ? b.aid.w : null,
      maxSec: nz(b.time && b.time.sec), maxKm: nz(b.dist && b.dist.km) };
  }
  const SLOT = { charge: "charge", one: "charge", reps: "reps", volume: "volume", aid: "aid", time: "time", dist: "dist" };
  const better = (k, a, b) => k === "charge" || k === "one" ? a.w > b.w || (a.w === b.w && a.r > b.r) : k === "reps" ? a.r > b.r || (a.r === b.r && a.w > b.w)
    : k === "volume" ? a.w * a.r > b.w * b.r : k === "aid" ? a.w < b.w : k === "time" ? nz(a.sec) > nz(b.sec) : nz(a.km) > nz(b.km);
  // « avant » d'un record : la meilleure série de ce type avant celle-ci (séances d'avant ou plus tôt aujourd'hui)
  function recordBefore(k, hist, todayBefore) {
    const t = bestsOf(todayBefore.filter(s => nz(s.r) > 0 || nz(s.sec) > 0 || nz(s.km) > 0))[SLOT[k]], h = hist ? hist[SLOT[k]] : null;
    if (t && h) return better(k, t, h) ? t : h; return t || h || null;
  }
  // record de chaque série validée de la carte (🏆 à la place du numéro)
  function rowRecords(ex) {
    const prior = priorOf(ex.best && ex.best.all), mt = ex.mt == null ? "wr" : ex.mt, today = [...(ex.dayOther || [])];
    return ex.sets.map(s => { const counts = !s.wu || !!ex.wuStats; const k = counts && prior ? recordKindLive(s, prior, today, mt) : null; if (counts) today.push(s); return k; });
  }
  // « Records du jour » (fin de séance) : un par exercice et par type ; 🥇 tous les temps, sinon 🥈 meilleur de l'année
  function dayRecords(exs) {
    const out = [];
    exs.forEach(ex => {
      const mt = ex.mt == null ? "wr" : ex.mt, all = priorOf(ex.best && ex.best.all), yr = priorOf(ex.best && ex.best.year), today = [...(ex.dayOther || [])], got = new Map();
      ex.sets.forEach(s => {
        const counts = !s.wu || !!ex.wuStats; if (!counts) return;
        const g = all ? recordKindLive(s, all, today, mt) : null, y = !g && yr ? recordKindLive(s, yr, today, mt) : null, k = g || y;
        if (k) { const medal = g ? "gold" : "silver", old = got.get(k);
          if (!old || (medal === "gold" && old.medal === "silver") || (medal === old.medal && better(k, bs(s), old.after)))
            got.set(k, { ex: ex.id, name: ex.name, kind: k, label: recordLabel(k, s), medal, before: recordBefore(k, medal === "gold" ? ex.best && ex.best.all : ex.best && ex.best.year, ex.dayOther || []), after: bs(s), mt }); }
        today.push(s);
      });
      out.push(...got.values());
    });
    return out.sort((a, b) => (a.medal === b.medal ? 0 : a.medal === "gold" ? -1 : 1));
  }
  const num = v => String(Math.round(v * 100) / 100).replace(".", ",");
  function recSet(s, mt) {
    mt = mt || "wr"; const w = nz(s.w), r = nz(s.r);
    if (mt === "time") return `${nz(s.sec)} s`; if (mt === "dist") return `${num(nz(s.km))} km`;
    if (mt === "r") return `${r} reps`; if (mt === "lest") return `+${num(w)} × ${r}`; if (mt === "assist") return w > 0 ? `aide ${num(w)} × ${r}` : `${r} reps sans aide`;
    return `${num(w)} × ${r}`;
  }
  const REC_WHY = {
    charge: "la charge la plus lourde jamais soulevée sur cet exercice", one: "ta charge la plus lourde, faite en 1 rep (vrai 1RM, pas estimé)",
    reps: "le plus de reps en une série, toutes charges confondues", volume: "le plus de kg × reps en une seule série",
    aid: "le moins d’aide jamais utilisée", time: "la durée la plus longue", dist: "la plus longue distance",
  };
  function recGap(k, before, after) {
    if (!before) return "";
    const d = (v, u) => `${v > 0 ? "+" : "−"}${num(Math.abs(v))}${u}`;
    if (k === "charge" || k === "one") return d(nz(after.w) - before.w, " kg");
    if (k === "reps") return d(nz(after.r) - before.r, " rep" + (Math.abs(nz(after.r) - before.r) > 1 ? "s" : ""));
    if (k === "volume") return d(nz(after.w) * nz(after.r) - before.w * before.r, " kg de volume");
    if (k === "aid") return `${num(before.w - nz(after.w))} kg d’aide en moins`;
    if (k === "time") return d(nz(after.sec) - nz(before.sec), " s");
    return d(nz(after.km) - nz(before.km), " km");
  }
  const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  const shortDate = d => { if (d == null) return "aujourd’hui"; const x = new Date(d); return `${x.getDate()} ${MOIS[x.getMonth()]}`; };
  const recLine = (before, after, mt) => (before ? `${recSet(before, mt)} (${shortDate(before.d)}) → ${recSet(after, mt)}` : recSet(after, mt));

  return { kindOf, clsOf, defaultKinds, pendingOf, byCls, EQ_IN, convFactor, stepFor, roundTo, buildRows, canLog, afterLog, toPend, pendOf, addRow, removePending,
    setKindPending, typePending, missing, moreLastTime, variantLine, liveTotals,
    INT_FIELDS, padKey, padNum, fmtNum, stepBy, stepLabel, nextCell,
    bestsOf, priorOf, recordBefore, rowRecords, dayRecords, recSet, REC_WHY, recGap, shortDate, recLine };
})();
