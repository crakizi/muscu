// Amis — notifications sur le téléphone (Web Push). PRÉPARÉ, PAS DÉPLOYÉ (05/12/2026).
// Pour l'instant, l'app montre une pastille dans Profil › Amis (table public.fr_notifs, remplie par le serveur).
// Cette fonction enverra la même chose en notification quand les 4 morceaux suivants existeront :
//   1. clés VAPID dans les secrets Supabase (Edge Functions › Secrets) : VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY,
//      VAPID_SUBJECT (ex. « mailto:… » ou l'adresse du site) — JAMAIS dans le dépôt ;
//   2. l'app qui s'abonne (PushManager.subscribe avec la clé publique) et range l'abonnement dans public.fr_push_subs ;
//   3. un gestionnaire « push » dans sw.js qui affiche la notification (Design / Coordination) ;
//   4. un Database Webhook : table public.fr_notifs, événement INSERT, type « Supabase Edge Functions » → fr-push,
//      HTTP Headers › « Add secret key ». Déployer avec verify_jwt = false (la fonction vérifie elle-même la clé).
// Rien de personnel n'est envoyé : seulement « X a réagi 🔥 à ta séance », etc. Les réglages (demandes, réactions,
// commentaires, relances) et les blocages sont déjà appliqués par le SQL avant que la ligne fr_notifs existe.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const env = (k: string) => Deno.env.get(k) || "";
function secretKey(): string {
  try { const k = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}"); if (k.default) return k.default; } catch (_) { /* ancien format */ }
  return env("SUPABASE_SERVICE_ROLE_KEY");
}
const TEXT: Record<string, (who: string, e: string) => string> = {
  request: (w) => `${w} veut devenir ton ami`,
  accept: (w) => `${w} a accepté ta demande`,
  reaction: (w, e) => `${w} a réagi ${e || "👍"} à ta publication`,
  comment: (w) => `${w} a commenté ta publication`,
  reply: (w) => `${w} t'a répondu`,
  nudge: (w) => `${w} te motive : on y retourne ? 💪`,
};

Deno.serve(async (req) => {
  const key = secretKey();
  const got = req.headers.get("apikey") || (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!key || got !== key) return new Response("refusé", { status: 401 });
  const pub = env("VAPID_PUBLIC_KEY"), priv = env("VAPID_PRIVATE_KEY"), subj = env("VAPID_SUBJECT");
  if (!pub || !priv || !subj) return Response.json({ sent: 0, why: "clés VAPID absentes des secrets" });

  const body = await req.json().catch(() => null);
  const n = body && body.type === "INSERT" && body.table === "fr_notifs" ? body.record : null;
  if (!n || !TEXT[n.kind]) return Response.json({ sent: 0, why: "pas une notification Amis" });

  const db = createClient(env("SUPABASE_URL"), key, { auth: { persistSession: false } });
  const { data: who } = await db.from("fr_profiles").select("name, pseudo").eq("user_id", n.actor).maybeSingle();
  const name = (who && (who.name || (who.pseudo ? "@" + who.pseudo : ""))) || "Un ami";
  const { data: subs } = await db.from("fr_push_subs").select("endpoint, p256dh, auth").eq("user_id", n.user_id);
  if (!subs || !subs.length) return Response.json({ sent: 0, why: "aucun appareil abonné" });

  webpush.setVapidDetails(subj, pub, priv);
  const msg = JSON.stringify({ title: "Amis", body: TEXT[n.kind](name, n.emoji || ""), tag: `fr-${n.kind}-${n.share_id || n.actor}`, url: "./#amis" });
  let sent = 0;
  for (const s of subs) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, msg, { TTL: 86400 });
      sent++;
    } catch (e) {
      const st = (e as { statusCode?: number }).statusCode;
      if (st === 404 || st === 410) await db.from("fr_push_subs").delete().eq("user_id", n.user_id).eq("endpoint", s.endpoint); // appareil désabonné
    }
  }
  return Response.json({ sent });
});
