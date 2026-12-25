// Begrenzung gegen zu viele Versuche über das optionale D1-Binding RATE_DB (Tabelle: tools/ratelimit.sql).
// Ohne Binding, ohne SESSION_SECRET oder bei einem Datenbankfehler wird nicht begrenzt: alles läuft wie bisher.
// Gespeichert werden nur HMAC-Werte, nie IP-Adressen oder E-Mail-Adressen im Klartext.
import { b64u, enc, hmacKey } from "./auth.js";

const now = () => Math.floor(Date.now() / 1000);

// IPv6-Anschlüsse bekommen meist ein ganzes /64-Netz: nur die ersten vier Blöcke zählen
export function normalizeIp(ip) {
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [head, tail] = ip.toLowerCase().split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const gap = tail === undefined ? 0 : 8 - left.length - right.length;
  const blocks = [...left, ...Array(Math.max(0, gap)).fill("0"), ...right];
  return blocks.slice(0, 4).map((b) => b.replace(/^0+(?=.)/, "")).join(":") + "::/64";
}

async function hashKey(secret, scope, kind, value) {
  const data = enc.encode(`ratelimit|${scope}|${kind}|${value}`);
  return b64u(await crypto.subtle.sign("HMAC", await hmacKey(secret), data));
}

// Zählt den Versuch (atomar) und liefert { blocked, retryAfter, refund }.
//   rules: { ip: { max, seconds }, email: { max, seconds } }
//   refund(): Versuch zurücknehmen, z. B. nach erfolgreichem Login
export async function limitAttempts({ request, env }, scope, email, rules) {
  const open = { blocked: false, retryAfter: 0, refund: async () => {} };
  const db = env.RATE_DB;
  if (!db || !env.SESSION_SECRET) return open;

  const ip = request.headers.get("CF-Connecting-IP");
  const counted = [];
  const refund = async () => {
    if (!counted.length) return;
    try {
      await db.batch(counted.map((id) => db.prepare("UPDATE rate_limits SET n = MAX(n - 1, 0) WHERE id = ?").bind(id)));
    } catch (err) {
      console.error("Rate-Limit: Zurücknehmen fehlgeschlagen", err);
    }
  };

  try {
    // Abgelaufene Einträge bei jeder Anfrage löschen
    await db.prepare("DELETE FROM rate_limits WHERE expires <= ?").bind(now()).run();

    // Erst die IP: Wer gesperrt ist, verbraucht keine Versuche fremder E-Mail-Adressen
    for (const [kind, value] of [["ip", ip && normalizeIp(ip)], ["email", email]]) {
      const rule = rules[kind];
      if (!rule || !value) continue;
      const id = await hashKey(env.SESSION_SECRET, scope, kind, value);
      const row = await db.prepare(
        "INSERT INTO rate_limits (id, n, expires) VALUES (?, 1, ?) ON CONFLICT (id) DO UPDATE SET n = n + 1 RETURNING n, expires"
      ).bind(id, now() + rule.seconds).first();
      counted.push(id);
      if (row.n > rule.max) {
        return { blocked: true, retryAfter: Math.max(1, row.expires - now()), refund };
      }
    }
  } catch (err) {
    console.error("Rate-Limit: Datenbank nicht nutzbar, Anfrage wird durchgelassen", err);
    return open;
  }
  return { blocked: false, retryAfter: 0, refund };
}

export const tooMany = (retryAfter) =>
  Response.json({ ok: false, error: "too_many" }, { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": String(retryAfter) } });
