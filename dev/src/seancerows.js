// ===================== SÉANCE WEB PAREILLE QUE L'IPHONE (17/12) : règles pures du tableau et du pavé =====================
// Copie JavaScript, sans changement de règle, de l'app iPhone (le modèle) :
//  · mobile/src/data/seance-rows.ts (tableau SÉRIE | PRÉCÉDENT | KG | RÉPS | ✓, lignes à faire, valeurs grises) ;
//  · mobile/src/data/pad.ts (pavé numérique maison) ; goalTag de mobile/src/data/seance-extra.ts.
// Ne pas changer une règle d'un seul côté : le test dev/testseanceweb.py compare les deux copies sur les mêmes cas.
// Données : rien de nouveau. Série notée + « k » facultatif ('d' drop set, 'f' à l'échec) ; w.ex[i].pend = lignes pas encore
// validées (écrit par l'app iPhone depuis le 06/12, retiré à la fin de la séance). Tout est rangé dans un seul nom global (SVR).
const SVR = (() => {
  const kindOf = s => (s.wu ? "w" : s.k === "d" ? "d" : s.k === "f" ? "f" : "n");
  const clsOf = k => (k === "w" ? "w" : k === "d" ? "d" : "work");
  const asKind = t => (t === "w" || t === "d" || t === "f" ? t : "n");
  const nz = v => { const x = +v; return isFinite(x) ? x : 0; };
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
  const roundTo = (v, step) => { const s = step > 0 ? step : 2.5; return Math.max(0, Math.round(Math.round(v / s) * s * 100) / 100); };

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
  function pendingOf(pend, kinds, logged) {
    if (Array.isArray(pend)) return pend.map(p => Object.assign({}, p, { k: asKind(p.k) }));
    const used = { w: 0, work: 0, d: 0 }; logged.forEach(s => { used[clsOf(kindOf(s))]++; });
    const anyWork = logged.some(s => !s.wu), out = [];
    kinds.forEach(k => { const c = clsOf(k); if (used[c] > 0) { used[c]--; return; } if (k === "w" && anyWork) return; out.push({ k }); });
    return out;
  }
  function byCls(sets) { const o = { w: [], work: [], d: [] }; (sets || []).forEach(s => o[clsOf(kindOf(s))].push(s)); return o; }
  const EQ_IN = { barre: "avec la barre", halteres: "en haltères", machine: "à la machine", poulie: "à la poulie", corps: "au poids du corps" };
  function stepFor(eq, inc, plateMin) {
    if (eq === "barre" && plateMin && plateMin > 0) return Math.round(2 * plateMin * 100) / 100;
    if (eq === "halteres") return 2; if (eq === "machine") return 5;
    return inc > 0 ? inc : 2.5;
  }
  const W_RAMP = [[0.5, 10], [0.7, 6], [0.85, 3]];
  const valsOf = s => ({ w: nz(s.w), r: nz(s.r), sec: s.sec != null ? nz(s.sec) : null, km: s.km != null ? nz(s.km) : null });

  // x : { sets, pend, prev, planK, planN, sug, rr, mt, step, eq, sib, bw, bar, start }
  function buildRows(x) {
    const { sets, mt, rr, step } = x, [lo, hi] = rr;
    const pend = pendingOf(x.pend, defaultKinds(x.planK, x.planN, x.prev), sets);
    const P = byCls(x.prev), cnt = { w: 0, work: 0, d: 0 };
    const sibW = x.prev ? [] : byCls(x.sib && x.sib.sets).work;
    const hasStart = mt === "wr" && x.start != null && x.start > 0, st = hasStart && !sets.some(z => clsOf(kindOf(z)) === "work") ? x.start : null;
    const rows = [];
    const head = kind => { const cls = clsOf(kind), rank = cnt[cls]++; return { kind, cls, rank, prev: P[cls][rank] ?? null,
      label: kind === "w" ? "W" : kind === "d" ? "D" : kind === "f" ? "F" : String(rank + 1) }; };
    sets.forEach((s, idx) => { const h = head(kindOf(s)); const g = h.cls !== "w" && h.prev ? setCmp(s, h.prev, mt, x.bw || 75) : null;
      rows.push(Object.assign({}, h, { logged: true, idx, vals: valsOf(s), rir: s.rir ?? null, typed: { w: true, r: true, sec: true, km: true }, up: g === 1, cmp: g })); });
    pend.forEach((p, idx) => {
      const h = head(p.k), above = rows.length ? rows[rows.length - 1].vals : null;
      const g = grey(h, p, above), typed = { w: p.w != null, r: p.r != null, sec: p.sec != null, km: p.km != null };
      rows.push(Object.assign({}, h, { logged: false, idx, typed, up: false, cmp: null, rir: p.rir ?? null,
        vals: { w: typed.w ? nz(p.w) : g.w, r: typed.r ? nz(p.r) : g.r, sec: typed.sec ? nz(p.sec) : g.sec ?? null, km: typed.km ? nz(p.km) : g.km ?? null } }));
    });
    return rows;
    function grey(h, p, above) {
      if (p.cp && above) return Object.assign({}, above);
      const pv = h.prev ? valsOf(h.prev) : null;
      if (mt === "time") return { w: 0, r: 0, sec: (pv && pv.sec) || (above && above.sec) || 30, km: null };
      if (mt === "dist") return { w: 0, r: 0, km: (pv && pv.km) || (above && above.km) || 1, sec: (pv && pv.sec) || (above && above.sec) || 600 };
      const repsNext = r0 => (r0 ? (mt === "r" ? Math.max(r0 + 1, lo) : clamp(r0 + 1, lo, hi)) : null);
      if (h.cls === "w") {
        if (pv) return { w: pv.w, r: pv.r };
        const top = (x.sug && x.sug.w) ?? (byCls(x.prev).work[0] || {}).w ?? st ?? null, [k, r] = W_RAMP[Math.min(h.rank, 2)];
        return { w: mt === "r" ? 0 : top ? Math.max(roundTo(nz(top) * k, step), Math.min(nz(x.bar), nz(top))) : null, r };
      }
      if (h.cls === "d") {
        if (pv) return { w: pv.w, r: pv.r };
        return above ? { w: mt === "r" ? 0 : above.w != null ? roundTo(above.w * 0.75, step) : null, r: above.r } : { w: null, r: null };
      }
      const sw = sibW[h.rank] ?? sibW[sibW.length - 1];
      const w = mt === "r" ? 0 : (mt === "wr" && x.sug && x.sug.w != null ? x.sug.w : null) ?? (pv && pv.w) ?? st ?? (above && above.w) ?? null;
      const r = mt !== "r" && x.sug && x.sug.up ? lo : pv ? repsNext(pv.r) : sw ? clamp(nz(sw.r), lo, hi) : (above && above.r) ?? hi;
      return { w, r };
    }
  }
  function canLog(v, mt) {
    if (mt === "time") return nz(v.sec) > 0;
    if (mt === "dist") return nz(v.km) > 0;
    if (!(nz(v.r) > 0)) return false;
    return mt === "r" || mt === "lest" || mt === "assist" ? true : v.w != null;
  }
  // faute de frappe (décision 7 du 18/12, seance-rows.ts bigAsk / bigMsg) : « C'est bon ? » seulement pour un chiffre énorme (V301)
  const BIG = { w: [1.5, 10, 500], r: [2, 10, 100], sec: [3, 60, 3600], km: [3, 5, 100] };
  function bigAsk(v, mt, p) {
    const reps = !!p && p.nR > 0, L = [];
    if (mt === "wr" || mt === "lest" || mt === "assist") L.push(["w", nz(v.w), reps ? p.maxW : 0]);
    if (mt !== "time" && mt !== "dist") L.push(["r", nz(v.r), reps ? p.maxR : 0]);
    if (mt === "dist") L.push(["km", nz(v.km), p ? nz(p.maxKm) : 0]);
    if (mt === "time" || mt === "dist") L.push(["sec", nz(v.sec), p ? nz(p.maxSec) : 0]);
    for (const [f, x, h] of L) { const [k, gap, cap] = BIG[f];
      if (x > 0 && (h > 0 ? x > h * k && x - h >= gap : x > cap)) return { f, v: x, h: h > 0 ? h : null }; }
    return null;
  }
  const bigTxt = (f, x) => { if (f === "sec") { const s = Math.round(x); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }
    const n = String(Math.round(x * 100) / 100).replace(".", ","); return f === "w" ? `${n} kg` : f === "km" ? `${n} km` : `${n} reps`; };
  const bigMsg = a => (a.h != null ? `${bigTxt(a.f, a.v)} : beaucoup plus que d'habitude (au plus ${bigTxt(a.f, a.h)}).` : `${bigTxt(a.f, a.v)} : c'est énorme pour une première fois.`);
  function toPend(r) {
    const p = { k: r.kind };
    if (r.typed.w && r.vals.w != null) p.w = r.vals.w; if (r.typed.r && r.vals.r != null) p.r = r.vals.r;
    if (r.typed.sec && r.vals.sec != null) p.sec = r.vals.sec; if (r.typed.km && r.vals.km != null) p.km = r.vals.km;
    if (r.rir != null) p.rir = r.rir;
    return p;
  }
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
  function addRow(rows) { const last = rows[rows.length - 1]; return [...pendOf(rows), { k: last && last.kind === "d" ? "d" : "n", cp: true }]; }
  function removePending(rows, at) { return rows.filter((r, k) => !r.logged && k !== at).map(toPend); }
  function setKindPending(rows, at, k) { return rows.filter(r => !r.logged).map(r => (r === rows[at] ? Object.assign(toPend(r), { k }) : toPend(r))); }
  function typePending(rows, at, field, v) {
    return rows.filter(r => !r.logged).map(r => { if (r !== rows[at]) return toPend(r); const p = toPend(r); if (v == null) delete p[field]; else p[field] = v; return p; });
  }
  const missing = rows => rows.filter(r => !r.logged && r.kind !== "w").length;
  function moreLastTime(rows, prev, fmt) {
    if (!prev || !prev.length) return null;
    const P = byCls(prev), have = { w: 0, work: 0, d: 0 }; rows.forEach(r => { have[r.cls]++; });
    const extra = [...P.work.slice(have.work).map(s => fmt(s)), ...P.d.slice(have.d).map(s => `D ${fmt(s)}`)];
    if (!extra.length) return null;
    return `La dernière fois : ${extra.length} série${extra.length > 1 ? "s" : ""} de plus · ${extra.join(" · ")}`;
  }
  function startLine(start, mt, sets, prev) {
    if (mt !== "wr" || !start || !(start > 0) || (prev && prev.length) || (sets || []).some(z => clsOf(kindOf(z)) === "work")) return null;
    return `Départ : environ ${String(Math.round(start * 100) / 100).replace(".", ",")} kg · change-le si besoin`;
  }
  function variantLine(sib, eq, prev, fmt) {
    if (!sib || (prev && prev.length)) return null;
    const sets = byCls(sib.sets).work; if (!sets.length) return null;
    const now = eq && EQ_IN[eq] ? `1re fois ${EQ_IN[eq]}` : "1re fois avec cette variante";
    const was = sib.eq && EQ_IN[sib.eq] && sib.eq !== eq ? EQ_IN[sib.eq] : `en ${sib.name}`;
    return `${now} · ${was}, la dernière fois : ${sets.map(fmt).join(" · ")}`;
  }
  function liveTotals(exs) {
    let vol = 0, n = 0;
    exs.forEach(e => (e.sets || []).forEach(s => { if (s.wu) return; if (!(nz(s.r) > 0 || nz(s.sec) > 0 || nz(s.km) > 0)) return; n++;
      if ((e.mt || "wr") === "wr") vol += nz(s.w) * nz(s.r); }));
    return { vol: Math.round(vol), n };
  }
  // seance-extra.ts : « série 2 : dégressive 10-12 » seulement si la série prévue diffère
  function nextGoal(hint, sets) {
    if (!hint) return null;
    const [tot, ...rest] = hint.split(" · "), n = sets.filter(z => !z.wu).length + 1, max = parseInt(tot.replace("/", ""), 10);
    if (max && n > max) return null;
    return [`Série ${n}${max ? ` sur ${max}` : ""}`, ...(max ? rest : [tot, ...rest])].filter(Boolean).join(" · ");
  }
  function goalTag(hint, sets) {
    if (!nextGoal(hint, sets)) return null;
    const p = hint.split(" · ").find(x => /^dégressive|reps$/.test(x));
    return p ? `série ${sets.filter(z => !z.wu).length + 1} : ${p}` : null;
  }

  // ---------- pavé (pad.ts) ----------
  const INT_FIELDS = ["r", "sec"], MAXLEN = 6;
  function padKey(st, key, field) {
    if (field === "min") return padTime(st, key);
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
  const autoTime = d => (d.length < 3 || (d.length === 3 && +d.slice(-2) > 59) ? d : `${d.slice(0, -2)}:${d.slice(-2)}`);
  function padTime(st, key) {
    const t = st.fresh ? "" : st.text, man = !st.fresh && !!st.man, d = t.replace(":", "");
    const auto = x => ({ text: autoTime(x), fresh: false });
    if (key === "⌫") return man && !t.endsWith(":") ? { text: t.slice(0, -1), fresh: false, man } : auto(man ? d : d.slice(0, -1));
    if (key === ",") return man || d.length > 3 ? st : { text: `${d || "0"}:`, fresh: false, man: true };
    if (!/^[0-9]$/.test(key)) return st;
    if (man) { const sec = t.split(":")[1]; return sec.length >= 2 || (sec === "" && +key > 5) ? st : { text: t + key, fresh: false, man }; }
    const n = d + key; return n.length > 5 || (n.length > 3 && +n.slice(-2) > 59) ? st : auto(n);
  }
  function parseTime(text) { if (text === "") return null; const [m, sec = ""] = text.split(":"); return (+m || 0) * 60 + (+sec.padEnd(2, "0") || 0); }
  const fmtTime = sec => { if (sec == null) return ""; const v = Math.max(0, Math.round(sec)); return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`; };
  const fmtNum = v => (v == null ? "" : String(Math.round(v * 100) / 100).replace(".", ","));
  function padNum(text) { if (text === "" || text === "0,") return text === "0," ? 0 : null; const v = parseFloat(text.replace(",", ".")); return isFinite(v) ? v : null; }
  const cellTxt = (f, v) => (f === "min" ? fmtTime(v) : fmtNum(v));
  const cellVal = (f, text) => (f === "min" ? parseTime(text) : padNum(text));
  const padStep = (f, kg) => (f === "r" ? 1 : f === "sec" ? 5 : f === "km" ? 0.1 : f === "min" ? 30 : kg);
  const stepBy = (v, step, dir) => Math.max(0, Math.round(((v ?? 0) + dir * step) * 100) / 100);
  const stepLabel = (step, dir) => `${dir < 0 ? "−" : "+"} ${fmtNum(step)}`;
  function nextCell(fields, rows, at) {
    const f = fields.indexOf(at.field);
    if (f >= 0 && f < fields.length - 1) return { row: at.row, field: fields[f + 1] };
    const k = rows.indexOf(at.row); return k >= 0 && k < rows.length - 1 ? { row: rows[k + 1], field: fields[0] } : null;
  }
  // colonnes selon le type de mesure (exercise-block.tsx colsOf)
  function colsOf(mt) {
    if (mt === "r") return [{ f: "r", lab: "RÉPS" }];
    if (mt === "time") return [{ f: "sec", lab: "SEC" }];
    if (mt === "dist") return [{ f: "km", lab: "KM" }, { f: "sec", lab: "TEMPS", pf: "min" }];
    return [{ f: "w", lab: mt === "lest" ? "+KG" : mt === "assist" ? "AIDE" : "KG" }, { f: "r", lab: "RÉPS" }];
  }
  return { kindOf, clsOf, byCls, defaultKinds, pendingOf, stepFor, buildRows, canLog, bigAsk, bigMsg, afterLog, toPend, pendOf, addRow, removePending, setKindPending, typePending,
    missing, moreLastTime, startLine, variantLine, liveTotals, nextGoal, goalTag, padKey, parseTime, fmtTime, fmtNum, padNum, cellTxt, cellVal, padStep, stepBy, stepLabel, nextCell, colsOf, roundTo };
})();
