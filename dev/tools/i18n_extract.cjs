// Relève dans le code les textes français pas encore dans les dictionnaires, même ceux qu'aucun écran d'essai n'ouvre (langues, 27/12).
//   node tools/i18n_extract.cjs web|mobile sortie.json [langue]      ( ${…} du code devient ⟦expression⟧ )
const fs = require("fs"), path = require("path"), vm = require("vm"), D = path.dirname(__dirname);
const find = p => { for (const r of [path.join(D, "../mobile"), path.join(D, "../../../../mobile"), path.join(D, "../../mobile")]) { const q = path.join(r, "node_modules", p); if (fs.existsSync(q)) return q; } throw new Error("npm ci dans mobile/ d'abord : " + p); };
const parser = require(find("@babel/parser"));
const [mode = "web", out = "", lang = "en-US"] = process.argv.slice(2);
const dicts = {}; for (const f of fs.readdirSync(D + "/i18n").sort()) if (f.endsWith(".json") && !f.startsWith("_")) Object.assign(dicts[f.split(".")[0]] = dicts[f.split(".")[0]] || {}, JSON.parse(fs.readFileSync(D + "/i18n/" + f, "utf8")));
const src = fs.readFileSync(D + "/src/i18n.js", "utf8"), core = src.slice(src.indexOf("// ----- noyau"), src.indexOf("// ----- fin du noyau -----"));
const ctx = vm.createContext({ Intl, I18N_DICTS: dicts, console }); vm.runInContext(core + ";this.T=i18nTr0;this.C=i18nChain;this.Q=I18N;", ctx); ctx.Q.quiet = 1; const chain = ctx.C(lang);
const FRW = /\b(le|la|les|un|une|des|du|de|et|ou|ton|ta|tes|mon|ma|mes|ce|cette|pas|pour|par|sur|avec|sans|dans|en|au|aux|est|sont|tu|je|il|plus|moins|tout|jour|jours|semaine|mois|heure|aucun|aucune|voir|encore|depuis|fois)\b/i;
const looksText = (s, inTag) => { const x = s.replace(/⟦[^⟧]*⟧/g, " ").trim(); if (!/[A-Za-zÀ-ÿ]{2,}/.test(x)) return false; if (/^[a-z0-9_.\-#/:;=&?%+*()\[\]{}|\\^$,!<>"']+$/i.test(x) && !/ /.test(x)) return inTag || (/^[A-ZÀ-Ý][a-zà-ÿ]{2,}$/.test(x)); return inTag || /[À-ÿœŒ]/.test(x) || FRW.test(x) || /^[A-ZÀ-Ý][a-zà-ÿ]+( |$)/.test(x); };
const res = new Map(); let total = 0;
const add = (s, file, line, inTag) => { s = s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim(); if (!s || !looksText(s, inTag)) return; total++;
  const probe = s.replace(/⟦[^⟧]*⟧/g, "7"); const probe2 = s.replace(/⟦[^⟧]*⟧/g, "Zzz"); if (ctx.T(probe, chain, lang, 0) !== null || (s.includes("⟦") && ctx.T(probe2, chain, lang, 0) !== null)) return; if (!res.has(s)) res.set(s, `${file}:${line}`); };
const html = (s, file, line) => { if (!/<\/?[a-z]/i.test(s)) return add(s, file, line, false);
  for (const m of s.matchAll(/(?:aria-label|title|placeholder)="([^"]*)"/g)) add(m[1], file, line, true);
  s.replace(/^[^<]*?"[^<>]*>/, m => (/=/.test(m) ? "<x>" : m)).replace(/<[^>]*(>|$)/g, "\u0001").split("\u0001").forEach(x => add(x, file, line, true)); };
const skipCall = /^(querySelector|querySelectorAll|getElementById|addEventListener|closest|matches|setItem|getItem|require|RegExp|match|test|split|startsWith|endsWith|includes|indexOf|lastIndexOf|replace|getContext|createElement)$/;
function walk(n, file, code, par) { if (!n || typeof n !== "object") return; if (Array.isArray(n)) return n.forEach(x => walk(x, file, code, par)); if (!n.type) return;
  const line = n.loc && n.loc.start.line;
  if (n.type === "ImportDeclaration" || n.type === "TSLiteralType" || n.type === "RegExpLiteral") return;
  if (n.type === "CallExpression") { const c = n.callee, nm = c.name || (c.property && c.property.name); if (skipCall.test(nm || "")) { walk(c, file, code, n); n.arguments.forEach(a => { if (a.type !== "StringLiteral") walk(a, file, code, n); }); return; } }
  if (n.type === "ObjectProperty" && !n.computed) return walk(n.value, file, code, n);
  if (n.type === "BinaryExpression" && /^[!=]==?$/.test(n.operator)) { [n.left, n.right].forEach(x => { if (x.type !== "StringLiteral") walk(x, file, code, n); }); return; }
  if (n.type === "SwitchCase") return walk(n.consequent, file, code, n);
  if (n.type === "MemberExpression" && n.computed && n.property.type === "StringLiteral") return walk(n.object, file, code, n);
  if (n.type === "StringLiteral") { if (par && par.type === "JSXAttribute" && !/label|title|placeholder|hint|text|sub/i.test(par.name.name)) return; html(n.value, file, line); return; }
  if (n.type === "JSXText") return add(n.value, file, line, true);
  if (n.type === "TemplateLiteral") { let s = ""; n.quasis.forEach((q, i) => { s += q.value.cooked; if (n.expressions[i]) { const e = n.expressions[i]; s += "⟦" + code.slice(e.start, e.end).replace(/[<>⟦⟧"]/g, "'").replace(/\s+/g, " ").slice(0, 60) + "⟧"; } }); html(s, file, line); n.expressions.forEach(x => walk(x, file, code, n)); return; }
  if (n.type === "JSXElement") { let s = "", mix = false, t = false; for (const c of n.children) { if (c.type === "JSXText") { s += c.value; if (/[A-Za-zÀ-ÿ]/.test(c.value)) t = true; } else if (c.type === "JSXExpressionContainer" && c.expression.type !== "JSXEmptyExpression") { s += "⟦" + code.slice(c.expression.start, c.expression.end).replace(/\s+/g, " ").slice(0, 60) + "⟧"; mix = true; } else mix = mix; }
    if (t && mix) { add(s, file, line, true); walk(n.openingElement, file, code, n); n.children.forEach(c => { if (c.type !== "JSXText") walk(c, file, code, n); }); return; } }
  for (const k in n) if (k !== "loc" && k !== "leadingComments" && k !== "trailingComments" && k !== "innerComments") { const v = n[k]; if (v && typeof v === "object") walk(v, file, code, n); } }
const files = []; const ls = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== "node_modules") ls(p); } else if (/\.(js|tsx?)$/.test(e.name) && !/\.test\.|i18n|\.d\.ts$|viewer\.js/.test(e.name)) files.push(p); });
ls(mode === "web" ? D + "/src" : path.join(D, "../mobile/src"));
for (const f of files) { const code = fs.readFileSync(f, "utf8"); const ast = parser.parse(code, { sourceType: "unambiguous", errorRecovery: true, plugins: /\.tsx?$/.test(f) ? ["typescript", "jsx"] : [] }); walk(ast.program.body, path.basename(f), code, null); }
const by = {}; for (const [s, w] of res) (by[w.split(":")[0]] = by[w.split(":")[0]] || []).push(s);
if (out) fs.writeFileSync(out, JSON.stringify([...res].map(([s, w]) => ({ s, w })), null, 0));
console.log(`${mode} : ${res.size} textes sans traduction sur ${total} relevés`); console.log(Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([f, a]) => f + " " + a.length).join(", "));
