// Partien laden: chess.com (öffentliche Schnittstelle, Monatsarchive) und Lichess (öffentliche API).
// Ergebnis je Partie (einheitlich):
// { id, src, url, pgn, white, black, wElo, bElo, my, res ("win"|"draw"|"loss" aus meiner Sicht), end (ms), tclass, opening, plies }
const DRAW = ["agreed", "repetition", "stalemate", "insufficient", "50move", "timevsinsufficient"];
const plyCount = pgn => {
  const body = String(pgn).replace(/^\[.*\]\s*$/gm, "").replace(/\{[^}]*\}/g, "").replace(/\d+\.\.\./g, "").replace(/\d+\.\s*/g, "").replace(/(1-0|0-1|1\/2-1\/2|\*)\s*$/, "");
  return body.split(/\s+/).filter(Boolean).length;
};
const header = (pgn, k) => (String(pgn).match(new RegExp(`\\[${k} "([^"]*)"\\]`)) || [])[1] || "";
function openingFromUrl(u) {
  const s = decodeURIComponent(String(u || "").split("/openings/")[1] || "");
  if (!s) return "";
  return s.replace(/-\d+\..*$/, "").replace(/\.\.\..*$/, "").replace(/-/g, " ").trim();
}

/** chess.com: Liste der Monatsarchive (neueste zuerst) */
export async function ccArchives(user) {
  const r = await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(user.toLowerCase())}/games/archives`);
  if (r.status === 404) throw new Error("notfound");
  if (!r.ok) throw new Error("net");
  return ((await r.json()).archives || []).slice().reverse();
}
export async function ccMonth(url, user) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("net");
  const name = user.toLowerCase();
  return ((await r.json()).games || []).filter(g => g.pgn && (g.rules || "chess") === "chess").map(g => {
    const meW = g.white.username.toLowerCase() === name, mine = meW ? g.white : g.black;
    const res = mine.result === "win" ? "win" : DRAW.includes(mine.result) ? "draw" : "loss";
    return {
      id: "cc-" + String(g.url).split("/").pop(), src: "cc", url: g.url, pgn: g.pgn,
      white: g.white.username, black: g.black.username, wElo: g.white.rating, bElo: g.black.rating,
      my: meW ? "w" : "b", res, end: (g.end_time || 0) * 1000, tclass: g.time_class,
      opening: openingFromUrl(header(g.pgn, "ECOUrl")) || "", plies: plyCount(g.pgn)
    };
  }).reverse();
}

/** Lichess: die letzten n Partien vor `until` (ms) */
export async function liGames(user, { max = 30, until = 0 } = {}) {
  const q = new URLSearchParams({ max, pgnInJson: "true", clocks: "true", opening: "true" });
  if (until) q.set("until", String(until - 1));
  const r = await fetch(`https://lichess.org/api/games/user/${encodeURIComponent(user)}?${q}`, { headers: { Accept: "application/x-ndjson" } });
  if (r.status === 404) throw new Error("notfound");
  if (!r.ok) throw new Error("net");
  const name = user.toLowerCase(), txt = await r.text();
  return txt.split("\n").filter(Boolean).map(l => JSON.parse(l)).filter(g => g.variant === "standard" && g.pgn).map(g => {
    const w = g.players.white, b = g.players.black, meW = (w.user?.name || "").toLowerCase() === name;
    const res = !g.winner ? "draw" : (g.winner === "white") === meW ? "win" : "loss";
    const sp = { ultraBullet: "bullet", bullet: "bullet", blitz: "blitz", rapid: "rapid", classical: "rapid", correspondence: "daily" }[g.speed] || g.speed;
    return {
      id: "li-" + g.id, src: "li", url: "https://lichess.org/" + g.id, pgn: g.pgn,
      white: w.user?.name || "Anonym", black: b.user?.name || "Anonym", wElo: w.rating, bElo: b.rating,
      my: meW ? "w" : "b", res, end: g.lastMoveAt || g.createdAt, tclass: sp, opening: g.opening?.name || "", plies: g.moves ? g.moves.split(" ").length : plyCount(g.pgn)
    };
  });
}

/** Erstes Wort der Eröffnung als Familie, z. B. "Sicilian Defense" aus "Sicilian Defense: Najdorf Variation" */
export const openingFamily = name => String(name || "").split(/[:,]/)[0].replace(/\s+(Accepted|Declined)$/, "").trim() || "Unbekannt";
