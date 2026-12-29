// Short invitation links.
// POST /api/invite  { payload: {...} }  -> { id, path }
// GET  /api/invite?id=abc123            -> invitation payload JSON
//
// Storage: Vercel KV / Upstash Redis (REST).
// Env vars: KV_REST_API_URL + KV_REST_API_TOKEN, or
//           UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN.

const KV_URL =
  process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const KV_TOKEN =
  process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";

const ID_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
const ID_LENGTH = 6;
const MAX_PAYLOAD_CHARS = 12000;
const INVITE_TTL_SECONDS = 60 * 60 * 24 * 730; // 2 years
const RATE_LIMIT = 60; // POST requests per IP per hour
const RATE_WINDOW_SECONDS = 3600;
const ALLOWED_KEYS = ["couple", "guest", "events", "contacts"];

function randomId() {
  const bytes = require("crypto").randomBytes(ID_LENGTH);
  let out = "";
  for (let i = 0; i < ID_LENGTH; i++) {
    out += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  }
  return out;
}

async function kvCommand(args) {
  const res = await fetch(KV_URL.replace(/\/$/, ""), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(args)
  });
  if (!res.ok) {
    throw new Error(`Storage HTTP ${res.status}`);
  }
  const data = await res.json();
  if (data && data.error) {
    throw new Error(`Storage error: ${data.error}`);
  }
  return data ? data.result : null;
}

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded) {
    return forwarded.split(",")[0].trim();
  }
  const real = req.headers["x-real-ip"];
  if (typeof real === "string" && real) return real;
  return "unknown";
}

function cleanPayload(body) {
  let payload = body && typeof body === "object" ? body.payload : null;
  if (typeof payload === "string") {
    try {
      payload = JSON.parse(payload);
    } catch {
      return { error: "invalid_payload" };
    }
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { error: "invalid_payload" };
  }
  if (
    !payload.guest ||
    typeof payload.guest !== "object" ||
    typeof payload.guest.name !== "string" ||
    !payload.guest.name.trim()
  ) {
    return { error: "invalid_payload" };
  }
  const cleaned = {};
  ALLOWED_KEYS.forEach((key) => {
    if (payload[key] !== undefined) cleaned[key] = payload[key];
  });
  let json;
  try {
    json = JSON.stringify(cleaned);
  } catch {
    return { error: "invalid_payload" };
  }
  if (json.length > MAX_PAYLOAD_CHARS) {
    return { error: "payload_too_large" };
  }
  return { json };
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (!KV_URL || !KV_TOKEN) {
    return res.status(503).json({ error: "storage_not_configured" });
  }

  try {
    if (req.method === "GET") {
      const id = String((req.query && req.query.id) || "").toLowerCase();
      if (!/^[a-z0-9]{4,12}$/.test(id)) {
        return res.status(400).json({ error: "invalid_id" });
      }
      const stored = await kvCommand(["GET", `invite:${id}`]);
      if (!stored) {
        return res.status(404).json({ error: "not_found" });
      }
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      return res.status(200).send(stored);
    }

    if (req.method === "POST") {
      let body = req.body;
      if (typeof body === "string") {
        try {
          body = JSON.parse(body);
        } catch {
          return res.status(400).json({ error: "invalid_payload" });
        }
      }

      const ip = getClientIp(req);
      const rateKey = `invite_rl:${ip}`;
      const count = await kvCommand(["INCR", rateKey]);
      if (Number(count) === 1) {
        await kvCommand(["EXPIRE", rateKey, RATE_WINDOW_SECONDS]);
      }
      if (Number(count) > RATE_LIMIT) {
        return res.status(429).json({ error: "rate_limited" });
      }

      const result = cleanPayload(body);
      if (result.error === "payload_too_large") {
        return res.status(413).json({ error: "payload_too_large" });
      }
      if (result.error) {
        return res.status(400).json({ error: "invalid_payload" });
      }

      for (let attempt = 0; attempt < 6; attempt++) {
        const id = randomId();
        const saved = await kvCommand([
          "SET",
          `invite:${id}`,
          result.json,
          "NX",
          "EX",
          INVITE_TTL_SECONDS
        ]);
        if (saved === "OK") {
          return res.status(201).json({ id, path: `/i/${id}` });
        }
      }
      return res.status(500).json({ error: "could_not_create_link" });
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "method_not_allowed" });
  } catch (err) {
    console.error("invite api error:", err);
    return res.status(500).json({ error: "server_error" });
  }
};
