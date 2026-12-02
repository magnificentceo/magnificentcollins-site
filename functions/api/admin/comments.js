// Admin API for comments. Every request must carry a valid Cloudflare Access sign-in.
import { json, isAdmin } from "../_lib/common.js";

const STATUSES = ["pending", "approved", "hidden"];
const COLUMNS = "id, song_id, name, body, status, created_at";

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "Sign in required." }, 401);
  if (!env.DB) return json({ error: "Database not connected." }, 503);

  const status = new URL(request.url).searchParams.get("status") || "pending";
  let statement;
  if (status === "all") {
    statement = env.DB.prepare(`SELECT ${COLUMNS} FROM comments ORDER BY created_at DESC LIMIT 200`);
  } else if (STATUSES.includes(status)) {
    statement = env.DB.prepare(
      `SELECT ${COLUMNS} FROM comments WHERE status = ? ORDER BY created_at DESC LIMIT 200`
    ).bind(status);
  } else {
    return json({ error: "Unknown status." }, 400);
  }

  const { results } = await statement.all();
  return json({ comments: results });
}

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: "Sign in required." }, 401);
  if (!env.DB) return json({ error: "Database not connected." }, 503);

  let input;
  try {
    input = await request.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
  const id = Number(input && input.id);
  if (!Number.isInteger(id) || id < 1) return json({ error: "Bad comment id." }, 400);

  if (input.action === "approve" || input.action === "hide") {
    const status = input.action === "approve" ? "approved" : "hidden";
    await env.DB.prepare("UPDATE comments SET status = ? WHERE id = ?").bind(status, id).run();
  } else if (input.action === "delete") {
    await env.DB.prepare("DELETE FROM comments WHERE id = ?").bind(id).run();
  } else {
    return json({ error: "Unknown action." }, 400);
  }

  return json({ ok: true });
}
