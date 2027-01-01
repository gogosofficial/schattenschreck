import { checkLogin, makeSession, cookie, TTL } from "../../lib/auth.js";
import { limitAttempts, tooMany } from "../../lib/ratelimit.js";
import { teamLoginAn } from "../../lib/teamlogin.js";

// Fehlversuche pro 15 Minuten. Die Grenze pro E-Mail ist deutlich höher als die pro IP,
// damit niemand mit absichtlichen Fehlversuchen andere aus dem Team aussperren kann.
const LIMITS = { ip: { max: 15, seconds: 900 }, email: { max: 60, seconds: 900 } };

export async function onRequestPost({ request, env }) {
  if (!teamLoginAn(env)) return new Response("Not Found", { status: 404 });
  // CSRF-Schutz: nur Anfragen von der eigenen Seite
  if (request.headers.get("Origin") !== new URL(request.url).origin) return new Response("Forbidden", { status: 403 });
  let b;
  try { b = await request.json(); } catch { return new Response("Bad Request", { status: 400 }); }
  if (!b || typeof b !== "object" || Array.isArray(b)) return new Response("Bad Request", { status: 400 });
  const email = String(b.email || "").trim().toLowerCase().slice(0, 200);
  const password = String(b.password || "").slice(0, 200);

  const limit = await limitAttempts({ request, env }, "login", email, LIMITS);
  if (limit.blocked) return tooMany(limit.retryAfter);

  if (!(await checkLogin(env, email, password))) {
    await new Promise((r) => setTimeout(r, 500));
    return Response.json({ ok: false }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  await limit.refund(); // Erfolgreiche Logins zählen nicht mit
  return Response.json({ ok: true }, { headers: { "Set-Cookie": cookie(await makeSession(env, email), TTL), "Cache-Control": "no-store" } });
}
