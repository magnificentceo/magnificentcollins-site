// Shared helpers for the site's backend (Cloudflare Pages Functions).
// This file exports no request handler, so it does not become a web address.

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...headers,
    },
  });
}

// Song ids are lowercase letters, numbers and dashes (for example "i-dey").
export const SONG_ID = /^[a-z0-9-]{1,64}$/;

// Removes control characters, normalizes line breaks, trims, and caps the length.
export function cleanText(value, max) {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n?/g, "\n")
    .trim()
    .slice(0, max);
}

// Comments may not contain web addresses. This stops most spam bots.
export function hasLink(text) {
  return /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|info|biz|xyz|ru|top|click)\b)/i.test(text);
}

export async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Asks Cloudflare Turnstile whether the visitor passed the human check.
export async function verifyTurnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET || !token) return false;
  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET);
  form.append("response", token);
  if (ip) form.append("remoteip", ip);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: form,
  });
  const out = await res.json().catch(() => ({}));
  return out.success === true;
}

// Cloudflare Access signing keys, cached for one hour.
const keyCache = { domain: "", keys: [], fetchedAt: 0 };

async function accessKeys(domain) {
  const fresh = Date.now() - keyCache.fetchedAt < 3600000;
  if (keyCache.domain === domain && fresh && keyCache.keys.length) return keyCache.keys;
  const res = await fetch(`https://${domain}/cdn-cgi/access/certs`);
  const out = await res.json();
  keyCache.domain = domain;
  keyCache.keys = out.keys || [];
  keyCache.fetchedAt = Date.now();
  return keyCache.keys;
}

function b64urlBytes(s) {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=");
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

// True only when the request carries a valid Cloudflare Access sign-in for this site.
// The check runs here as well as in Access, so a wrong Access rule cannot expose the data.
export async function isAdmin(request, env) {
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    const decoder = new TextDecoder();
    const header = JSON.parse(decoder.decode(b64urlBytes(parts[0])));
    const payload = JSON.parse(decoder.decode(b64urlBytes(parts[1])));
    if (header.alg !== "RS256") return false;
    const jwk = (await accessKeys(env.ACCESS_TEAM_DOMAIN)).find((k) => k.kid === header.kid);
    if (!jwk) return false;
    const key = await crypto.subtle.importKey(
      "jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]
    );
    const signed = new TextEncoder().encode(parts[0] + "." + parts[1]);
    const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlBytes(parts[2]), signed);
    if (!valid) return false;
    const audiences = [].concat(payload.aud || []);
    return audiences.includes(env.ACCESS_AUD)
      && payload.iss === `https://${env.ACCESS_TEAM_DOMAIN}`
      && payload.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}
