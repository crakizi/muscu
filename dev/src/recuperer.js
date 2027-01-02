// ===================== RÉCUPÉRER MON HISTORIQUE : RÈGLES (décision de Vuthy du 23/12/2026) =====================
// Importer ses séances d'une autre appli (fichier d'export CSV) ou d'un tableau. Règles pures, sans écran ni données de l'app :
// testées par dev/testimport.py (dans la page) et par mobile/src/data/import-histo.test.ts (Node, mêmes fichiers d'exemple).
// Écrans : recupvue.js. Fichiers d'exemple : dev/exemples-import/.
//  · on lit le fichier (UTF-8, UTF-16 ou ancien codage Windows), on trouve le séparateur (« , » « ; » tabulation) et les guillemets ;
//  · on devine toujours d'abord (Vuthy, 23/12) : forme connue par ses colonnes (lecteurs ci-dessous), sinon colonnes devinées par leur nom puis par
//    leur contenu ; date + exercice + un chiffre trouvés = droit à l'aperçu ;
//  · « Corriger » (reread) : la personne change une colonne, l'unité ou l'ordre de la date, pour un tableau comme pour une forme connue ;
//  · une ligne = une série ; les séries d'un même début et d'un même nom de séance forment une séance ;
//  · RIEN n'est corrigé en silence : l'unité lue est montrée (avec la question « C'était en lb ? »), les valeurs bizarres sont montrées,
//    les doublons (séance qui commence à moins d'une minute d'une séance déjà là) sont laissés ;
//  · tout est gardé en kg en pleine précision (1 lb = 0,45359237 kg, comme unites.js).
// Les lecteurs portent un nom neutre (la forme du fichier) ; la liste des applis montrée à la personne est dans recupvue.js.
var IMP = (() => {
  const LB = 0.45359237;
  // ---------- 1. octets → texte ----------
  // UTF-8 (avec ou sans BOM), UTF-16 (BOM), sinon l'ancien codage Windows (cp1252) : jamais de lettres cassées comme « DÃ©veloppÃ© »
  const CP = { 128: 8364, 130: 8218, 131: 402, 132: 8222, 133: 8230, 134: 8224, 135: 8225, 136: 710, 137: 8240, 138: 352, 139: 8249, 140: 338, 142: 381,
    145: 8216, 146: 8217, 147: 8220, 148: 8221, 149: 8226, 150: 8211, 151: 8212, 152: 732, 153: 8482, 154: 353, 155: 8250, 156: 339, 158: 382, 159: 376 };
  function utf8(b, i0) {
    let s = "", i = i0;
    while (i < b.length) {
      const c = b[i];
      if (c < 0x80) { s += String.fromCharCode(c); i++; continue; }
      const n = c >= 0xc2 && c <= 0xdf ? 1 : c >= 0xe0 && c <= 0xef ? 2 : c >= 0xf0 && c <= 0xf4 ? 3 : -1;
      if (n < 0 || i + n >= b.length) return null;
      let cp = c & (n === 1 ? 0x1f : n === 2 ? 0x0f : 0x07);
      for (let k = 1; k <= n; k++) { const d = b[i + k]; if (d === undefined || (d & 0xc0) !== 0x80) return null; cp = (cp << 6) | (d & 0x3f); }
      if ((n === 2 && cp < 0x800) || (n === 3 && (cp < 0x10000 || cp > 0x10ffff)) || (cp >= 0xd800 && cp <= 0xdfff)) return null;
      s += String.fromCodePoint(cp); i += n + 1;
    }
    return s;
  }
  function utf16(b, i0, le) { let s = ""; for (let i = i0; i + 1 < b.length; i += 2) s += String.fromCharCode(le ? b[i] | (b[i + 1] << 8) : (b[i] << 8) | b[i + 1]); return s; }
  function decode(bytes) {
    const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
    if (b[0] === 0xff && b[1] === 0xfe) return utf16(b, 2, true);
    if (b[0] === 0xfe && b[1] === 0xff) return utf16(b, 2, false);
    const bom = b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf ? 3 : 0, u = utf8(b, bom);
    if (u != null) return u;
    let s = ""; for (let i = 0; i < b.length; i++) s += String.fromCharCode(CP[b[i]] || b[i]); return s;
  }
  // ---------- 2. texte → lignes et colonnes ----------
  function sepOf(text) {
    const line = String(text).split(/\r?\n/).find(l => l.trim()) || ""; const n = { ",": 0, ";": 0, "\t": 0 }; let q = false;
    for (const c of line) { if (c === '"') q = !q; else if (!q && c in n) n[c]++; }
    return n["\t"] > n[";"] && n["\t"] > n[","] ? "\t" : n[";"] > n[","] ? ";" : ",";
  }
  function parseCSV(text) {
    const t = String(text || "").replace(/^\uFEFF/, ""), sep = sepOf(t), rows = []; let row = [], cell = "", q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
      if (c === '"' && cell.trim() === "") { q = true; cell = ""; }
      else if (c === sep) { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
      else cell += c;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows.map(r => r.map(x => x.trim())).filter(r => r.some(x => x !== ""));
  }
  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").replace(/[^a-z0-9]+/g, " ").trim();
  // ---------- 3. nombres, durées, dates ----------
  // « 80 » « 80,5 » « 80.5 » « 1 234,5 » « 80 kg » → nombre ; vide ou illisible → null
  function num(v) {
    let s = String(v ?? "").trim().replace(/[\s\u00a0\u202f]/g, "").replace(/(kg|kgs|lbs?|km|mi|s|sec|reps?)$/i, ""); if (!s) return null;
    if (/^-?\d{1,3}(\.\d{3})+,\d+$/.test(s)) s = s.replace(/\./g, "").replace(",", "."); // 1.234,5
    else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, ""); // 1,234.5
    else s = s.replace(",", ".");
    const x = Number(s); return isFinite(x) ? x : null;
  }
  // durée → secondes : « 44m » « 1h 5m » « 1h05 » « 45:30 » « 1:02:03 » « 3600 » (nombre seul : secondes, sauf `min` = minutes)
  function dur(v, min) {
    const s = String(v ?? "").trim().toLowerCase(); if (!s) return null;
    if (/^\d+(\.\d+)?$/.test(s)) return min ? +s * 60 : +s;
    let m = s.match(/^(\d+):(\d{2})(?::(\d{2}))?$/); if (m) return m[3] != null ? +m[1] * 3600 + +m[2] * 60 + +m[3] : min ? +m[1] * 3600 + +m[2] * 60 : +m[1] * 60 + +m[2];
    let t = 0, ok = false; const re = /(\d+(?:[.,]\d+)?)\s*(h|hr|hrs|hours?|heures?|min|mins|minutes?|m|s|sec|secs|seconds?|secondes?)\b/g;
    while ((m = re.exec(s))) { ok = true; const x = +m[1].replace(",", "."), u = m[2][0]; t += u === "h" ? x * 3600 : u === "m" ? x * 60 : x; }
    if (!ok && (m = s.match(/^(\d+)\s*h\s*(\d{1,2})$/))) return +m[1] * 3600 + +m[2] * 60;
    return ok ? Math.round(t) : null;
  }
  const MOIS = { jan: 0, janv: 0, ene: 0, enero: 0, feb: 1, fev: 1, fevr: 1, febr: 1, mar: 2, mars: 2, marz: 2, apr: 3, avr: 3, avril: 3, abr: 3, abril: 3, may: 4, mai: 4, mayo: 4,
    jun: 5, juin: 5, junio: 5, jul: 6, juil: 6, juillet: 6, julio: 6, aug: 7, aou: 7, aout: 7, ago: 7, agosto: 7, sep: 8, sept: 8, set: 8, septembre: 8, septiembre: 8, oct: 9, octobre: 9, octubre: 9,
    nov: 10, novembre: 10, noviembre: 10, dec: 11, decembre: 11, dic: 11, diciembre: 11 };
  const monthOf = w => { w = norm(w); if (w in MOIS) return MOIS[w]; const k = Object.keys(MOIS).find(x => x.length >= 3 && w.startsWith(x)); return k != null ? MOIS[k] : null; };
  const hm = (h, ap) => (ap === "pm" && h < 12 ? h + 12 : ap === "am" && h === 12 ? 0 : h);
  // « 2023-07-30 16:49:28 » « 2023-07-30T16:49:28Z » « 30/07/2023 » « 07/30/2023 6:30 PM » « 15 Dec 2024, 18:30 » « Dec 15, 2024 6:30 PM »
  // → { t (ms, heure locale ; UTC si le texte a un fuseau), time (l'heure était écrite) } ; null si illisible. dayFirst : jj/mm (sinon mm/jj)
  function date(v, dayFirst) {
    const s = String(v ?? "").trim(); if (!s) return null; let m;
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?)?\s*(Z|[+-]\d{2}:?\d{2})?$/i))) {
      const [y, mo, d, h, mi, se, z] = [+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0), m[7]];
      if (mo > 11 || d < 1 || d > 31) return null;
      if (z) { const off = z.toUpperCase() === "Z" ? 0 : (z[0] === "-" ? -1 : 1) * (+z.slice(1, 3) * 60 + +z.replace(":", "").slice(3, 5)); return { t: Date.UTC(y, mo, d, h, mi, se) - off * 60000, time: m[4] != null }; }
      return { t: new Date(y, mo, d, h, mi, se).getTime(), time: m[4] != null };
    }
    if ((m = s.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})(?:[ ,T]+(\d{1,2})[:h](\d{2})(?::(\d{2}))?\s*(am|pm)?)?$/i))) {
      let a = +m[1], b = +m[2], y = +m[3]; if (y < 100) y += 2000; const [d, mo] = dayFirst === false ? [b, a] : [a, b];
      if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
      return { t: new Date(y, mo - 1, d, hm(+(m[4] || 0), (m[7] || "").toLowerCase()), +(m[5] || 0), +(m[6] || 0)).getTime(), time: m[4] != null };
    }
    // mois en lettres (anglais, français, espagnol)
    const tm = s.match(/(\d{1,2})[:h](\d{2})(?::(\d{2}))?\s*(am|pm)?/i), rest = (tm ? s.replace(tm[0], " ") : s).replace(/[,.]/g, " ");
    const words = rest.split(/\s+/).filter(Boolean); let d = null, mo = null, y = null;
    for (const w of words) { if (/^\d{4}$/.test(w)) y = +w; else if (/^\d{1,2}(st|nd|rd|th|er)?$/i.test(w)) d = parseInt(w, 10); else if (/^[a-zéû]+$/i.test(w) && mo == null) mo = monthOf(w); }
    if (y == null || mo == null || d == null || d < 1 || d > 31) return null;
    return { t: new Date(y, mo, d, tm ? hm(+tm[1], (tm[4] || "").toLowerCase()) : 0, tm ? +tm[2] : 0, tm && tm[3] ? +tm[3] : 0).getTime(), time: !!tm };
  }
  // jj/mm ou mm/jj : d'après toutes les dates du fichier (un 1er nombre > 12 = jour d'abord ; un 2e > 12 = mois d'abord) ; sinon jour d'abord
  function dayFirstOf(values) {
    let a = false, b = false;
    values.forEach(v => { const m = String(v || "").trim().match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-]\d{2,4}/); if (!m) return; if (+m[1] > 12) a = true; if (+m[2] > 12) b = true; });
    return a || !b;
  }
  // la date d'une colonne : { ex (un exemple en chiffres, si possible un qui se lit dans les deux sens), df (jour d'abord ?) } ; ex null : ordre sans doute (2023-07-30, « 15 Dec 2024 »)
  function dateInfo(values) {
    const N = values.map(v => String(v || "").trim()).map(v => [v, v.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-]\d{2,4}/)]).filter(x => x[1]);
    const amb = N.find(([, m]) => +m[1] <= 12 && +m[2] <= 12 && +m[1] !== +m[2]);
    return { ex: N.length ? (amb || N[0])[0] : null, df: dayFirstOf(values) };
  }
  // ---------- 4. les lecteurs (un par forme de fichier) ----------
  // H : en-tête normalisé → index ; col(...noms) = 1re colonne trouvée
  const head = hdr => { const H = {}; hdr.forEach((h, i) => { const k = norm(h); if (k && !(k in H)) H[k] = i; }); return H; };
  const pick = (H, names) => { for (const n of names) if (n in H) return H[n]; return -1; };
  const has = (H, ...names) => names.every(n => n in H);
  const cellOf = (r, i) => (i >= 0 ? r[i] ?? "" : "");
  const unitOf = v => { const u = norm(v); return /^(lb|lbs|livres?|pounds?|libras?)$/.test(u) ? "lb" : /^(kg|kgs|kilos?|kilogrammes?|kilogramos?)/.test(u) ? "kg" : null; };
  // type de série écrit dans le fichier → { wu, k } (échauffement, dégressive, échec)
  function kindOf(v) {
    const s = norm(v);
    if (/^(w|wu|warm ?up|warmup|echauffement|echauff|calentamiento)$/.test(s)) return { wu: true };
    if (/^(d|drop ?set|dropset|degressive|drop)$/.test(s)) return { k: "d" };
    if (/^(f|failure|echec|al fallo|fallo)$/.test(s)) return { k: "f" };
    return {};
  }
  const READERS = [
    { // séries par ligne, colonnes « Date · Workout Name · Exercise Name · Set Order · Weight · Reps… » (deux versions : « , » ou « ; », avec ou sans « Weight Unit »)
      id: "csvSeriesNomExercice",
      cols: { date: ["date"], seance: ["workout name"], exercice: ["exercise name"], charge: ["weight", "weight kg", "weight kgs", "weight lbs", "weight lb"], unite: ["weight unit"], reps: ["reps"], serie: ["set order"], duree: ["seconds", "duration seconds"], distance: ["distance", "distance km", "distance mi", "distance miles"], note: ["notes"] },
      test: H => has(H, "exercise name", "set order") && ("date" in H || "workout name" in H),
      read(rows, H, ctx) {
        const c = { date: pick(H, ["date"]), name: pick(H, ["workout name"]), dur: pick(H, ["workout duration", "duration"]), ex: pick(H, ["exercise name"]), set: pick(H, ["set order"]),
          w: pick(H, ["weight", "weight kg", "weight kgs", "weight lbs", "weight lb"]), wu: pick(H, ["weight unit"]), r: pick(H, ["reps"]), km: pick(H, ["distance", "distance km", "distance mi", "distance miles"]),
          ku: pick(H, ["distance unit"]), sec: pick(H, ["seconds", "duration seconds"]), note: pick(H, ["notes"]), wnote: pick(H, ["workout notes"]), rpe: pick(H, ["rpe"]) };
        const hu = "weight lbs" in H || "weight lb" in H ? "lb" : "weight kg" in H || "weight kgs" in H ? "kg" : null, hk = "distance mi" in H || "distance miles" in H ? "mi" : null;
        const df = ctx.df ?? dayFirstOf(rows.map(r => cellOf(r, c.date)));
        return rows.map(r => {
          const so = cellOf(r, c.set), kd = /^\d+$/.test(so) ? {} : kindOf(so); if (so && !/^\d+$/.test(so) && !kd.wu && !kd.k) return null; // « Rest Timer » et autres lignes qui ne sont pas des séries
          const d = date(cellOf(r, c.date), df); const du = cellOf(r, c.dur);
          return { d, key: cellOf(r, c.date) + "|" + cellOf(r, c.name), name: cellOf(r, c.name), durS: du ? dur(du, false) : null, ex: cellOf(r, c.ex), n: /^\d+$/.test(so) ? +so : null, ...kd,
            w: num(cellOf(r, c.w)), u: unitOf(cellOf(r, c.wu)) || hu, r: num(cellOf(r, c.r)), sec: num(cellOf(r, c.sec)), km: num(cellOf(r, c.km)),
            ku: hk || (norm(cellOf(r, c.ku)).startsWith("mi") ? "mi" : norm(cellOf(r, c.ku)) === "m" ? "m" : null), note: cellOf(r, c.note), wnote: cellOf(r, c.wnote), rpe: num(cellOf(r, c.rpe)) };
        });
      },
    },
    { // séries par ligne, colonnes « title · start_time · end_time · exercise_title · set_index · set_type · weight_kg | weight_lbs · reps… »
      id: "csvSeriesTitreDebut",
      cols: { date: ["start time"], seance: ["title"], exercice: ["exercise title"], charge: ["weight kg", "weight lbs", "weight lb", "weight"], reps: ["reps"], serie: ["set index"], type: ["set type"], duree: ["duration seconds", "duration"], distance: ["distance km", "distance miles", "distance mi", "distance"], note: ["exercise notes"] },
      test: H => has(H, "exercise title", "start time") && ("set index" in H || "set type" in H),
      read(rows, H, ctx) {
        const c = { name: pick(H, ["title"]), st: pick(H, ["start time"]), en: pick(H, ["end time"]), desc: pick(H, ["description"]), ex: pick(H, ["exercise title"]), set: pick(H, ["set index"]),
          typ: pick(H, ["set type"]), w: pick(H, ["weight kg", "weight lbs", "weight lb", "weight"]), r: pick(H, ["reps"]), km: pick(H, ["distance km", "distance miles", "distance mi", "distance"]),
          sec: pick(H, ["duration seconds", "duration"]), note: pick(H, ["exercise notes"]), rpe: pick(H, ["rpe"]) };
        const hu = "weight lbs" in H || "weight lb" in H ? "lb" : "weight kg" in H ? "kg" : null, hk = "distance miles" in H || "distance mi" in H ? "mi" : null;
        const df = ctx.df ?? dayFirstOf(rows.map(r => cellOf(r, c.st)));
        return rows.map(r => { const d = date(cellOf(r, c.st), df), e = date(cellOf(r, c.en), df);
          return { d, key: cellOf(r, c.st) + "|" + cellOf(r, c.name), name: cellOf(r, c.name), end: e ? e.t : null, ex: cellOf(r, c.ex), n: num(cellOf(r, c.set)), ...kindOf(cellOf(r, c.typ)),
            w: num(cellOf(r, c.w)), u: hu, r: num(cellOf(r, c.r)), sec: num(cellOf(r, c.sec)), km: num(cellOf(r, c.km)), ku: hk, note: cellOf(r, c.note), wnote: cellOf(r, c.desc), rpe: num(cellOf(r, c.rpe)) }; });
      },
    },
    { // séries par ligne, colonnes « Workout DateTime · Day Name · Exercise · Is Warmup Set? · Completed Reps · Completed Weight Value · Completed Weight Unit… »
      id: "csvSeriesFaitPrevu",
      cols: { date: ["workout datetime"], seance: ["day name"], exercice: ["exercise"], charge: ["completed weight value"], unite: ["completed weight unit"], reps: ["completed reps"], note: ["notes"] },
      test: H => has(H, "workout datetime", "exercise") && ("completed reps" in H || "completed weight value" in H),
      read(rows, H, ctx) {
        const c = { st: pick(H, ["workout datetime"]), name: pick(H, ["day name"]), prog: pick(H, ["program"]), ex: pick(H, ["exercise"]), wu: pick(H, ["is warmup set"]), r: pick(H, ["completed reps"]),
          w: pick(H, ["completed weight value"]), u: pick(H, ["completed weight unit"]), rpe: pick(H, ["completed rpe"]), t: pick(H, ["completed reps time"]), note: pick(H, ["notes"]) };
        const df = ctx.df ?? dayFirstOf(rows.map(r => cellOf(r, c.st)));
        return rows.map(r => { const d = date(cellOf(r, c.st), df), st = date(cellOf(r, c.t), df), wu = /^(1|true|yes|oui|y)$/i.test(cellOf(r, c.wu));
          return { d, key: cellOf(r, c.st), name: cellOf(r, c.name) || cellOf(r, c.prog), ex: cellOf(r, c.ex), n: null, wu: wu || undefined, setT: st && st.time ? st.t : null,
            w: num(cellOf(r, c.w)), u: unitOf(cellOf(r, c.u)), r: num(cellOf(r, c.r)), note: cellOf(r, c.note), rpe: num(cellOf(r, c.rpe)) }; });
      },
    },
    { // notre « Tableau pour Excel » (donnees.js) : relu à l'identique (aller-retour testé)
      id: "csvNotreTableau",
      cols: { date: ["date"], heure: ["heure"], seance: ["seance"], exercice: ["exercice"], charge: ["charge"], unite: ["unite"], reps: ["reps"], serie: ["n", "no"], type: ["type"], duree: ["duree s"], distance: ["distance km"] },
      test: H => has(H, "date", "heure", "seance", "exercice", "charge", "unite", "reps") && ("n" in H || "no" in H),
      read(rows, H, ctx) {
        const c = { date: pick(H, ["date"]), h: pick(H, ["heure"]), name: pick(H, ["seance"]), ex: pick(H, ["exercice"]), n: pick(H, ["n", "no"]), typ: pick(H, ["type"]), w: pick(H, ["charge"]),
          u: pick(H, ["unite"]), r: pick(H, ["reps"]), sec: pick(H, ["duree s"]), km: pick(H, ["distance km"]), rir: pick(H, ["rir"]), wnote: pick(H, ["note de seance"]),
          deb: pick(H, ["debut de la seance"]), fin: pick(H, ["fin de la seance"]) }, df = ctx.df ?? true;
        return rows.map(r => { const day = cellOf(r, c.date), deb = cellOf(r, c.deb), d = date(day + (deb ? " " + deb : ""), df), fin = cellOf(r, c.fin), st = date(day + " " + cellOf(r, c.h), df);
          const typ = cellOf(r, c.typ), un = norm(cellOf(r, c.u)), k = typeOfOurs(typ);
          let e = fin ? date(fin, df) : null; if (e && d && e.t < d.t) e = null;
          return { d, key: day + "|" + (deb || "") + "|" + cellOf(r, c.name), name: unq(cellOf(r, c.name)), end: e ? e.t : null, ex: unq(cellOf(r, c.ex)), n: num(cellOf(r, c.n)), ...k,
            w: num(cellOf(r, c.w)), u: un.startsWith("lb") ? "lb" : un ? "kg" : null, mt: un.includes("lest") ? "lest" : un.includes("aide") ? "assist" : null, r: num(cellOf(r, c.r)),
            sec: num(cellOf(r, c.sec)), km: num(cellOf(r, c.km)), rir: num(cellOf(r, c.rir)), wnote: unq(cellOf(r, c.wnote)), setT: st && st.time ? st.t : null }; });
      },
    },
  ];
  const unq = v => (/^'[=+\-@\t\r]/.test(v) ? v.slice(1) : v); // notre tableau protège les textes qui ressemblent à une formule (« '-Push ») : on retire l'apostrophe
  // colonne Type de notre tableau : « Échauffement », « Dégressive », « Échec », « Rest-pause (6+3+2) »… (noms de seancerows.js)
  const OUR_TECH = { "rest pause": "rp", "myo reps": "my", "pause": "pa", "tempo": "tp", "partielles": "pt", "amrap": "am", "negatives": "ng" };
  function typeOfOurs(v) {
    const s = String(v || ""), base = norm(s.replace(/\(.*\)/, "")), rp = (s.match(/\(([\d+\s]+)\)/) || [])[1];
    if (base === "echauffement") return { wu: true };
    if (base === "degressive") return { k: "d" };
    if (base === "echec") return { k: "f" };
    if (OUR_TECH[base]) { const o = { k: OUR_TECH[base] }; if (rp) { const a = rp.split("+").map(x => +x.trim()).filter(x => x > 0); if (a.length > 1) o.rp = a; } return o; }
    return {};
  }
  // « Un tableau » : la personne dit quelle colonne contient quoi ; on propose d'après les noms des colonnes (FR, EN, ES)
  const FIELDS = [
    ["date", "Date", ["date", "jour", "fecha", "day", "dia", "datum", "workout date", "start time", "workout datetime"]],
    ["heure", "Heure", ["heure", "time", "hora", "debut", "start"]],
    ["seance", "Séance", ["seance", "workout", "workout name", "session", "entrainement", "entreno", "rutina", "routine", "title", "titre", "programme", "day name"]],
    ["exercice", "Exercice", ["exercice", "exercise", "exercise name", "exercise title", "ejercicio", "exo", "mouvement", "movement", "lift"]],
    ["charge", "Charge", ["charge", "poids", "weight", "peso", "kg", "lbs", "lb", "load", "carga", "weight kg", "weight lbs"]],
    ["unite", "Unité", ["unite", "unit", "unidad", "weight unit"]],
    ["reps", "Reps", ["reps", "rep", "repetitions", "repeticiones", "repetition"]],
    ["nbs", "Nombre de séries", ["series", "sets", "nb series", "nombre de series", "nb sets", "set count"]],
    ["serie", "N° de série", ["serie", "set", "n", "no", "set order", "set index", "numero"]],
    ["type", "Type de série", ["type", "set type", "tipo"]],
    ["duree", "Durée (s)", ["duree", "duration", "seconds", "secondes", "tiempo", "duree s"]],
    ["distance", "Distance (km)", ["distance", "distancia", "km", "distance km"]],
    ["note", "Note", ["note", "notes", "commentaire", "comment", "nota", "notas"]],
  ];
  function guessCols(hdr, rows) {
    const H = hdr.map(norm), used = new Set(), out = {};
    FIELDS.forEach(([k, , al]) => { const i = H.findIndex((h, j) => !used.has(j) && al.includes(h)); if (i >= 0) { out[k] = i; used.add(i); } });
    FIELDS.forEach(([k, , al]) => { if (k in out) return; const i = H.findIndex((h, j) => !used.has(j) && al.some(a => a.length > 3 && h.includes(a))); if (i >= 0) { out[k] = i; used.add(i); } });
    if (rows && rows.length) guessByContent(hdr, rows.slice(0, 200), out);
    return out;
  }
  // ce que le nom ne dit pas (ou dit mal : « Jour » = « Lundi »), le contenu le dit : une colonne de dates, une colonne de noms d'exercices connus.
  // Des chiffres sans nom de colonne ne sont pas devinés : charge ou reps, on demande.
  function guessByContent(hdr, rows, out) {
    const part = (i, ok) => { const v = rows.map(r => cellOf(r, i)).filter(x => String(x).trim()); return v.length ? v.filter(ok).length / v.length : 0; };
    const best = (ok, min) => { let b = null, m = min; hdr.forEach((h, i) => { const p = part(i, ok); if (p > m) { b = i; m = p; } }); return b; };
    const put = (k, i) => { Object.keys(out).forEach(x => { if (out[x] === i) delete out[x]; }); out[k] = i; };
    const isDate = v => !!date(v), isEx = v => !!tableId(v);
    if (out.date == null || part(out.date, isDate) < 0.2) { const i = best(isDate, 0.8); if (i != null) put("date", i); }
    if (out.exercice == null) { const i = best(isEx, 0.3); if (i != null) put("exercice", i); }
  }
  const colsOk = c => c && c.date != null && c.exercice != null && (c.reps != null || c.charge != null || c.duree != null || c.distance != null);
  // ce qui manque pour lire le fichier : « date », « exercice », « chiffre » (charge, reps, durée ou distance)
  const colsMissing = c => [c.date == null && "date", c.exercice == null && "exercice", c.reps == null && c.charge == null && c.duree == null && c.distance == null && "chiffre"].filter(Boolean);
  function readTable(rows, cols, hdr, ctx) {
    const c = k => (cols[k] != null ? cols[k] : -1), hu = c("charge") >= 0 ? unitOf((norm(hdr[c("charge")]).match(/\b(kg|kgs|lb|lbs)\b/) || [])[0]) : null;
    const df = ctx.df ?? dayFirstOf(rows.map(r => cellOf(r, c("date"))));
    const out = [];
    rows.forEach(r => { const ds = cellOf(r, c("date")), hs = cellOf(r, c("heure")), d = date(ds + (hs && !/\d:\d/.test(ds) ? " " + hs : ""), df);
      const base = { d, key: ds + "|" + hs + "|" + cellOf(r, c("seance")), name: cellOf(r, c("seance")), ex: cellOf(r, c("exercice")), n: num(cellOf(r, c("serie"))), ...kindOf(cellOf(r, c("type"))),
        w: num(cellOf(r, c("charge"))), u: unitOf(cellOf(r, c("unite"))) || hu, r: num(cellOf(r, c("reps"))), sec: num(cellOf(r, c("duree"))), km: num(cellOf(r, c("distance"))), note: cellOf(r, c("note")) };
      const nb = num(cellOf(r, c("nbs"))); // « 3 séries de 10 » sur une ligne → 3 séries
      if (nb > 1 && nb <= 20 && Number.isInteger(nb)) for (let j = 0; j < nb; j++) out.push(Object.assign({}, base, { n: j + 1 })); else out.push(base); });
    return out;
  }
  // ---------- 5. lire un fichier : forme reconnue + séances ----------
  // → { ok, reader (id ou "tableau"), hdr, rows (données brutes), cols (champ → n° de colonne), fields (champs qu'on peut corriger), sets } ;
  // ok = false : il manque une colonne indispensable
  function read(text) {
    const all = parseCSV(text); if (all.length < 2) return { ok: false, why: "vide", hdr: all[0] || [], rows: [], cols: {}, fields: [], sets: [] };
    const H = head(all[0]), known = READERS.find(x => x.test(H));
    // un tableau sans ligne de titres : la 1re ligne contient déjà une date → colonnes « Colonne 1, 2, 3… »
    const bare = !known && all[0].some(v => date(v)), hdr = bare ? all[0].map((_, i) => "Colonne " + (i + 1)) : all[0], rows = bare ? all : all.slice(1);
    const cols = {}; if (known) Object.keys(known.cols).forEach(k => { const i = pick(H, known.cols[k]); if (i >= 0) cols[k] = i; });
    return reread({ reader: known ? known.id : "tableau", hdr, rows, cols: known ? cols : guessCols(hdr, rows) });
  }
  // relire le même fichier avec des choix de la personne : fix = { cols (champ → n° de colonne), df (jour d'abord ? null = deviné) } ; l'unité se choisit dans group
  function reread(R, fix) {
    const cols = Object.assign({}, (fix && fix.cols) || R.cols), ctx = { df: fix && fix.df != null ? fix.df : null }, K = READERS.find(x => x.id === R.reader), ok = colsOk(cols);
    const o = { ok, reader: R.reader, hdr: R.hdr, rows: R.rows, cols, fields: K ? Object.keys(K.cols) : FIELDS.map(f => f[0]), sets: [] };
    if (!ok) return o;
    if (!K) { o.sets = readTable(R.rows, cols, R.hdr, ctx); return o; }
    // forme connue : le lecteur garde ses règles (échauffement, fin de séance, effort…) ; chaque champ changé reçoit la colonne choisie
    const H = head(R.hdr), moved = []; let W = R.hdr.length;
    Object.keys(K.cols).forEach(k => { const at = pick(H, K.cols[k]), to = cols[k] != null ? cols[k] : -1; if (at === to) return; let slot = at; if (slot < 0) { slot = W++; H[K.cols[k][0]] = slot; } moved.push([slot, to]); });
    const rows = moved.length ? R.rows.map(r => { const x = Array.from({ length: W }, (_, i) => r[i] ?? ""); moved.forEach(([slot, to]) => { x[slot] = cellOf(r, to); }); return x; }) : R.rows;
    o.sets = K.read(rows, H, ctx).filter(Boolean); return o;
  }
  // ---------- 6. séries → séances ----------
  // une série gardée : il faut une date lisible, un exercice et au moins un chiffre (charge, reps, durée ou distance)
  const useful = s => s && s.d && s.ex && [s.w, s.r, s.sec, s.km].some(x => x != null && x !== 0);
  // unité de la charge : celle du fichier si elle y est ; sinon « ? » (kg par défaut). opt.unit = « kg » ou « lb » : choisie par la personne pour tout le fichier
  function unitInfo(sets) { const u = new Set(sets.filter(useful).filter(s => s.w).map(s => s.u || "?")); return { said: !u.has("?"), units: [...u] }; }
  const toKm = (x, ku) => (x == null ? null : ku === "mi" ? x * 1.609344 : ku === "m" ? x / 1000 : x);
  // RPE (effort sur 10) → RIR (reps en réserve) : 10 − RPE, de 0 à 5 ; rien sinon
  const rirOf = (s) => (s.rir != null ? s.rir : s.rpe != null && s.rpe >= 5 && s.rpe <= 10 ? Math.min(5, Math.max(0, Math.round(10 - s.rpe))) : null);
  function group(sets, opt) {
    opt = opt || {}; const by = new Map();
    sets.filter(useful).forEach(s => {
      let g = by.get(s.key); if (!g) { g = { key: s.key, name: s.name, start: s.d.t, time: s.d.time, end: s.end || null, durS: s.durS || null, notes: "", ex: [], exAt: new Map() }; by.set(s.key, g); }
      if (s.wnote && !g.notes) g.notes = s.wnote;
      if (s.end && !g.end) g.end = s.end; if (s.durS && !g.durS) g.durS = s.durS;
      let e = g.exAt.get(s.ex); if (!e) { e = { name: s.ex, sets: [] }; g.exAt.set(s.ex, e); g.ex.push(e); }
      const u = opt.unit || s.u || "kg";
      const o = {}; if (s.w != null) o.w = u === "lb" ? s.w * LB : s.w; else o.w = 0;
      if (s.r != null) o.r = s.r; if (s.sec) o.sec = s.sec; const km = toKm(s.km, s.ku); if (km) o.km = km;
      if (s.wu) o.wu = true; if (s.k) o.k = s.k; if (s.rp) o.rp = s.rp; const rir = rirOf(s); if (rir != null && !s.wu) o.rir = rir; if (s.setT) o.t = s.setT;
      o._n = s.n; o._u = u; o._raw = s.w; o._d = s.d.t; e.sets.push(o);
    });
    const ws = [...by.values()].map(g => { g.ex.forEach(e => { if (e.sets.every(x => x._n != null)) e.sets.sort((a, b) => a._n - b._n); }); delete g.exAt;
      const last = Math.max(...g.ex.flatMap(e => e.sets.map(x => x.t || 0)));
      g.end = g.end && g.end > g.start ? g.end : g.durS ? g.start + g.durS * 1000 : last > g.start ? last : g.start; // durée inconnue : début = fin (rien d'inventé)
      g.name = g.name || "Séance"; return g; });
    return ws.sort((a, b) => a.start - b.start);
  }
  // doublons : une séance déjà là qui commence à moins d'une minute (même règle pour une séance importée deux fois)
  function dups(ws, existingStarts) {
    const ex = existingStarts.slice().sort((a, b) => a - b), near = t => { let lo = 0, hi = ex.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (Math.abs(ex[m] - t) < 60000) return true; if (ex[m] < t) lo = m + 1; else hi = m - 1; } return false; };
    return ws.filter(w => near(w.start));
  }
  // valeurs bizarres : montrées, jamais corrigées en silence (règle « C'est bon ? » du 18/12) → [{ w (séance), e (exercice), s (série), why }]
  function weird(ws, now) {
    const out = [], lim = (now || Date.now()) + 864e5;
    ws.forEach(w => {
      if (w.start > lim || new Date(w.start).getFullYear() < 1990) out.push({ w, why: "date" });
      w.ex.forEach(e => e.sets.forEach(s => { const why = s.w > 500 || s.w < 0 ? "charge" : s.r > 100 || s.r < 0 ? "reps" : s.sec > 3 * 3600 ? "duree" : s.km > 100 ? "distance" : null; if (why) out.push({ w, e, s, why }); }));
    });
    return out;
  }
  // ---------- 7. exercices : nom d'origine → notre exercice ----------
  // noms courants (anglais des grandes applis, français, espagnol), écrits normalisés (minuscules, sans accents ni signes) → notre id
  const TABLE = {
    bench_press: ["bench press barbell", "bench press", "barbell bench press", "flat bench press", "developpe couche", "developpe couche barre", "press banca", "press de banca", "press banca barra"],
    v_bench_press_halteres: ["bench press dumbbell", "dumbbell bench press", "developpe couche halteres", "press banca mancuernas"],
    v_bench_press_smith: ["bench press smith machine", "smith machine bench press"],
    v_bench_press_prise_serree: ["close grip bench press", "close grip bench press barbell", "bench press close grip barbell", "bench press close grip"],
    db_incline_press: ["incline bench press dumbbell", "incline dumbbell press", "incline press dumbbell", "developpe incline halteres", "press inclinado mancuernas"],
    v_incline_press_machine_barre_inclinee: ["incline bench press barbell", "incline barbell bench press", "developpe incline barre", "press inclinado barra"],
    incline_press_machine: ["incline chest press machine", "incline press machine"],
    chest_press: ["chest press machine", "chest press"],
    f_cat_developpe_couche_machine_a_disques: ["seated chest press plate loaded"],
    f_Decline_Barbell_Bench_Press: ["decline bench press barbell", "decline barbell bench press"],
    pec_fly_machine: ["chest fly machine", "butterfly pec deck", "pec deck machine", "butterfly", "pec deck", "pec fly"],
    v_pec_fly_machine_ecarte_halteres_couche: ["chest fly dumbbell", "dumbbell fly", "dumbbell flyes", "ecarte halteres", "aperturas mancuernas"],
    v_pec_fly_machine_poulies_vis_a_vis: ["cable crossover", "cable fly", "cable fly crossovers", "chest fly cable", "vis a vis poulie"],
    squat: ["squat barbell", "back squat barbell", "barbell squat", "squat", "back squat", "squat barre", "squat high bar", "sentadilla", "sentadilla barra", "sentadilla con barra"],
    v_squat_front_squat: ["front squat barbell", "front squat", "sentadilla frontal"],
    v_squat_goblet_squat: ["goblet squat", "goblet squat dumbbell"],
    f_cat_squat_goblet_kettlebell: ["goblet squat kettlebell"],
    "f_Butt_Lift_Bridge": ["pont fessier"],
    v_squat_smith: ["squat smith machine", "smith machine squat", "smith squat"],
    hack_squat: ["hack squat", "hack squat machine"],
    leg_press: ["leg press 45 degrees", "leg press 45", "leg press", "leg press machine", "presse a cuisses", "presse", "prensa", "prensa de piernas"],
    leg_ext: ["leg extension machine", "leg extension", "leg extensions", "extension de jambes", "extension de piernas"],
    lying_leg_curl: ["lying leg curl machine", "lying leg curl", "leg curl couche", "leg curl allonge", "leg curl allonge machine", "curl femoral tumbado"],
    seated_leg_curl: ["seated leg curl machine", "seated leg curl", "leg curl assis", "curl femoral sentado"],
    f_Barbell_Deadlift: ["deadlift barbell", "deadlift", "conventional deadlift", "souleve de terre", "peso muerto"],
    f_Sumo_Deadlift: ["sumo deadlift barbell", "sumo deadlift", "souleve de terre sumo"],
    rdl: ["romanian deadlift barbell", "romanian deadlift", "rdl", "souleve de terre roumain", "peso muerto rumano"],
    v_rdl_halteres: ["romanian deadlift dumbbell"],
    f_cat_souleve_de_terre_jambes_tendues_halteres: ["stiff leg deadlift dumbbell", "dumbbell stiff leg deadlift"],
    hip_thrust: ["hip thrust barbell", "hip thrust", "barbell hip thrust"],
    v_hip_thrust_machine_hip_thrust: ["hip thrust machine"],
    lunges: ["lunge dumbbell", "lunges", "dumbbell lunge", "lunge", "fentes", "fentes halteres", "zancadas"],
    v_lunges_fentes_marchees: ["walking lunge barbell", "fentes marchees"],
    f_cat_fentes_marchees_halteres: ["walking lunge dumbbell", "dumbbell walking lunge"],
    bulgarian: ["bulgarian split squat", "bulgarian split squat dumbbell", "fente bulgare", "sentadilla bulgara"],
    calf_standing: ["standing calf raise machine", "standing calf raise", "calf raise standing", "mollets debout", "elevacion de talones de pie"],
    calf_seated: ["seated calf raise", "seated calf raise machine", "seated calf raise plate loaded", "mollets assis"],
    v_calf_standing_presse_a_cuisses: ["calf press machine", "calf press on leg press", "calf press"],
    adductor_machine: ["hip adduction machine", "hip adductor machine", "adductor machine", "machine adducteurs", "aductores maquina"],
    abductor_machine: ["hip abduction machine", "hip abductor machine", "abductor machine", "machine abducteurs", "abductores maquina"],
    back_ext: ["back extension", "back extension hyperextension", "hyperextension", "extension lombaire"],
    f_cat_extension_lombaire_machine_guidee: ["back extension machine", "machine back extension"],
    v_shoulder_press_barre_debout_militaire: ["overhead press barbell", "overhead press", "military press", "strict military press barbell", "standing military press", "developpe militaire", "press militar"],
    v_shoulder_press_halteres_assis: ["shoulder press dumbbell", "seated overhead press dumbbell", "overhead press dumbbell", "seated shoulder press dumbbell", "dumbbell shoulder press", "developpe epaules halteres", "press hombro mancuernas"],
    shoulder_press: ["shoulder press machine", "overhead press machine", "seated shoulder press machine", "press hombro maquina"],
    f_Arnold_Dumbbell_Press: ["arnold press dumbbell", "arnold press"],
    lat_raise_db: ["lateral raise dumbbell", "lateral raise", "side lateral raise", "dumbbell lateral raise", "elevations laterales", "elevation laterale", "elevaciones laterales"],
    lat_raise_cable: ["lateral raise cable", "cable lateral raise", "single arm lateral raise cable"],
    face_pull: ["face pull cable", "face pull"],
    f_cat_oiseau_pec_deck_inverse: ["reverse fly machine", "rear delt reverse fly machine", "reverse machine fly", "rear delt fly machine"],
    v_rear_delt_fly_oiseau_halteres_penche: ["reverse fly dumbbell", "rear delt reverse fly dumbbell", "bent over reverse fly dumbbell", "oiseau halteres"],
    f_Upright_Barbell_Row: ["upright row barbell", "upright row"],
    shrug: ["shrug dumbbell", "dumbbell shrug", "shrugs"],
    v_shrug_barre: ["shrug barbell", "barbell shrug"],
    lat_pulldown_pron: ["lat pulldown cable", "lat pulldown", "wide grip lat pulldown", "tirage vertical", "jalon al pecho", "jalon"],
    v_lat_pulldown_pron_prise_neutre_serree: ["lat pulldown close grip cable", "close grip lat pulldown", "lat pulldown v bar"],
    pull_up: ["pull up", "pull ups", "pullup", "pullups", "tractions", "traction", "dominadas"],
    v_pull_up_chin_up_supination: ["chin up", "chin ups", "chinup"],
    v_pull_up_tractions_assistees: ["pull up assisted", "assisted pull up", "pull up assisted machine"],
    v_pull_up_lestees: ["weighted pull up", "pull up weighted"],
    row_neutral_close: ["seated row cable", "seated cable row", "seated cable row v grip cable", "cable row", "tirage horizontal", "remo sentado polea"],
    row_pron_wide: ["seated cable row bar wide grip", "seated wide grip row cable"],
    v_row_neutral_close_rowing_barre_penche: ["bent over row barbell", "barbell row", "bent over barbell row", "rowing barre", "remo con barra"],
    f_cat_rowing_pendlay_barre: ["pendlay row barbell", "barbell pendlay row", "pendlay row"],
    db_row: ["bent over one arm row dumbbell", "dumbbell row", "one arm dumbbell row", "single arm dumbbell row", "rowing haltere", "remo con mancuerna"],
    "f_T-Bar_Row_with_Handle": ["t bar row"],
    v_lat_pulldown_pron_bras_tendus_pull_over: ["straight arm pulldown cable", "straight arm pulldown", "straight arm lat pulldown cable"],
    f_Barbell_Curl: ["bicep curl barbell", "barbell curl", "biceps curl barbell", "curl barre", "curl con barra"],
    f_Dumbbell_Bicep_Curl: ["bicep curl dumbbell", "dumbbell curl", "biceps curl dumbbell", "dumbbell bicep curl", "curl halteres", "curl biceps", "curl de biceps", "curl con mancuernas"],
    v_hammer_rope_curl_marteau_halteres: ["hammer curl dumbbell", "hammer curl", "hammer curls", "curl marteau", "curl martillo"],
    hammer_rope: ["hammer curl cable", "rope hammer curl"],
    preacher_curl: ["preacher curl ez bar", "preacher curl", "curl pupitre"],
    v_preacher_curl_machine_pupitre: ["preacher curl machine"],
    incline_db_curl: ["incline curl dumbbell", "incline dumbbell curl"],
    f_Concentration_Curls: ["concentration curl dumbbell", "concentration curl"],
    bayesian_curl: ["bayesian curl cable", "bayesian curl"],
    f_cat_extension_poulie_haute_barre_droite: ["triceps pushdown cable straight bar", "triceps pushdown bar", "triceps pushdown", "tricep pushdown", "triceps pushdown cable"],
    v_tri_push_rope_barre_en_v: ["triceps pushdown cable v bar", "triceps pushdown v bar", "v bar triceps pushdown", "v bar pushdown"],
    tri_push_uni: ["single arm triceps pushdown", "single arm triceps pushdown cable", "one arm triceps pushdown"],
    tri_push_rope: ["triceps rope pushdown", "triceps pushdown cable rope", "rope pushdown", "tricep rope pushdown", "pushdown corde"],
    tri_oh_cable: ["extension nuque poulie", "triceps extension cable", "overhead triceps extension cable", "overhead tricep extension cable"],
    v_tri_oh_cable_haltere_a_deux_mains: ["extension nuque haltere", "extension nuque halteres", "triceps extension dumbbell", "overhead triceps extension dumbbell", "overhead tricep extension dumbbell"],
    v_tri_oh_cable_barre_ez_couche_skull_crusher: ["skullcrusher ez bar", "skull crusher", "skullcrusher", "barre au front", "press frances"],
    dips: ["triceps dip", "dip", "dips", "fondos"],
    v_dips_buste_penche: ["chest dip"],
    v_dips_lestes: ["triceps dip weighted", "weighted dip", "dips lestes"],
    cable_crunch: ["cable crunch", "crunch cable", "kneeling cable crunch", "crunch poulie"],
    f_Crunches: ["crunch", "crunches", "crunch au sol", "abdominales"],
    f_Plank: ["plank", "gainage", "planche", "plancha"],
    f_Hanging_Leg_Raise: ["hanging leg raise", "releve de jambes suspendu"],
    f_Pushups: ["push up", "push ups", "pushup", "pompes", "flexiones"],
    f_Ab_Roller: ["ab wheel", "ab roller", "ab wheel rollout", "roue abdominale"],
    f_Russian_Twist: ["russian twist"],
    f_Running_Treadmill: ["running treadmill", "treadmill", "treadmill running", "tapis de course", "cinta de correr"],
    f_Bicycling_Stationary: ["cycling indoor", "stationary bike", "cycling stationary", "velo d appartement", "bicicleta estatica"],
    f_Rowing_Stationary: ["rowing machine", "rower", "rameur"],
    // le même mouvement avec un autre matériel (01/01/2027)
    v_lat_raise_cable_machine_elevations_laterales: ["lateral raise machine", "machine lateral raise"],
    v_shrug_poulies_basses: ["shrug cable", "cable shrug"],
    v_shrug_machine_smith: ["shrug smith machine", "smith machine shrug"],
    f_cat_extension_couche_halteres: ["skullcrusher dumbbell", "dumbbell skullcrusher", "skull crusher dumbbell"],
    f_cat_developpe_epaules_smith_machine: ["overhead press smith machine", "shoulder press smith machine"],
    v_bayesian_curl_curl_face_a_la_poulie: ["bicep curl cable", "biceps curl cable", "cable curl"],
    v_lunges_fentes_arriere: ["reverse lunge dumbbell", "dumbbell reverse lunge"],
    v_bulgarian_au_smith: ["bulgarian split squat smith machine"],
    v_rdl_smith: ["romanian deadlift smith machine", "smith machine romanian deadlift"],
    f_Decline_Dumbbell_Bench_Press: ["decline bench press dumbbell", "decline dumbbell bench press"],
    f_Smith_Machine_Decline_Press: ["decline bench press smith machine", "smith machine decline bench press"],
    f_Power_Clean: ["power clean"],
    f_Good_Morning: ["good morning barbell", "good morning"],
    f_Overhead_Squat: ["overhead squat barbell", "overhead squat"],
    f_Box_Jump_Multiple_Response: ["box jump"],
    f_Mountain_Climbers: ["mountain climber", "mountain climbers"],
    f_cat_burpees: ["burpee", "burpees"],
    f_cat_swing_a_deux_mains_kettlebell: ["kettlebell swing", "swing kettlebell"],
  };
  const T_IDX = Object.create(null); Object.keys(TABLE).forEach(id => TABLE[id].forEach(n => { if (!(n in T_IDX)) T_IDX[n] = id; }));
  // nom d'origine → id de la table (nom complet, puis sans « (matériel) ») ; null sinon. full : le nom complet seulement
  function tableId(name, full) { const n = norm(name); if (T_IDX[n]) return T_IDX[n]; if (full) return null; const b = norm(String(name || "").replace(/\([^)]*\)/g, " ")); return T_IDX[b] || null; }
  // Les noms courants en espagnol, allemand, italien et portugais du Brésil : [noms, { matériel: id }]. "" : sans matériel dit ; « ? » devant un id : proposé, à vérifier ; « ! » : pareil, même si la table ou le catalogue a ce nom (« Fly » y est la nage papillon). « ß » s'écrit comme une espace (« rei en »).
  // Le matériel se lit à part (« Supino reto com halteres » = « supino reto » + haltères) et les petits mots (de, com, mit, alla…) ne comptent pas.
  const MOUV = [
    ["press banca|press banca plano|press plano|bankdrucken|flachbankdrucken|panca piana|distensioni panca piana|supino|supino reto|bench press|developpe couche|bankdruecken", { "": "bench_press", barre: "bench_press", halteres: "v_bench_press_halteres", smith: "v_bench_press_smith", machine: "f_Machine_Bench_Press", poulie: "f_cat_developpe_couche_poulie", kettlebell: "f_cat_developpe_couche_kettlebells" }],
    ["supino maquina|supino sentado maquina|supino reto maquina|press pecho maquina|brustpresse|brustpresse maschine|press banca maquina sentado|brustpresse sitzend|supino sentado|pressa pettorale", { "": "chest_press" }],
    ["press pecho", { "": "?bench_press", barre: "bench_press", halteres: "v_bench_press_halteres", machine: "chest_press", smith: "v_bench_press_smith", poulie: "?f_cat_developpe_couche_poulie" }], // en Amérique latine, souvent le développé couché
    ["press inclinado|press banca inclinado|press pecho inclinado|banca inclinada|schragbankdrucken|panca inclinata|distensioni panca inclinata|supino inclinado|schragbank|spinte panca inclinata|press banca inclinada|supino inclinado articulado|press pecho inclinado banco", { "": "?v_incline_press_machine_barre_inclinee", barre: "v_incline_press_machine_barre_inclinee", halteres: "db_incline_press", smith: "v_incline_press_machine_smith_incline", machine: "incline_press_machine", poulie: "v_incline_press_machine_developpe_incline_poulie" }],
    ["barre fixe|a la barre fixe", { "": "!pull_up" }],
    ["incline press", { "": "?db_incline_press", barre: "v_incline_press_machine_barre_inclinee", halteres: "db_incline_press", smith: "v_incline_press_machine_smith_incline", machine: "incline_press_machine", poulie: "v_incline_press_machine_developpe_incline_poulie", elastique: "f_cat_developpe_incline_elastique" }],
    ["incline bench press", { barre: "v_incline_press_machine_barre_inclinee", halteres: "db_incline_press", smith: "v_incline_press_machine_smith_incline", machine: "incline_press_machine", poulie: "v_incline_press_machine_developpe_incline_poulie", elastique: "f_cat_developpe_incline_elastique" }],
    ["front raise|front raises", { "": "?f_Front_Dumbbell_Raise", halteres: "f_Front_Dumbbell_Raise", barre: "f_cat_elevations_frontales_barre", poulie: "f_Front_Cable_Raise", elastique: "f_cat_elevations_frontales_elastique", kettlebell: "f_cat_elevations_frontales_kettlebell" }],
    ["bent over row|bent over rows", { "": "?v_row_neutral_close_rowing_barre_penche", barre: "v_row_neutral_close_rowing_barre_penche", halteres: "?f_Bent_Over_Two-Dumbbell_Row", smith: "f_Smith_Machine_Bent_Over_Row", poulie: "f_cat_rowing_penche_poulie", elastique: "f_cat_rowing_penche_elastique", ez: "f_cat_rowing_penche_barre_ez", trap: "f_cat_rowing_penche_trap_bar", kettlebell: "?f_Two-Arm_Kettlebell_Row" }],
    ["prone leg curl|prone leg curls|prone hamstring curl|prone hamstring curls|lying ham curl|lying ham curls", { "": "?lying_leg_curl", machine: "lying_leg_curl" }],
    ["barras dominadas", { "": "?pull_up" }],
    ["developpe incline", { smith: "v_incline_press_machine_smith_incline" }],
    ["press declinado|press banca declinado|negativbankdrucken|negativ bankdrucken|panca declinata|supino declinado", { "": "?f_Decline_Barbell_Bench_Press", barre: "f_Decline_Barbell_Bench_Press", halteres: "f_Decline_Dumbbell_Bench_Press", smith: "f_Smith_Machine_Decline_Press", machine: "f_cat_developpe_decline_machine_guidee" }],
    ["press banca agarre cerrado|enges bankdrucken|bankdrucken eng|bankdrucken enger griff|panca presa stretta|panca piana presa stretta|supino fechado|supino pegada fechada|supino reto pegada fechada|developpe couche prise serree", { "": "v_bench_press_prise_serree", barre: "v_bench_press_prise_serree", halteres: "f_Close-Grip_Dumbbell_Press", smith: "f_Smith_Machine_Close-Grip_Bench_Press" }],
    ["aperturas|fliegende|croci|croci panca piana|crucifixo|crucifixo reto|aperturas banco plano|aperturas planas|aperturas pecho|cristos|cristos planos|fliegende flachbank|butterfly kurzhantel", { "": "?v_pec_fly_machine_ecarte_halteres_couche", halteres: "v_pec_fly_machine_ecarte_halteres_couche", machine: "pec_fly_machine", poulie: "v_pec_fly_machine_poulies_vis_a_vis", kettlebell: "f_cat_ecarte_couche_kettlebells" }],
    ["aperturas inclinadas|schrage fliegende|croci panca inclinata|crucifixo inclinado|aperturas banco inclinado|cristos inclinados|cristos banco inclinado|fliegende schragbank", { "": "?f_Incline_Dumbbell_Flyes", halteres: "f_Incline_Dumbbell_Flyes", poulie: "f_Incline_Cable_Flye" }],
    ["voador|peck deck|contractora|contractora pecho", { "": "pec_fly_machine", machine: "pec_fly_machine" }],
    ["cruce poleas|cruces polea|cruces poleas|kabelzug crossover|crossover kabelzug|croci cavi|crossover polia|crossover cavi|cross over|cavi incrociati|croci cavi piedi|kabelkreuzen|cable cross|cable crossovers|crossover|poulie vis a vis", { "": "v_pec_fly_machine_poulies_vis_a_vis" }],
    ["sentadilla|sentadillas|sentadilla trasera|kniebeuge|kniebeugen|agachamento|squat", { "": "squat", barre: "squat", halteres: "f_Dumbbell_Squat", smith: "v_squat_smith", corps: "f_Bodyweight_Squat", trap: "f_cat_squat_trap_bar", machine: "f_cat_squat_machine_guidee", elastique: "f_Squats_-_With_Bands", kettlebell: "?f_cat_squat_goblet_kettlebell" }],
    ["sentadilla frontal|sentadilla delantera|frontkniebeuge|frontkniebeugen|kniebeuge vorne|kniebeugen vorne|squat frontale|agachamento frontal|squat avant|front kniebeuge|front kniebeugen", { "": "v_squat_front_squat", barre: "v_squat_front_squat", halteres: "f_cat_front_squat_halteres", kettlebell: "f_cat_front_squat_kettlebells" }],
    ["sentadilla goblet|sentadilla copa|goblet kniebeuge|goblet kniebeugen|agachamento goblet|agachamento taca", { "": "v_squat_goblet_squat", halteres: "v_squat_goblet_squat", kettlebell: "f_cat_squat_goblet_kettlebell" }],
    ["sentadilla hack|sentadilla jaca|hackenschmidt|hackenschmidt kniebeuge|agachamento hack", { "": "hack_squat", machine: "hack_squat" }],
    ["sentadilla sumo|sumo kniebeuge|sumo kniebeugen|agachamento sumo", { "": "?f_cat_squat_sumo_haltere", barre: "f_cat_squat_sumo_barre", halteres: "f_cat_squat_sumo_haltere", kettlebell: "f_cat_squat_sumo_kettlebell" }],
    ["sentadilla bulgara|sentadillas bulgaras|zancada bulgara|zancadas bulgaras|bulgarische kniebeuge|bulgarische kniebeugen|affondi bulgari|squat bulgaro|agachamento bulgaro|bulgaro|squat bulgare|fentes bulgares|desplante bulgaro|desplantes bulgaros|afundo bulgaro|split squat bulgaro|estocada bulgara|estocadas bulgaras", { "": "bulgarian", halteres: "bulgarian", barre: "f_cat_fente_bulgare_barre", smith: "v_bulgarian_au_smith", corps: "f_cat_fente_bulgare_au_poids_du_corps", kettlebell: "?f_cat_fente_bulgare_kettlebell_en_goblet" }],
    ["prensa|prensa piernas|prensa inclinada|beinpresse|pressa|pressa gambe|pressa 45|prensa 45|prensa 45 grados|prensa pierna|leg 45|leg press 45|beinpresse 45 grad|beinpresse 45|beinpresse liegend|presse cuisses", { "": "leg_press", machine: "leg_press" }],
    ["extension cuadriceps|extensiones cuadriceps|extension piernas|extensiones piernas|beinstrecker|beinstrecken|cadeira extensora|extensora|extension pierna|extensiones pierna|beinstreckung|beinstreckungen|estensioni gambe|mesa extensora|extensao pernas|sillon cuadriceps", { "": "leg_ext", machine: "leg_ext", elastique: "f_cat_leg_extension_elastique" }],
    ["curl femoral tumbado|curl femoral acostado|beinbeuger liegend|liegender beinbeuger|leg curl sdraiato|mesa flexora|flexora deitado|flexora deitada|curl piernas acostado|curl pierna acostado|curl piernas tumbado|femoral tumbado|femoral acostado|beincurl liegend|beincurls liegend|liegende beincurls|curl gambe sdraiato|curl femorali sdraiato", { "": "lying_leg_curl", machine: "lying_leg_curl" }],
    ["curl femoral sentado|beinbeuger sitzend|sitzender beinbeuger|leg curl seduto|cadeira flexora|flexora sentado|flexora sentada|femoral sentado|curl pierna sentado|curl piernas sentado|beincurl sitzend|beincurls sitzend|sitzende beincurls|curl gambe seduto", { "": "seated_leg_curl", machine: "seated_leg_curl" }],
    ["curl femoral|curl piernas|beinbeuger|beincurl|beincurls|femoral|flexora|flexao pernas|curl pierna|curl femorali|curl gambe|curl isquiotibiales", { "": "?lying_leg_curl", machine: "?lying_leg_curl", elastique: "f_cat_leg_curl_elastique", halteres: "f_cat_leg_curl_haltere_entre_les_pieds", poulie: "f_cat_leg_curl_poulie_cheville" }],
    ["peso muerto|peso muerto convencional|kreuzheben|stacco|stacco terra|stacchi|stacchi terra|levantamento terra|peso morto|deadlift", { "": "f_Barbell_Deadlift", barre: "f_Barbell_Deadlift", halteres: "f_cat_souleve_de_terre_halteres", trap: "f_Trap_Bar_Deadlift", smith: "f_cat_souleve_de_terre_smith_machine", kettlebell: "f_cat_souleve_de_terre_kettlebell", poulie: "f_Cable_Deadlifts" }],
    ["terra", { "": "?f_Barbell_Deadlift", barre: "f_Barbell_Deadlift", trap: "f_Trap_Bar_Deadlift", halteres: "f_cat_souleve_de_terre_halteres", smith: "f_cat_souleve_de_terre_smith_machine" }],
    ["peso muerto sumo|sumo kreuzheben|kreuzheben sumo|stacco sumo|stacco terra sumo|levantamento terra sumo|terra sumo", { "": "f_Sumo_Deadlift", barre: "f_Sumo_Deadlift" }],
    ["peso muerto rumano|rumanisches kreuzheben|stacco rumeno|stacchi rumeni|levantamento terra romeno|terra romeno|peso morto romeno|rdl|romanian deadlift", { "": "rdl", barre: "rdl", halteres: "v_rdl_halteres", smith: "v_rdl_smith", trap: "f_cat_souleve_de_terre_roumain_trap_bar", kettlebell: "f_cat_souleve_de_terre_roumain_kettlebell", poulie: "f_cat_souleve_de_terre_roumain_poulie_basse", elastique: "f_cat_souleve_de_terre_roumain_elastique" }],
    ["agachamento livre", { "": "?squat", barre: "squat", halteres: "f_Dumbbell_Squat", smith: "v_squat_smith", corps: "f_Bodyweight_Squat", machine: "f_cat_squat_machine_guidee" }],
    ["stiff", { "": "?f_Stiff-Legged_Barbell_Deadlift", barre: "?f_Stiff-Legged_Barbell_Deadlift", halteres: "?f_cat_souleve_de_terre_jambes_tendues_halteres" }],
    ["elevacao quadril|elevacion cadera|elevaciones cadera|huftheben", { "": "?f_Butt_Lift_Bridge", barre: "hip_thrust", machine: "v_hip_thrust_machine_hip_thrust", smith: "f_cat_hip_thrust_smith_machine", halteres: "f_cat_hip_thrust_haltere" }],
    ["hip thrust|elevacao pelvica|hip thrusts|empuje cadera|empujes cadera|spinta anca|spinta d anca|spinte anca|huftsto en|huftstossen", { "": "hip_thrust", barre: "hip_thrust", halteres: "f_cat_hip_thrust_haltere", machine: "v_hip_thrust_machine_hip_thrust", smith: "f_cat_hip_thrust_smith_machine", elastique: "f_cat_hip_thrust_elastique", kettlebell: "f_cat_hip_thrust_kettlebell", corps: "f_cat_hip_thrust_au_poids_du_corps" }],
    ["puente gluteos|puente gluteo|ponte gluteos|ponte glutei|beckenheben|ponte gluteo|puente cadera|glute bridge", { "": "f_Butt_Lift_Bridge", corps: "f_Butt_Lift_Bridge", barre: "v_hip_thrust_glute_bridge_au_sol" }],
    ["zancada|zancadas|estocadas|ausfallschritt|ausfallschritte|affondi|affondo|afundo|desplante|desplantes|lunges", { "": "?lunges", halteres: "lunges", barre: "f_Barbell_Lunge", smith: "v_lunges_fente_au_smith", corps: "f_cat_fentes_au_poids_du_corps", kettlebell: "f_cat_fentes_kettlebells", elastique: "f_cat_fentes_elastique" }],
    ["zancadas caminando|zancadas caminadas|gehende ausfallschritte|ausfallschritte gehend|affondi camminati|affondi camminata|passada|avanco|desplantes caminando|desplantes caminata|estocadas caminando|lunges caminando|passadas|passadas caminhando|afundo caminhando|affondi camminando", { "": "?f_cat_fentes_marchees_halteres", halteres: "f_cat_fentes_marchees_halteres", barre: "v_lunges_fentes_marchees", corps: "f_Bodyweight_Walking_Lunge" }],
    ["zancadas inversas|zancadas atras|zancadas hacia atras|ausfallschritte ruckwarts|affondi inversi|affondi indietro|afundo reverso|zancada inversa|zancada atras|desplante inverso|desplantes inversos|desplante atras|desplantes atras|estocadas inversas|recuo|ruckwarts ausfallschritte", { "": "?v_lunges_fentes_arriere", halteres: "v_lunges_fentes_arriere", barre: "f_cat_fentes_arriere_barre", smith: "f_cat_fentes_arriere_smith_machine", corps: "f_cat_fentes_arriere_au_poids_du_corps" }],
    ["elevacion talones pie|elevacion gemelos pie|gemelos pie|wadenheben stehend|stehendes wadenheben|calf piedi|polpacci piedi|panturrilha pe|elevacao panturrilha pe|gemeos pe|pantorrilla pie|pantorrillas pie|pantorrilla parado|elevacion pantorrilla pie|elevacion pantorrillas pie|elevacion talones parado|calf raises stehend", { "": "calf_standing", machine: "calf_standing", barre: "f_Standing_Barbell_Calf_Raise", smith: "f_Smith_Machine_Calf_Raise", halteres: "?f_cat_mollets_unilateral_haltere" }],
    ["elevacion talones sentado|elevacion gemelos sentado|gemelos sentado|wadenheben sitzend|sitzendes wadenheben|calf seduto|polpacci seduto|panturrilha sentado|panturrilha sentada|gemeos sentado|pantorrilla sentado|pantorrillas sentado|elevacion pantorrilla sentado|elevacion pantorrillas sentado", { "": "calf_seated", machine: "calf_seated", barre: "f_Barbell_Seated_Calf_Raise", halteres: "f_cat_mollets_assis_haltere_sur_les_genoux" }],
    ["elevacion talones|elevacion gemelos|gemelos|wadenheben|polpacci|panturrilha|panturrilhas|gemeos|gemelo|pantorrilla|pantorrillas|elevacion pantorrilla|elevacion pantorrillas|levantamiento talon|levantamiento talones|waden|wadenmaschine|sollevamento polpacci|calf|calves|elevacao panturrilha|elevacao panturrilhas", { "": "?calf_standing", machine: "?calf_standing", smith: "f_Smith_Machine_Calf_Raise", barre: "f_Standing_Barbell_Calf_Raise", corps: "f_cat_mollets_au_poids_du_corps", elastique: "f_Calf_Raises_-_With_Bands" }],
    ["gemelos prensa|wadenheben beinpresse|wadendrucken|calf pressa|panturrilha leg press|pantorrilla prensa|pantorrillas prensa|prensa pantorrilla|prensa pantorrillas|beinpresse waden|waden beinpresse|pressa polpacci|polpacci pressa|panturrilha leg|panturrilha leg 45", { "": "v_calf_standing_presse_a_cuisses" }],
    ["adduktorenmaschine|cadeira adutora|adutora", { "": "adductor_machine", machine: "adductor_machine" }],
    ["abduktorenmaschine|cadeira abdutora|abdutora", { "": "abductor_machine", machine: "abductor_machine" }],
    ["aductores|aduccion cadera|adduktoren|adduttori|aductor|adduzioni|adduzione|aducao|aducao quadril|adutores|adduktion", { "": "?adductor_machine", machine: "adductor_machine", poulie: "v_adductor_machine_poulie_basse_a_la_cheville", elastique: "f_cat_adduction_elastique" }],
    ["abductores|abduccion cadera|abduktoren|abduttori|abductor|abduccion|abduzioni|abduzione|abducao|abducao quadril|abdutores|huftabduktion|abduktion", { "": "?abductor_machine", machine: "abductor_machine", poulie: "v_abductor_machine_poulie_basse_debout", elastique: "f_cat_abduction_debout_elastique" }],
    ["extension lumbar|extensiones lumbares|hiperextension|hiperextensiones|hyperextensions|ruckenstrecker|iperestensioni|iperestensione|extensao lombar|hiperextensao|hiperextensao lombar|lumbares|lombari|lombaires", { "": "back_ext", machine: "f_cat_extension_lombaire_machine_guidee" }],
    ["agachamento overhead", { "": "f_Overhead_Squat" }],
    ["buenos dias|guten morgen|buongiorno|bom dia", { "": "f_Good_Morning", barre: "f_Good_Morning", halteres: "f_cat_good_morning_haltere", smith: "f_cat_good_morning_smith_machine" }],
    ["developpe militaire|press militar|press militar pie|uberkopfdrucken|militarpresse|schulterdrucken stehend|desenvolvimento militar|military press|militardrucken", { "": "v_shoulder_press_barre_debout_militaire", barre: "v_shoulder_press_barre_debout_militaire", halteres: "?v_shoulder_press_halteres_assis", machine: "shoulder_press", smith: "f_cat_developpe_epaules_smith_machine", poulie: "?f_Cable_Shoulder_Press", elastique: "?f_cat_developpe_epaules_elastique", kettlebell: "?f_cat_developpe_epaules_kettlebell" }],
    ["press hombros|press hombro|schulterdrucken|schulterpresse|desenvolvimento|desenvolvimento ombros|desenvolvimento ombro|press hombros pie", { "": "?v_shoulder_press_halteres_assis", halteres: "v_shoulder_press_halteres_assis", barre: "v_shoulder_press_barre_debout_militaire", machine: "shoulder_press", smith: "f_cat_developpe_epaules_smith_machine", poulie: "f_Cable_Shoulder_Press", kettlebell: "f_cat_developpe_epaules_kettlebell", elastique: "f_cat_developpe_epaules_elastique" }],
    ["lento avanti", { "": "?v_shoulder_press_barre_debout_militaire", barre: "?v_shoulder_press_barre_debout_militaire", halteres: "?v_shoulder_press_halteres_assis", machine: "shoulder_press", smith: "f_cat_developpe_epaules_smith_machine" }],
    ["shoulder press", { halteres: "v_shoulder_press_halteres_assis", barre: "v_shoulder_press_barre_debout_militaire", smith: "f_cat_developpe_epaules_smith_machine", poulie: "f_Cable_Shoulder_Press", machine: "?shoulder_press", elastique: "?f_cat_developpe_epaules_elastique", kettlebell: "?f_cat_developpe_epaules_kettlebell" }],
    ["press militar sentado|press hombros sentado|schulterdrucken sitzend|lento avanti seduto|desenvolvimento sentado|press hombro sentado|militarpresse sitzend", { "": "?f_Seated_Barbell_Military_Press", barre: "f_Seated_Barbell_Military_Press", halteres: "v_shoulder_press_halteres_assis" }],
    ["press arnold|arnold presse|arnold drucken|desenvolvimento arnold|arnold press", { "": "f_Arnold_Dumbbell_Press", halteres: "f_Arnold_Dumbbell_Press" }],
    ["elevaciones laterales|elevacion lateral|seitheben|alzate laterali|alzata laterale|elevacao lateral|elevacoes laterais|elevaciones lateral|vuelos laterales|vuelo lateral|seitheben stehend", { "": "lat_raise_db", halteres: "lat_raise_db", poulie: "lat_raise_cable", machine: "v_lat_raise_cable_machine_elevations_laterales", kettlebell: "f_cat_elevations_laterales_kettlebells", elastique: "?lat_raise_db" }],
    ["elevaciones frontales|elevacion frontal|frontheben|alzate frontali|alzata frontale|elevacao frontal|elevacoes frontais|vuelos frontales|vuelo frontal|elevaciones frontal", { "": "?f_Front_Dumbbell_Raise", halteres: "f_Front_Dumbbell_Raise", poulie: "f_Front_Cable_Raise", barre: "f_cat_elevations_frontales_barre", kettlebell: "f_cat_elevations_frontales_kettlebell", elastique: "f_cat_elevations_frontales_elastique" }],
    ["pajaros|pajaro|vorgebeugtes seitheben|seitheben vorgebeugt|alzate posteriori|alzate 90|crucifixo inverso|crucifixo invertido|vuelos posteriores|elevaciones posteriores|aperturas inversas|aperturas invertidas|alzate busto flesso|alzate laterali 90|alzate laterali 90 gradi|alzate 90 gradi|croci inverse|fliegende ruckwarts|vorgebeugte fliegende|reverse flys|reverse flyes|ecarte inverse", { "": "?v_rear_delt_fly_oiseau_halteres_penche", halteres: "v_rear_delt_fly_oiseau_halteres_penche", machine: "f_cat_oiseau_pec_deck_inverse", poulie: "v_rear_delt_fly_oiseau_poulies_croisees" }],
    ["reverse butterfly|butterfly reverse|contractora inversa|voador inverso|peck deck inverso|mariposa invertida|mariposa inversa|voador invertido|voador dorsal|hintere schulter", { "": "f_cat_oiseau_pec_deck_inverse", machine: "f_cat_oiseau_pec_deck_inverse" }],
    ["remo menton|aufrechtes rudern|tirate mento|tirata mento|remada alta|remo cuello|remo vertical|rudern aufrecht|aufrechtes langhantelrudern", { "": "?f_Upright_Barbell_Row", barre: "f_Upright_Barbell_Row", halteres: "f_cat_rowing_menton_halteres", poulie: "f_Upright_Cable_Row", ez: "f_cat_rowing_menton_barre_ez", kettlebell: "f_cat_rowing_menton_kettlebell", smith: "f_Smith_Machine_Upright_Row" }],
    ["encogimiento|encogimientos|encogimientos hombros|schulterheben|schulterzucken|scrollate|encolhimento|encolhimento ombros|encogimiento hombros|encogimiento trapecio|encogimientos trapecio|elevacion hombros|elevaciones hombros|scrollate spalle|nackenheben|shrugs", { "": "?shrug", halteres: "shrug", barre: "v_shrug_barre", smith: "v_shrug_machine_smith", poulie: "v_shrug_poulies_basses", trap: "f_cat_shrug_trap_bar", kettlebell: "f_cat_shrug_kettlebells" }],
    ["jalon|jalon pecho|jalones pecho|polea pecho|latzug|latziehen|lat machine|lat machine avanti|trazioni lat machine|puxada alta|puxada frontal|puxada frente|puxador frontal|jalones|jalon frente|jalones frente|jalon frontal|jalon dorsal|jalon agarre ancho|jalon pecho agarre ancho|latzug brust|latzug zur brust|latzug breit|latzug breiter griff|latzug vertikal|lat machine petto|lat machine presa larga|trazioni petto lat machine|puxada aberta|puxada pegada aberta|puxada frontal pegada aberta|puxador|puxador frente|pulley frente|puxada", { "": "lat_pulldown_pron", poulie: "lat_pulldown_pron", machine: "?v_lat_pulldown_pron_tirage_convergent", elastique: "f_cat_tirage_vertical_elastique" }],
    ["puxada triangulo|puxada frontal triangulo|pulley triangulo|puxada neutra|puxada pegada neutra|puxada alta pegada neutra|jalon agarre v|jalon pecho agarre v|jalon agarre neutro|jalon pecho agarre neutro|jalon neutro|jalon triangulo|latzug neutraler griff|latzug neutral|lat machine triangolo|lat machine presa neutra", { "": "v_lat_pulldown_pron_prise_neutre_serree", poulie: "v_lat_pulldown_pron_prise_neutre_serree" }],
    ["jalon agarre cerrado|jalon pecho agarre cerrado|latzug eng|latzug enger griff|enger latzug|lat machine presa stretta|puxada pegada fechada|puxada frontal pegada fechada", { "": "?v_lat_pulldown_pron_prise_neutre_serree", poulie: "?v_lat_pulldown_pron_prise_neutre_serree" }],
    ["jalon supino|jalon pecho supino|latzug untergriff|lat machine presa inversa|lat machine inversa|puxada supinada|lat machine presa supina|lat machine supina|puxada inversa|puxada pegada supinada", { "": "f_cat_tirage_vertical_supination_poulie", poulie: "f_cat_tirage_vertical_supination_poulie" }],
    ["dominadas|dominada|klimmzug|klimmzuge|trazioni|trazioni sbarra|barra fixa|barra fixa pronada|dominadas pronas|dominadas pronadas|trazioni presa prona|klimmzuge obergriff", { "": "pull_up", corps: "pull_up", elastique: "f_Band_Assisted_Pull-Up", machine: "?v_pull_up_tractions_assistees" }],
    ["dominadas asistidas|dominadas asistida|unterstutzte klimmzuge|trazioni assistite|barra fixa assistida|barra fixa graviton|klimmzuge assistiert|assistierte klimmzuge|klimmzuge unterstutzt", { "": "v_pull_up_tractions_assistees", machine: "v_pull_up_tractions_assistees", elastique: "f_Band_Assisted_Pull-Up" }],
    ["graviton", { "": "?v_pull_up_tractions_assistees" }],
    ["dominadas lastradas|dominadas lastre|dominadas peso|klimmzuge gewicht|klimmzuge zusatzgewicht|trazioni zavorrate|trazioni zavorra|barra fixa peso|barra fixa lastreada|barra fixa carga", { "": "v_pull_up_lestees" }],
    ["dominadas supinas|dominadas supinadas|dominadas supinacion|klimmzuge untergriff|klimmzuge im untergriff|trazioni supine|trazioni presa supina|barra fixa supinada|barra fixa pegada supinada|trazioni presa inversa|trazioni inverse", { "": "v_pull_up_chin_up_supination" }],
    ["dominadas agarre ancho|klimmzuge breit|klimmzuge breiter griff|trazioni presa larga|barra fixa pegada aberta|klimmzuge weiter griff|barra fixa aberta", { "": "f_cat_tractions_prise_large" }],
    ["rematore", { "": "?v_row_neutral_close_rowing_barre_penche", barre: "v_row_neutral_close_rowing_barre_penche", halteres: "?f_Bent_Over_Two-Dumbbell_Row", smith: "f_Smith_Machine_Bent_Over_Row", ez: "f_cat_rowing_penche_barre_ez", machine: "?v_row_neutral_close_machine_appui_poitrine", poulie: "?row_neutral_close" }],
    ["rematore busto flesso|remo inclinado|vorgebeugtes rudern|rudern vorgebeugt|langhantelrudern|remada curvada", { "": "v_row_neutral_close_rowing_barre_penche", barre: "v_row_neutral_close_rowing_barre_penche", halteres: "?f_Bent_Over_Two-Dumbbell_Row", smith: "f_Smith_Machine_Bent_Over_Row", ez: "f_cat_rowing_penche_barre_ez", machine: "?v_row_neutral_close_machine_appui_poitrine", poulie: "?row_neutral_close" }],
    ["remo|rudern|remada", { "": "?row_neutral_close", barre: "v_row_neutral_close_rowing_barre_penche", halteres: "?db_row", poulie: "row_neutral_close", smith: "f_Smith_Machine_Bent_Over_Row", machine: "!v_row_neutral_close_machine_appui_poitrine", elastique: "?f_cat_rowing_assis_elastique" }],
    ["remo sentado|remo gironda|kabelrudern|kabelrudern sitzend|sitzendes kabelrudern|rudern sitzend|pulley basso|pulley bassa|remada baixa|remada baixa triangulo|remada sentado|remada sentada|remo polea baja|rematore seduto|sitzendes rudern|pulley presa stretta|pulley triangolo|low row cable", { "": "row_neutral_close", poulie: "row_neutral_close", machine: "?v_row_neutral_close_machine_appui_poitrine" }],
    ["remo una mano|remo un brazo|remo unilateral|einarmiges rudern|rudern einarmig|rematore un braccio|remada unilateral|rematore unilaterale", { "": "?db_row", halteres: "db_row", poulie: "v_row_neutral_close_unilateral" }],
    ["einarmiges kurzhantelrudern|kurzhantelrudern einarmig|remada serrote|serrote|remo serrucho|serrucho", { "": "db_row", halteres: "db_row" }],
    ["remo t|remo barra t|t bar rudern|rematore t bar|remada cavalinho|remada cavalinho barra t|t hantel rudern|t rudern|remo barra t maquina", { "": "f_T-Bar_Row_with_Handle" }],
    ["rosca direta|curl biceps recta|langhantelcurl|langhantelcurls|curl bicep recta|curl biceps barra recta", { "": "f_Barbell_Curl", barre: "f_Barbell_Curl", halteres: "f_Dumbbell_Bicep_Curl", poulie: "v_bayesian_curl_curl_face_a_la_poulie", ez: "f_EZ-Bar_Curl" }],
    ["curl biceps|curl bicipiti|bizepscurl|bizepscurls|bizeps curl|bizeps curls|rosca|rosca biceps|curl bicep|curls biceps|curl|curls|biceps curl|bizeps", { "": "?f_Dumbbell_Bicep_Curl", halteres: "f_Dumbbell_Bicep_Curl", barre: "f_Barbell_Curl", poulie: "v_bayesian_curl_curl_face_a_la_poulie", ez: "f_EZ-Bar_Curl", machine: "v_bayesian_curl_curl_machine", elastique: "f_cat_curl_elastique", kettlebell: "f_cat_curl_kettlebell" }],
    ["curl martillo|hammercurl|hammercurls|curl martello|rosca martelo", { "": "v_hammer_rope_curl_marteau_halteres", halteres: "v_hammer_rope_curl_marteau_halteres", poulie: "hammer_rope" }],
    ["curl martillo cuerda|curl martello corda|rosca martelo corda|curl marteau corde|martillo cuerda|martillos cuerda|hammercurl seil|hammercurls seil|martelo corda", { "": "hammer_rope", poulie: "hammer_rope" }],
    ["curl predicador|curl scott|curl banco scott|curl panca scott|scottcurl|scottcurls|scott curl|scott curls|rosca scott|predicador|scott|curl banco predicador|curl bicep banco predicador|curl biceps banco predicador", { "": "preacher_curl", barre: "?f_cat_curl_pupitre_barre_droite", ez: "preacher_curl", halteres: "?f_Two-Arm_Dumbbell_Preacher_Curl", machine: "v_preacher_curl_machine_pupitre", poulie: "v_preacher_curl_pupitre_a_la_poulie" }],
    ["curl inclinado|curl banco inclinado|schragbankcurl|schragbankcurls|curl panca inclinata|rosca inclinada|rosca banco inclinado|curl schragbank", { "": "incline_db_curl", halteres: "incline_db_curl" }],
    ["curl concentrado|konzentrationscurl|konzentrationscurls|curl concentrato|curl concentrazione|rosca concentrada", { "": "f_Concentration_Curls", halteres: "f_Concentration_Curls" }],
    ["curl inverso|rosca inversa", { "": "?f_Reverse_Barbell_Curl", barre: "f_Reverse_Barbell_Curl", poulie: "f_Reverse_Cable_Curl", ez: "f_cat_curl_inverse_barre_ez", halteres: "f_cat_curl_inverse_halteres" }],
    ["trizepsdrucken|jalon triceps|triceps polea|push down|triceps pulley|triceps polia|jalon tricep|tricep polea|empuje triceps|empuje tricep|pushdown|pushdowns|spinte basso|spinte verso basso|trizepsdrucken stange|triceps polea alta|triceps polea alta recta", { "": "f_cat_extension_poulie_haute_barre_droite", poulie: "f_cat_extension_poulie_haute_barre_droite" }],
    ["extension triceps|extensiones triceps|trizepsstrecken|estensioni tricipiti|extension tricep|extensiones tricep", { "": "?f_cat_extension_poulie_haute_barre_droite", poulie: "?f_cat_extension_poulie_haute_barre_droite", halteres: "?v_tri_oh_cable_haltere_a_deux_mains", machine: "v_tri_oh_cable_machine_triceps" }],
    ["triceps corda|triceps polia corda|triceps cuerda|extension triceps cuerda|extension triceps polea cuerda|jalon triceps cuerda|trizepsdrucken seil|push down corda|extension triceps corde|extension triceps poulie corde|tricep cuerda|extension tricep cuerda|tricipiti corda|push down cuerda|pushdown cuerda|pushdown corda", { "": "tri_push_rope", poulie: "tri_push_rope" }],
    ["rompecraneos|stirnbrecher|triceps testa|stirndrucken|skull crushers|skullcrushers|rompe craneos", { "": "v_tri_oh_cable_barre_ez_couche_skull_crusher", barre: "?f_cat_barre_au_front_barre_droite", ez: "v_tri_oh_cable_barre_ez_couche_skull_crusher", halteres: "f_cat_extension_couche_halteres" }],
    // « Barbell » : la barre droite, que nous avons à part de la barre EZ ; beaucoup de gens disent pourtant « barre » pour la EZ : toujours à vérifier
    ["walking lunge", { "": "!v_lunges_fentes_marchees" }], // barre, haltères ou sans rien : à vérifier
    ["split squat", { halteres: "!bulgarian" }], // souvent sans pied surélevé : nous n'avons que la bulgare aux haltères
    ["standing overhead press|standing shoulder press|standing press", { halteres: "?f_Standing_Dumbbell_Press" }],
    ["seated chest press machine", { "": "!chest_press" }], // nous avons aussi « Chest press assis (machine guidée) »
    ["skull crusher|skullcrusher", { barre: "!f_cat_barre_au_front_barre_droite" }],
    ["preacher curl", { barre: "!f_cat_curl_pupitre_barre_droite" }],
    ["extension triceps barre", { "": "!f_cat_barre_au_front_barre_droite" }],
    ["leverage shrug", { "": "!shrug" }],
    ["overhead press", { machine: "?shoulder_press", poulie: "?f_Cable_Shoulder_Press", elastique: "?f_cat_developpe_epaules_elastique", kettlebell: "?f_cat_developpe_epaules_kettlebell" }],
    ["chest press", { barre: "?bench_press", halteres: "?v_bench_press_halteres", smith: "?v_bench_press_smith", poulie: "?f_cat_developpe_couche_poulie" }],
    ["french press", { "": "!f_cat_extension_au_dessus_de_la_tete_barre_ez", ez: "!f_cat_extension_au_dessus_de_la_tete_barre_ez", barre: "!f_cat_extension_au_dessus_de_la_tete_barre", halteres: "!v_tri_oh_cable_haltere_a_deux_mains", poulie: "!tri_oh_cable" }],
    ["triceps frances|extension triceps sobre cabeza|extension triceps encima cabeza|trizepsstrecken uber kopf|estensioni tricipiti sopra testa|copa|copa triceps|copa tricep|copa dos manos|extension triceps copa|extension tricep copa|trizeps uberkopf|trizepsdrucken uberkopf|trizepsdrucken uber kopf|estensione tricipiti sopra testa|trizepsstrecken uberkopf|extension triceps encima de cabeza", { "": "?v_tri_oh_cable_haltere_a_deux_mains", halteres: "v_tri_oh_cable_haltere_a_deux_mains", poulie: "tri_oh_cable" }],
    ["patada triceps|patadas triceps|trizeps kickback|trizeps kickbacks|triceps coice|coice triceps|patada tricep|patadas tricep", { "": "?v_tri_push_uni_kickback_haltere", halteres: "v_tri_push_uni_kickback_haltere", poulie: "f_cat_kickback_poulie", elastique: "?f_cat_kickback_elastique" }],
    ["fondos|fondos paralelas|barrenstutz|parallele|dips parallele|dip parallele|paralelas|mergulho paralelas|paralela|dip|dips|parallele dip", { "": "dips", corps: "dips", machine: "v_dips_dips_machine", elastique: "f_cat_dips_avec_elastique" }],
    ["mergulho", { "": "?dips", machine: "v_dips_dips_machine" }],
    ["fondos lastrados|fondos lastre|dips zavorrati|parallele zavorrate|paralelas peso|paralelas lastreadas|mergulho peso|dip zavorrati|dips gewicht|dips zusatzgewicht|dips lastrados", { "": "v_dips_lestes" }],
    ["fondos banco|fondos banca|dips bank|dips panca|mergulho banco|triceps banco|dip panca|dip tra panche|dips tra panche|bankdips|trizepsdips|fondos triceps banco", { "": "f_Bench_Dips" }],
    ["abdominal|abdominales|addominali|abdominal reto|encogimientos abdominales|encogimiento abdominal|abdos", { "": "?f_Crunches", poulie: "cable_crunch", machine: "v_cable_crunch_crunch_machine" }],
    ["abdominal supra", { "": "f_Crunches" }],
    ["bauchpresse", { "": "?f_Crunches" }],
    ["kabelcrunch|kabelcrunches", { "": "cable_crunch" }],
    ["plancha abdominal|prancha|prancha abdominal|unterarmstutz|plancha frontal|prancha frontal|unterarmstutze", { "": "f_Plank" }],
    ["plancha lateral|prancha lateral|plank laterale|plank seitlich|seitstutz|seitlicher unterarmstutz", { "": "f_Side_Bridge" }],
    ["elevacion piernas colgado|elevaciones piernas colgado|hangendes beinheben|beinheben hangend|sollevamento gambe sbarra|elevacao pernas barra|elevacao pernas barra fixa|elevacion pierna colgado|elevaciones pierna colgado|elevacion piernas colgada|elevacion piernas barra|alzate gambe sbarra", { "": "f_Hanging_Leg_Raise" }],
    ["flexiones|flexiones brazos|lagartijas|liegestutz|liegestutze|liegestutzen|piegamenti|piegamenti braccia|flexao|flexao braco|flexao bracos|flexoes|flessioni|flessioni terra|flessioni braccia|flexao solo", { "": "f_Pushups", corps: "f_Pushups" }],
    ["rueda abdominal|roda abdominal|ruota addominale|bauchroller|bauchrad|roulette abdominale", { "": "f_Ab_Roller" }],
    ["giro ruso|giros rusos|abdominal russo|rotacao russa|russian twists|torsioni russe|twist ruso", { "": "f_Russian_Twist" }],
    ["laufband|tapis roulant|cinta|correr cinta|esteira|corrida esteira|caminadora|trotadora|banda correr|correr caminadora|tapis course", { "": "f_Running_Treadmill" }],
    ["cyclette|heimtrainer|bicicleta ergometrica|bicicleta fija|bicicleta estacionaria", { "": "f_Bicycling_Stationary" }],
    ["rudergerat|ruderergometer|rudermaschine|vogatore|remo ergometro", { "": "f_Rowing_Stationary" }],
    ["remo seco|remadora|maquina remo|remo indoor", { "": "?f_Rowing_Stationary" }],
    ["bergsteiger", { "": "f_Mountain_Climbers" }],
    ["escalador|escaladores", { "": "?f_Mountain_Climbers" }],
    ["banco plano|banca plana|pecho plano|flachbank|panca|bench|flat bench|flat press|flat bench press|distensioni|spinte panca piana|spinte", { "": "?bench_press", barre: "bench_press", halteres: "v_bench_press_halteres", smith: "v_bench_press_smith" }],
    ["kurzhantelbankdrucken|bankdrucken kurzhanteln|supino halter", { "": "v_bench_press_halteres" }],
    ["press cerrado|press agarre cerrado|panca stretta", { "": "?v_bench_press_prise_serree", barre: "v_bench_press_prise_serree", halteres: "f_Close-Grip_Dumbbell_Press", smith: "f_Smith_Machine_Close-Grip_Bench_Press" }],
    ["press banca agarre inverso|panca piana presa inversa|supino pegada invertida", { "": "f_cat_developpe_couche_prise_inversee_barre", barre: "f_cat_developpe_couche_prise_inversee_barre" }],
    ["brustdrucken|macchina petto|maquina pecho|supino articulado|supino vertical|brustpresse schrag", { "": "?chest_press" }],
    ["press suelo|supino chao|panca terra|bodendrucken", { "": "?f_cat_floor_press_barre", barre: "f_cat_floor_press_barre", halteres: "f_Dumbbell_Floor_Press", kettlebell: "f_cat_floor_press_kettlebell" }],
    ["fly|flys|flye|flyes", { "": "!v_pec_fly_machine_ecarte_halteres_couche", halteres: "v_pec_fly_machine_ecarte_halteres_couche", machine: "pec_fly_machine", poulie: "v_pec_fly_machine_poulies_vis_a_vis" }],
    ["aperturas declinadas|cristos declinados|crucifixo declinado|croci panca declinata", { "": "?f_Decline_Dumbbell_Flyes", halteres: "f_Decline_Dumbbell_Flyes" }],
    ["mariposa|pectoral|pettorali", { "": "?pec_fly_machine", machine: "pec_fly_machine" }],
    ["pectoral machine|pettorali macchina", { "": "?pec_fly_machine" }],
    ["cruces polea alta|cruces poleas altas|croci cavi alti|crossover polia alta", { "": "f_cat_ecarte_a_la_poulie_vis_a_vis_poulies_hautes" }],
    ["cruces polea baja|cruces poleas bajas|croci cavi bassi|crossover polia baixa", { "": "v_pec_fly_machine_poulies_basses_vers_le_haut" }],
    ["sentadilla sin peso|sentadillas sin peso|kniebeuge ohne gewicht|kniebeugen ohne gewicht|squat senza peso|agachamento sem peso", { "": "f_Bodyweight_Squat" }],
    ["sentadilla libre|sentadillas libres", { "": "?squat", barre: "squat", corps: "f_Bodyweight_Squat" }],
    ["sentadilla profunda|accosciata|kniebeuge tief|kniebeugen tief", { "": "?squat", barre: "?f_Barbell_Full_Squat" }],
    ["sentadilla salto|sentadillas salto|squat salto|agachamento salto|sprungkniebeuge|sprungkniebeugen", { "": "f_Freehand_Jump_Squat" }],
    ["sentadilla isometrica|sentadilla pared|wandsitzen|agachamento isometrico|agachamento parede|squat isometrico muro|wall sit", { "": "f_cat_squat_isometrique_contre_le_mur_chaise" }],
    ["sentadilla pistola|agachamento pistol", { "": "f_cat_squat_sur_une_jambe_pistol" }],
    ["einbeinige kniebeuge|einbeinige kniebeugen|sentadilla una pierna|agachamento unilateral", { "": "?f_cat_squat_sur_une_jambe_pistol" }],
    ["sissy kniebeuge|sissy kniebeugen|sentadilla sissy|agachamento sissy", { "": "f_cat_sissy_squat" }],
    ["agachamento afundo", { "": "?lunges" }],
    ["sentadilla zercher|agachamento zercher|zercher kniebeuge|zercher kniebeugen", { "": "f_Zercher_Squats" }],
    ["hack", { "": "?hack_squat", machine: "hack_squat" }],
    ["press pierna|press piernas", { "": "?leg_press" }],
    ["prensa horizontal|prensa pierna horizontal|prensa piernas horizontal|beinpresse horizontal|pressa orizzontale|pressa gambe orizzontale|leg press horizontal", { "": "f_cat_presse_a_cuisses_horizontale_machine_guidee" }],
    ["beinpresse sitzend|leg 180|leg press 180|prensa sentado", { "": "?f_cat_presse_a_cuisses_horizontale_machine_guidee" }],
    ["prensa una pierna|prensa unilateral|beinpresse einbeinig|einbeinige beinpresse|pressa monopodalica|leg press unilateral", { "": "f_cat_presse_a_cuisses_unilaterale" }],
    ["beinpresse eng", { "": "?v_leg_press_pieds_bas_et_serres" }],
    ["extension pierna unilateral|extension piernas unilateral|beinstrecker einbeinig|einbeiniger beinstrecker|extensora unilateral|cadeira extensora unilateral", { "": "v_leg_ext_unilateral" }],
    ["beinbeuger stehend|flexora pe|flexora vertical|femoral pie|curl femoral pie|curl femoral parado|flexora unilateral", { "": "?v_lying_leg_curl_debout_unilateral" }],
    ["mesa flexora unilateral|curl femoral tumbado una pierna", { "": "f_cat_leg_curl_unilateral_couche_machine" }],
    ["flexao nordica|curl nordico|nordico", { "": "f_cat_leg_curl_nordique_nordic_curl" }],
    ["mezzo stacco", { "": "?rdl" }],
    ["peso muerto piernas rigidas|peso muerto piernas estiradas|peso muerto pierna recta|kreuzheben gestreckte beine|kreuzheben gestreckten beinen|gestrecktes kreuzheben|stacco gambe tese|stacchi gambe tese", { "": "f_Stiff-Legged_Barbell_Deadlift", barre: "f_Stiff-Legged_Barbell_Deadlift", halteres: "f_cat_souleve_de_terre_jambes_tendues_halteres" }],
    ["peso muerto una pierna|peso muerto unilateral|kreuzheben einbeinig|einbeiniges kreuzheben|stacco monopodalico|stiff unilateral|stiff unilateral halter", { "": "?f_cat_souleve_de_terre_roumain_unilateral_haltere", halteres: "?f_cat_souleve_de_terre_roumain_unilateral_haltere" }],
    ["tijera", { "": "?lunges", barre: "?f_Barbell_Lunge", halteres: "?lunges" }],
    ["zancada lateral|zancadas laterales|desplante lateral|desplantes laterales|estocada lateral|estocadas laterales|seitliche ausfallschritte|ausfallschritte seitlich|affondi laterali|avanco lateral|afundo lateral", { "": "?f_cat_fentes_laterales_haltere", halteres: "f_cat_fentes_laterales_haltere", corps: "f_cat_fentes_laterales_au_poids_du_corps", barre: "?f_Barbell_Side_Split_Squat" }],
    ["affondi posto|zancada estatica|zancadas estaticas", { "": "?f_cat_split_squat_au_poids_du_corps", barre: "f_cat_split_squat_barre" }],
    ["subida cajon|subidas cajon|subida banco|subidas banco|step up|step ups|aufsteiger|salite box|salite step|salite panca|subida caixa|subida caixote", { "": "?f_Dumbbell_Step_Ups", halteres: "f_Dumbbell_Step_Ups", barre: "f_Barbell_Step_Ups", corps: "f_cat_montee_sur_banc_au_poids_du_corps", kettlebell: "f_cat_montee_sur_banc_kettlebell" }],
    ["hip thrust unilateral|elevacao pelvica unilateral|empuje cadera una pierna", { "": "v_hip_thrust_unilateral" }],
    ["patada gluteo|patadas gluteo|patada trasera|patada mula|patada burro|coice|gluteo|gluteo caneleira|coice caneleira|slanci|slanci posteriori|calci posteriori|calci indietro|kickback gluteo", { "": "?f_Glute_Kickback", poulie: "f_cat_kickback_fessier_poulie_cheville", machine: "f_cat_kickback_fessier_machine", smith: "f_cat_kickback_fessier_smith_machine_a_quatre_pattes", elastique: "f_cat_kickback_fessier_a_quatre_pattes_elastique" }],
    ["kickbacks|kickback", { poulie: "?f_cat_kickback_fessier_poulie_cheville" }],
    ["hidrante|hidrantes", { "": "f_cat_fire_hydrant_a_quatre_pattes" }],
    ["mollets", { "": "!calf_standing" }],
    ["gemelo una pierna|gemelos una pierna|pantorrilla una pierna|wadenheben einbeinig|einbeiniges wadenheben|panturrilha unilateral|mollets une jambe", { "": "?v_calf_standing_une_jambe_sur_une_marche" }],
    ["costurera|soleo|soleo maquina|banco soleo", { "": "?calf_seated" }],
    ["burrico|calf burro|donkey calf", { "": "f_Donkey_Calf_Raises" }],
    ["press militar parado|desenvolvimento militar pe|desenvolvimento pe", { "": "v_shoulder_press_barre_debout_militaire", barre: "v_shoulder_press_barre_debout_militaire", halteres: "f_Standing_Dumbbell_Press" }],
    ["frontdrucken|drucken stehend|spinte sopra testa|distensioni sopra testa|lento avanti piedi", { "": "?v_shoulder_press_barre_debout_militaire" }],
    ["lento|lento seduto|spinte spalle|spinte spalle seduto", { halteres: "v_shoulder_press_halteres_assis" }],
    ["desenvolvimento articulado|pressa spalle|desenvolvimento maquina articulada", { "": "?shoulder_press" }],
    ["press unilateral hombro|press hombro unilateral|press hombro una mano|desenvolvimento unilateral", { "": "?f_Dumbbell_One-Arm_Shoulder_Press", halteres: "f_Dumbbell_One-Arm_Shoulder_Press" }],
    ["press nuca|press trasnuca|press tras nuca|press militar nuca|press militar tras nuca|press militar trasnuca|nackendrucken|lento dietro|desenvolvimento tras|desenvolvimento nuca|desenvolvimento atras nuca", { "": "f_cat_developpe_derriere_la_nuque_barre", barre: "f_cat_developpe_derriere_la_nuque_barre" }],
    ["nackenpresse", { "": "?f_cat_developpe_derriere_la_nuque_barre" }],
    ["laterales", { "": "?lat_raise_db", halteres: "lat_raise_db", poulie: "lat_raise_cable", machine: "v_lat_raise_cable_machine_elevations_laterales" }],
    ["alzate laterali basso", { poulie: "lat_raise_cable" }],
    ["elevaciones laterales sentado|seitheben sitzend|alzate laterali seduto|elevacao lateral sentado", { "": "f_cat_elevations_laterales_assis_halteres", halteres: "f_cat_elevations_laterales_assis_halteres" }],
    ["elevacion lateral una mano|elevacion lateral un brazo|elevacion lateral unilateral|elevaciones laterales una mano|elevaciones laterales unilateral|seitheben einarmig|einarmiges seitheben|alzate laterali un braccio|alzate laterali singolo|elevacao lateral unilateral", { "": "?f_cat_elevation_laterale_unilaterale_haltere", halteres: "f_cat_elevation_laterale_unilaterale_haltere", poulie: "?lat_raise_cable" }],
    ["elevacion frontal disco|elevaciones frontales disco|frontheben scheibe|alzate frontali disco|elevacao frontal anilha", { "": "f_Front_Plate_Raise" }],
    ["elevacao frontal corda|elevacion frontal cuerda", { "": "?f_Front_Cable_Raise" }],
    ["pajaros sentado|pajaro sentado|alzate posteriori seduto", { "": "f_Seated_Bent-Over_Rear_Delt_Raise" }],
    ["remo pie|remo parado|remada pe", { "": "?f_Upright_Barbell_Row", barre: "?f_Upright_Barbell_Row", halteres: "?f_cat_rowing_menton_halteres", poulie: "?f_Upright_Cable_Row" }],
    ["face pull|facepull|facepulls|face pulls|tiron cara|tirones cara|jalon cara|jalones cara|jalon cara cuerda|gesichtsziehen|puxada cara|puxada rosto|puxada face", { "": "face_pull", poulie: "face_pull", elastique: "f_cat_face_pull_elastique" }],
    ["lat pulldown|lat pull down|lat pulldowns", { machine: "!v_lat_pulldown_pron_tirage_convergent" }],
    ["puxada articulada", { "": "?v_lat_pulldown_pron_tirage_convergent" }],
    ["jalon nuca|jalon trasnuca|jalon tras nuca|jalon pecho tras nuca|latzug nacken|latzug in nacken|lat machine dietro|lat machine dietro nuca|lat machine nuca|puxada atras|puxada nuca|puxada tras|pulley costas|pulley atras|pulley nuca", { "": "f_cat_tirage_vertical_derriere_la_nuque_poulie", poulie: "f_cat_tirage_vertical_derriere_la_nuque_poulie" }],
    ["jalon unilateral|jalon una mano|jalon un brazo|latzug einarmig|einarmiger latzug|lat machine un braccio|puxada unilateral", { "": "v_lat_pulldown_pron_un_bras", poulie: "v_lat_pulldown_pron_un_bras" }],
    ["jalon brazos rectos|jalon brazos extendidos|pulldown braccia tese|pulldown braco estendido|pulldown bracos estendidos|uberzuge kabelzug|uberzuge am kabelzug|jalon brazo recto", { "": "v_lat_pulldown_pron_bras_tendus_pull_over", poulie: "v_lat_pulldown_pron_bras_tendus_pull_over" }],
    ["pulldown corda|pulldown cuerda", { "": "f_Rope_Straight-Arm_Pulldown" }],
    ["pullover|pull over|uberzug|uberzuge", { "": "?f_cat_pull_over_haltere", halteres: "f_cat_pull_over_haltere", barre: "f_cat_pull_over_barre", machine: "f_cat_pull_over_machine", poulie: "?v_lat_pulldown_pron_bras_tendus_pull_over", elastique: "f_cat_pull_over_elastique" }],
    ["barra fija", { "": "?pull_up" }],
    ["dominadas agarre neutro|dominadas neutras|klimmzuge neutraler griff|klimmzuge neutral|trazioni presa neutra|barra fixa pegada neutra|barra fixa neutra", { "": "f_cat_tractions_prise_neutre" }],
    ["dominadas agarre cerrado|klimmzuge eng|klimmzuge enger griff|trazioni presa stretta|barra fixa pegada fechada", { "": "f_cat_tractions_prise_serree" }],
    ["dominadas negativas|klimmzuge negativ|negative klimmzuge|trazioni negative|barra fixa negativa", { "": "f_cat_tractions_negatives" }],
    ["remo bajo|low row|pulley|rudern eng|remada fechada", { "": "?row_neutral_close", poulie: "row_neutral_close", machine: "?v_row_neutral_close_machine_appui_poitrine" }],
    ["pulley alto", { "": "?lat_pulldown_pron" }],
    ["rudern breit|remada aberta|remo abierto|remo agarre ancho", { "": "?row_pron_wide", poulie: "row_pron_wide", barre: "v_row_pron_wide_rowing_barre_prise_large" }],
    ["remada articulada", { "": "?f_Leverage_Iso_Row" }],
    ["remo alto", { machine: "?f_Leverage_High_Row" }],
    ["remada cavalo|remada cavalo barra", { "": "?f_T-Bar_Row_with_Handle" }],
    ["remo invertido|remada invertida|trazioni orizzontali|trazioni australiane|dominadas australianas|australische klimmzuge", { "": "f_Inverted_Row" }],
    ["rematore inverso|remo inverso", { "": "?f_Inverted_Row" }],
    ["remo supino|remo supinado|remo inclinado supino|remada curvada supinada|remada supinada|rudern untergriff|rudern im untergriff|rematore supino", { "": "?f_cat_rowing_penche_supination_barre", barre: "f_cat_rowing_penche_supination_barre" }],
    ["remo banco inclinado|remada banco inclinado|rematore panca inclinata|rudern schragbank|brustgestutztes rudern", { "": "?f_cat_rowing_poitrine_appuyee_sur_banc_incline_halteres", halteres: "f_cat_rowing_poitrine_appuyee_sur_banc_incline_halteres" }],
    ["remo acostado|remo banco|bankziehen", { "": "?f_cat_rowing_seal_barre_buste_a_plat" }],
    ["remo pendlay|remada pendlay|pendlay rudern|rudern pendlay|rematore pendlay", { "": "f_cat_rowing_pendlay_barre", barre: "f_cat_rowing_pendlay_barre" }],
    ["kurzhantelrudern|remada livre", { "": "?db_row" }],
    ["biceps maquina|maquina biceps|bizepsmaschine", { "": "v_bayesian_curl_curl_machine" }],
    ["kabelcurl|kabelcurls", { "": "v_bayesian_curl_curl_face_a_la_poulie" }],
    ["curl alterno|curl alternado|curl biceps alterno|curl biceps alternado|curl alternati|rosca alternada", { "": "f_Dumbbell_Alternate_Bicep_Curl", halteres: "f_Dumbbell_Alternate_Bicep_Curl" }],
    ["rosca simultanea|curl simultaneo", { "": "f_cat_curl_halteres_simultane" }],
    ["rosca 21|curl 21", { "": "?f_cat_curl_21_barre" }],
    ["spidercurl|spidercurls|spider curls|curl arana|rosca aranha|rosca spider", { "": "f_Spider_Curl" }],
    ["martillo|martillos|martelo|martello|hammer|hammers", { "": "?v_hammer_rope_curl_marteau_halteres", halteres: "v_hammer_rope_curl_marteau_halteres", poulie: "hammer_rope" }],
    ["curl martillo cruzado|martillo cruzado|rosca martelo cruzada", { "": "v_hammer_rope_marteau_croise" }],
    ["rosca scott unilateral|curl predicador una mano", { "": "?v_preacher_curl_unilateral_haltere", halteres: "v_preacher_curl_unilateral_haltere" }],
    ["handgelenkcurl|handgelenkcurls|handgelenkscurls|unterarmcurl|unterarmcurls|flexion muneca|flexiones muneca|curl muneca|curl munecas|rosca punho|flexao punho|curl polsi|curl antebrazo", { "": "?f_cat_curl_poignets_barre", barre: "f_cat_curl_poignets_barre", halteres: "f_cat_curl_poignets_halteres", poulie: "f_Cable_Wrist_Curl" }],
    ["handgelenkstrecken|extension muneca|extension antebrazo|extensao punho|rosca punho inversa|extension poignets", { "": "?f_cat_extension_des_poignets_barre", barre: "f_cat_extension_des_poignets_barre", halteres: "f_cat_extension_des_poignets_halteres" }],
    ["tricipiti|triceps|tricep", { poulie: "?f_cat_extension_poulie_haute_barre_droite", machine: "?v_tri_oh_cable_machine_triceps", barre: "?f_cat_extension_poulie_haute_barre_droite" }],
    ["trizepsmaschine|maquina triceps", { "": "v_tri_oh_cable_machine_triceps" }],
    ["trizepsdrucken einarmig|einarmiges trizepsdrucken|extension triceps una mano polea|triceps polea una mano|triceps unilateral polia", { "": "tri_push_uni" }],
    ["triceps polea agarre inverso|triceps agarre inverso|trizepsdrucken untergriff|triceps inverso|triceps polia inverso", { "": "?v_tri_push_uni_prise_inversee" }],
    ["leg curl|curl leg|leg curls|hamstring curl|hamstring curls|ham curl|ham curls", { "": "!seated_leg_curl", machine: "!seated_leg_curl", elastique: "?f_cat_leg_curl_elastique", halteres: "?f_cat_leg_curl_haltere_entre_les_pieds", poulie: "?f_cat_leg_curl_poulie_cheville" }], // assis ou couché : le nom ne le dit pas
    ["etirements|etirement", { "": "!f_cat_etirement_des_pectoraux_contre_un_mur" }],
    ["press frances", { barre: "f_cat_barre_au_front_barre_droite", ez: "v_tri_oh_cable_barre_ez_couche_skull_crusher", halteres: "?f_cat_extension_couche_halteres" }],
    ["trizepsdrucken liegend|extension triceps tumbado|extension triceps acostado|extension tricep acostado|extensiones triceps tumbado|extension triceps acostada", { "": "?v_tri_oh_cable_barre_ez_couche_skull_crusher", ez: "v_tri_oh_cable_barre_ez_couche_skull_crusher", barre: "f_cat_barre_au_front_barre_droite", halteres: "f_cat_extension_couche_halteres", poulie: "f_Cable_Lying_Triceps_Extension" }],
    ["triceps testa polia", { "": "f_Cable_Lying_Triceps_Extension" }],
    ["kickback triceps|triceps kickback|tricep kickback|kickback tricipiti", { "": "!v_tri_push_uni_kickback_haltere", halteres: "v_tri_push_uni_kickback_haltere", poulie: "f_cat_kickback_poulie", elastique: "f_cat_kickback_elastique" }],
    ["fondos asistidos|fondos asistidos maquina|dips asistidos|dips assistidos|dip assistiti|dips assistiti|dips assistiert|assistierte dips|paralela graviton|paralelas graviton|mergulho assistido", { "": "f_cat_dips_assistes_machine" }],
    ["crunch|crunches", { "": "f_Crunches", poulie: "cable_crunch", machine: "v_cable_crunch_crunch_machine" }],
    ["abdominales polea alta|abdominal polia alta", { "": "cable_crunch" }],
    ["abdominales peso|abdominal peso|abdominal carga|abdominal disco", { "": "?v_cable_crunch_crunch_leste_au_sol" }],
    ["bicicleta abdominal|abdominal bicicleta|abdominales bicicleta|bicicletta addominale|fahrrad crunch|fahrrad crunches", { "": "f_cat_crunch_bicyclette" }],
    ["abdominal declinado|abdominales declinados|abdominales banco declinado|crunch declinado", { "": "?f_Decline_Crunch" }],
    ["abdominal infra|infra|abdominales inferiores", { "": "?f_cat_releve_de_jambes_au_sol" }],
    ["abdominal infra barra|infra barra", { "": "?f_Hanging_Leg_Raise" }],
    ["abdominal obliquo|oblicuos|abdominales oblicuos|abdominal obliquos", { "": "?f_Oblique_Crunches" }],
    ["abdominal remador", { "": "?f_Seated_Leg_Tucks" }],
    ["abdominal canivete|klappmesser|navajas abdominales", { "": "f_cat_v_up_releve_jambes_et_buste" }],
    ["crunch inverso|crunch invertido|reverse crunches|abdominal reverso", { "": "f_Reverse_Crunch" }],
    ["sit ups|situps|sit up", { "": "f_Sit-Up" }],
    ["bauchmaschine|maquina abdominales|bauchpresse maschine", { "": "v_cable_crunch_crunch_machine" }],
    ["elevacion piernas|elevacion pierna|elevaciones pierna|elevaciones piernas|beinheben|sollevamento gambe|alzate gambe|elevacao pernas", { "": "?f_cat_releve_de_jambes_au_sol" }],
    ["elevacion piernas tumbado|elevacion piernas acostado|beinheben liegend|liegendes beinheben|elevacao pernas solo|elevacao pernas deitado", { "": "f_cat_releve_de_jambes_au_sol" }],
    ["elevacion rodillas colgado|knieheben hangend|hangendes knieheben|ginocchia petto sbarra|elevacao joelhos barra", { "": "f_cat_releve_de_genoux_suspendu_barre" }],
    ["elevacion rodillas|knieheben|elevacao joelhos|ginocchia petto", { "": "?f_cat_releve_de_genoux_suspendu_barre" }],
    ["lenador|holzhacker|holzfaller|boscaiolo|lenhador", { "": "?f_Standing_Cable_Wood_Chop", poulie: "f_Standing_Cable_Wood_Chop", halteres: "f_cat_bucheron_haltere", elastique: "f_cat_bucheron_elastique" }],
    ["rumpfdrehen|rotacion tronco|rotazione busto|rotacao tronco", { "": "?f_cat_rotation_du_tronc_machine", machine: "f_cat_rotation_du_tronc_machine" }],
    ["seitbeugen|flexion lateral|flexiones laterales|inclinazioni laterali|flexao lateral", { "": "?f_Dumbbell_Side_Bend", halteres: "f_Dumbbell_Side_Bend", poulie: "f_cat_flexion_laterale_poulie", barre: "f_Barbell_Side_Bend" }],
    ["extension espalda|extensiones espalda|ruckenstrecken|estensioni schiena|extensao coluna|extensao costas|banco romano|silla romana", { "": "?back_ext", machine: "f_cat_extension_lombaire_machine_guidee" }],
    ["hiperextension inversa|hiperextensiones inversas|reverse hyperextension|iperestensioni inverse|hiperextensao reversa", { "": "v_back_ext_reverse_hyper" }],
    ["apoio", { "": "?f_Pushups" }],
    ["flexiones diamante|lagartijas diamante|piegamenti diamante|flessioni diamante|flexao diamante|diamant liegestutze", { "": "f_cat_pompes_diamant" }],
    ["enge liegestutze|liegestutze eng|flexiones cerradas|lagartijas cerradas|flexao fechada", { "": "f_Push-Ups_-_Close_Triceps_Position" }],
    ["flexiones declinadas|lagartijas declinadas|flexao declinada|flexao braco declinada|piegamenti declinati", { "": "f_Decline_Push-Up" }],
    ["flexiones inclinadas|lagartijas inclinadas|flexao inclinada|flexao braco inclinada|piegamenti inclinati", { "": "f_Incline_Push-Up" }],
    ["flexiones lastradas|flexiones lastre|lagartijas peso|liegestutze gewicht|piegamenti zavorrati|flexao peso|flexao carga", { "": "f_cat_pompes_lestees" }],
    ["flexiones rodillas|flexiones apoyando rodillas|lagartijas rodillas|liegestutze knien|knieliegestutze|flessioni ginocchia|flessioni sulle ginocchia|piegamenti ginocchia|flexao joelhos|flexao joelho|flexao joelhos apoiados", { "": "f_cat_pompes_sur_les_genoux" }],
    ["caminar cinta|caminar caminadora|caminhada esteira|gehen laufband", { "": "f_Walking_Treadmill" }],
    ["correr|laufen|joggen|trote|trotar|corsa|corrida|carrera", { "": "?f_cat_course_a_pied_exterieur" }],
    ["caminar|caminata|gehen|spazieren|camminata|camminare|caminhada", { "": "?f_cat_marche_rapide_exterieur" }],
    ["bicicleta|bici|fahrrad|radfahren|bicicletta|bike", { "": "?f_Bicycling" }],
    ["bicicleta reclinada|liegerad|cyclette orizzontale|bicicleta horizontal", { "": "f_Recumbent_Bike" }],
    ["bici spinning|bicicleta spinning|spinning", { "": "f_cat_spinning_velo_de_biking" }],
    ["crosstrainer|cross trainer|ellipsentrainer|eliptica|eliptico|ellittica|transport", { "": "f_Elliptical_Trainer" }],
    ["escalera|escaleras|escaladora|treppensteigen|treppe|scale|escada", { "": "?f_cat_machine_a_escaliers_stairmaster" }],
    ["comba|saltar cuerda|saltar comba|salto cuerda|brincar cuerda|seilspringen|seilhupfen|salto corda|salti corda|pular corda", { "": "f_Rope_Jumping" }],
    ["natacion|nadar|schwimmen|nuoto|natacao|nage", { "": "?f_cat_natation_crawl" }],
    ["paseo granjero|caminata granjero|farmers walk|farmers carry|camminata contadino|caminhada fazendeiro|bauerngang", { "": "f_Farmers_Walk", halteres: "f_cat_marche_du_fermier_halteres", kettlebell: "f_cat_marche_du_fermier_kettlebells", trap: "f_cat_marche_du_fermier_trap_bar" }],
    ["balanceo|balanceos|swing|swings|columpio", { kettlebell: "f_cat_swing_a_deux_mains_kettlebell", halteres: "f_cat_swing_haltere" }],
    ["cargada|umsetzen|girata|clean", { "": "?f_Clean", halteres: "?f_Dumbbell_Clean", kettlebell: "?f_cat_epaule_kettlebell" }],
    ["cargada potencia", { "": "f_Power_Clean" }],
    ["arrancada|arranque|rei en|reissen|strappo|arranco", { "": "?f_Snatch" }],
    ["dos tiempos|envion|cargada envion|sto en|stossen|slancio|arremesso", { "": "?f_Clean_and_Jerk" }],
    ["salto cajon|saltos cajon|kastensprung|kastensprunge|salti scatola|salti sulla scatola|salti box|salto caixa|salto caixote", { "": "f_cat_saut_sur_box_box_jump" }],
    ["saltos tijera|saltos estrella|hampelmann|hampelmanner|polichinelo|polichinelos", { "": "f_cat_jumping_jacks" }],
    ["tijeras|tesouras|forbici", { "": "?f_Scissor_Kick" }],
    ["rotacion externa|au enrotation|aussenrotation|rotazioni esterne|rotazione esterna|rotacao externa", { "": "?f_External_Rotation_with_Cable", poulie: "f_External_Rotation_with_Cable", elastique: "f_External_Rotation_with_Band", halteres: "?f_External_Rotation" }],
    ["gato vaca|gato y vaca|gato camello|katze kuh|gatto mucca", { "": "f_cat_chat_vache_cat_cow" }],
    ["kafer", { "": "f_Dead_Bug" }],
  ];
  const PETITS = /\b(de|del|da|do|dos|das|della|delle|di|la|el|le|los|las|en|em|no|na|con|com|mit|an|am|der|dem|die|das|den|im|a|al|alla|alle|ai|agli|su|sulla|sulle|per|por|para|nas|nos|ao|auf|in|sul|sui)\b/g;
  const court = n => n.replace(PETITS, " ").replace(/ +/g, " ").trim();
  const M_IDX = Object.create(null); MOUV.forEach(([noms, ids]) => noms.split("|").forEach(x => { const k = court(x); if (!(k in M_IDX)) M_IDX[k] = ids; }));
  // nom normalisé → { id, sure } ; mat : le matériel déjà retiré du nom ("" : aucun)
  function mouvId(n, mat) { const o = M_IDX[court(n)], id = o && o[mat || ""]; return id ? { id: id.replace(/^[?!]/, ""), sure: !/^[?!]/.test(id), doute: id[0] === "!" } : null; }
  return { LB, decode, parseCSV, sepOf, norm, num, dur, date, dayFirstOf, dateInfo, read, reread, guessCols, colsOk, colsMissing, FIELDS, READERS, unitInfo, useful, group, dups, weird, tableId, mouvId, MOUV, TABLE, rirOf };
})();
if (typeof module !== "undefined" && module.exports) module.exports = IMP;
