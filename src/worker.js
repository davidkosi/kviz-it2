// IT2 kviz – Cloudflare Worker: /api/lb je lestvica (Workers KV, binding "LB"), vse ostalo so statične datoteke iz public/.
// Vsa lestvica je en ključ "board" ({id: {name, res}}): GET = 1 branje, boljši rezultat = 1 zapis.
// (KV list() ima na brezplačnem paketu le 1000 klicev na dan, branj pa 100.000.)

const MODES = new Set(["20", "40", "all", "r20", "r40", "rall"]);
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const cleanName = (v) =>
  String(v ?? "")
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, "")
    .trim()
    .replace(/\s+/g, " ");

const readBoard = async (env) => (await env.LB.get("board", { type: "json" })) || {};

async function getLb({ env }) {
  if (!env.LB) return json({ error: "Lestvica ni nastavljena (manjka KV binding LB)." }, 500);
  const board = await readBoard(env);
  return json(Object.entries(board).map(([id, v]) => ({ id, name: v.name, res: v.res || {} })));
}

async function postLb({ request, env }) {
  if (!env.LB) return json({ error: "Lestvica ni nastavljena (manjka KV binding LB)." }, 500);
  let b;
  try {
    b = await request.json();
  } catch {
    return json({ error: "Neveljavni podatki." }, 400);
  }
  const name = cleanName(b.name);
  const mode = String(b.mode);
  const n = Number(b.n), pts = Number(b.pts), ms = Math.round(Number(b.ms));
  if (name.length < 2 || name.length > 24) return json({ error: "Ime mora imeti 2–24 znakov." }, 400);
  if (!MODES.has(mode)) return json({ error: "Neznan način." }, 400);
  const need = { "20": 20, "40": 40, r20: 20, r40: 40 }[mode];
  if (!Number.isInteger(n) || n < 1 || n > 200 || (need && n !== need)) return json({ error: "Neveljavno število vprašanj." }, 400);
  if (!Number.isFinite(pts) || pts < 0 || pts > n) return json({ error: "Neveljavne točke." }, 400);
  if (!Number.isFinite(ms) || ms < 1000 || ms > 86400000) return json({ error: "Neveljaven čas." }, 400);

  const pct = Math.round((pts / n) * 1000) / 10;
  const id = "p:" + name.toLowerCase();
  const board = await readBoard(env);
  const old = board[id];
  const res = { ...(old?.res || {}) };
  const prev = res[mode];
  const better = !prev || pct > prev.pct || (pct === prev.pct && ms < prev.ms);
  if (better) res[mode] = { pct, n, ms };
  // Ime ni zaklenjeno: prikazno ime posodobi samo boljši rezultat.
  const shown = better ? name : old?.name || name;
  if (better) {
    board[id] = { name: shown, res };
    await env.LB.put("board", JSON.stringify(board));
  }
  return json({ id, name: shown, res, better, prev: prev || null });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/lb") {
      if (request.method === "GET") return getLb({ env });
      if (request.method === "POST") return postLb({ request, env });
      return json({ error: "Metoda ni dovoljena." }, 405);
    }
    return env.ASSETS.fetch(request);
  },
};
