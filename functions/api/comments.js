// Public comments. GET lists approved comments for one song. POST saves a new comment as
// "pending", so it stays hidden until it is approved in /admin.
import { json, SONG_ID, cleanText, hasLink, sha256Hex, verifyTurnstile } from "./_lib/common.js";

const WINDOW_SECONDS = 600; // 10 minutes
const MAX_PER_WINDOW = 3;   // comments per visitor (hashed IP) in that window

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ error: "Comments are not set up yet." }, 503);
  const song = new URL(request.url).searchParams.get("song") || "";
  if (!SONG_ID.test(song)) return json({ error: "Unknown song." }, 400);

  const { results } = await env.DB.prepare(
    "SELECT id, name, body, created_at FROM comments WHERE song_id = ? AND status = 'approved' ORDER BY created_at DESC LIMIT 100"
  ).bind(song).all();

  return json({ comments: results });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB || !env.IP_SALT) return json({ error: "Comments are not set up yet." }, 503);

  let input;
  try {
    input = await request.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
  if (!input || typeof input !== "object") return json({ error: "Invalid request." }, 400);

  // Honeypot: people never fill in this hidden field, bots often do. Pretend success.
  if (input.website) return json({ ok: true, status: "pending" }, 201);

  const song = String(input.song || "");
  if (!SONG_ID.test(song)) return json({ error: "Unknown song." }, 400);

  const name = cleanText(input.name, 40) || "Anonymous";
  const body = cleanText(input.body, 1000);
  if (body.length < 2) return json({ error: "Please write a comment." }, 400);
  if (hasLink(body) || hasLink(name)) {
    return json({ error: "Please remove web addresses from your comment." }, 400);
  }

  const ip = request.headers.get("CF-Connecting-IP") || "";
  const ipHash = await sha256Hex(env.IP_SALT + ip);
  const now = Math.floor(Date.now() / 1000);

  const recent = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM comments WHERE ip_hash = ? AND created_at > ?"
  ).bind(ipHash, now - WINDOW_SECONDS).first();
  if (recent && recent.n >= MAX_PER_WINDOW) {
    return json({ error: "Too many comments. Please wait a few minutes and try again." }, 429);
  }

  let human;
  try {
    human = await verifyTurnstile(env, String(input["cf-turnstile-response"] || ""), ip);
  } catch {
    return json({ error: "The spam check is unavailable right now. Please try again later." }, 503);
  }
  if (!human) return json({ error: "The spam check failed. Please try again." }, 403);

  await env.DB.prepare(
    "INSERT INTO comments (song_id, name, body, status, created_at, ip_hash) VALUES (?, ?, ?, 'pending', ?, ?)"
  ).bind(song, name, body, now, ipHash).run();

  return json({ ok: true, status: "pending" }, 201);
}
