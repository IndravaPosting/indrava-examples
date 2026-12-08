// A 40-line client shared by the recipes: bearer auth, JSON, retry on 429. No dependencies.
const base = () => (process.env.INDRAVA_BASE_URL ?? "https://api.indrava.net").replace(/\/+$/, "");

export class IndravaError extends Error {
  constructor(status, body) {
    super(`Indrava ${status}: ${typeof body === "string" ? body : (body?.message ?? JSON.stringify(body))}`);
    this.status = status;
    this.body = body;
  }
}

export async function api(method, path, body, { fetch: send = fetch } = {}) {
  const key = process.env.INDRAVA_API_KEY;
  if (!key) throw new Error("Set INDRAVA_API_KEY (create one in the app under Developers).");
  for (let attempt = 0; ; attempt++) {
    const res = await send(`${base()}/api/v1${path}`, {
      method,
      headers: { authorization: `Bearer ${key}`, ...(body && { "content-type": "application/json" }) },
      body: body && JSON.stringify(body),
    });
    // A 429 was not processed, so repeating even a POST is safe.
    if (res.status === 429 && attempt < 2) {
      await new Promise((r) => setTimeout(r, Math.min(Number(res.headers.get("retry-after")) || 2, 60) * 1000));
      continue;
    }
    const text = await res.text();
    const data = text ? JSON.parse(text) : undefined;
    if (!res.ok) throw new IndravaError(res.status, data);
    return data;
  }
}

/** True when this file was started with `node file.mjs`, not imported by a test. */
export const isMain = (metaUrl) => process.argv[1] && new URL(metaUrl).pathname === process.argv[1];
