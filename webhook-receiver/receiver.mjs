// Receive Indrava webhooks, verify the signature (Standard Webhooks) and handle each event once.
//   INDRAVA_WEBHOOK_SECRET=whsec_... node receiver.mjs     (listens on $PORT, default 3000)
// Register https://<your host>/ as an endpoint under Developers > Webhooks (or POST /webhooks).
import { createHmac, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import { isMain } from "../lib/indrava.mjs";

/**
 * Returns the parsed event, or throws. `raw` is the body exactly as received: parsing and
 * re-serialising changes the bytes and breaks the signature. `headers` are lower-case (Node's).
 */
export function verify(secret, raw, headers, { tolerance = 300, now = Date.now() / 1000 } = {}) {
  const id = headers["webhook-id"], ts = headers["webhook-timestamp"], given = headers["webhook-signature"];
  if (!id || !ts || !given) throw new Error("missing webhook headers");
  if (!(Math.abs(now - Number(ts)) <= tolerance)) throw new Error("timestamp outside tolerance"); // also rejects NaN
  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const expected = createHmac("sha256", key).update(`${id}.${ts}.${raw}`).digest();
  // Several signatures ("v1,<b64> v1,<b64>") are listed while a secret is being rotated.
  for (const part of given.split(" ")) {
    const [version, value] = part.split(",");
    if (version !== "v1" || !value) continue;
    const sig = Buffer.from(value, "base64");
    if (sig.length === expected.length && timingSafeEqual(sig, expected)) return JSON.parse(raw);
  }
  throw new Error("no signature matches");
}

/** Your logic goes here. Answer quickly: queue slow work instead of doing it inline. */
function handle(event) {
  console.log(event.type, JSON.stringify(event.data));
}

export function makeServer(secret, onEvent = handle) {
  const seen = new Set(); // shortcut: in memory, use a database or Redis to survive restarts and several instances
  return createServer(async (req, res) => {
    if (req.method !== "POST") return res.writeHead(405).end();
    const chunks = [];
    for await (const c of req) chunks.push(c);
    let event;
    try {
      event = verify(secret, Buffer.concat(chunks).toString("utf8"), req.headers);
    } catch (e) {
      return res.writeHead(400).end(e.message);
    }
    const id = req.headers["webhook-id"];
    if (!seen.has(id)) { // retries reuse the id: handle each message once
      seen.add(id);
      onEvent(event);
    }
    res.writeHead(204).end();
  });
}

if (isMain(import.meta.url)) {
  const secret = process.env.INDRAVA_WEBHOOK_SECRET;
  if (!secret) (console.error("Set INDRAVA_WEBHOOK_SECRET"), process.exit(1));
  makeServer(secret).listen(Number(process.env.PORT ?? 3000), () => console.log("Listening"));
}
