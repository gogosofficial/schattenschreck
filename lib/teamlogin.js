// Der Team-Bereich läuft nur, wenn die Cloudflare-Variable TEAM_LOGIN auf „an“ steht. Sonst gibt es ihn nach außen nicht.
export const teamLoginAn = (env) => String(env.TEAM_LOGIN || "").trim().toLowerCase() === "an";

// Die normale 404-Seite, so wie bei jeder Adresse, die es nicht gibt
export async function nichtGefunden({ request, env }) {
  const seite = await env.ASSETS.fetch(new Request(new URL("/404-team-bereich-aus", request.url)));
  const headers = new Headers(seite.headers);
  headers.set("Cache-Control", "no-store");
  return new Response(request.method === "HEAD" ? null : seite.body, { status: 404, headers });
}
