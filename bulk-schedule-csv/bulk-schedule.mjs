// Schedule many posts from a CSV: columns text, channel, scheduledAt, mediaUrl.
//   node bulk-schedule.mjs posts.csv [--dry-run]
// channel is a channel id, name or handle. Empty scheduledAt saves a draft.
import { readFileSync } from "node:fs";
import { api, isMain } from "../lib/indrava.mjs";

/** RFC 4180 subset: quoted fields, "" for a quote, newlines inside quotes. */
export function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') (field += '"'), i++;
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") (row.push(field), (field = ""));
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field), (field = "");
      rows.push(row), (row = []);
    } else field += c;
  }
  if (field || row.length) (row.push(field), rows.push(row));
  const [head, ...body] = rows.filter((r) => r.some((f) => f.trim()));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}

/** The POST /posts body for one CSV row. */
export function toPost(row, channels) {
  const want = row.channel.toLowerCase();
  const channel = channels.find((c) => [c.id, c.name, c.handle].some((v) => v?.toLowerCase() === want));
  if (!channel) throw new Error(`no channel "${row.channel}"`);
  if (!row.text) throw new Error("empty text");
  return {
    action: row.scheduledAt ? "schedule" : "draft",
    ...(row.scheduledAt && { scheduledAt: new Date(row.scheduledAt).toISOString() }),
    parts: [{ text: row.text, ...(row.mediaUrl && { mediaUrls: [row.mediaUrl] }) }],
    targets: [{ channelId: channel.id }],
  };
}

if (isMain(import.meta.url)) {
  const [file, flag] = process.argv.slice(2);
  if (!file) (console.error("Usage: node bulk-schedule.mjs posts.csv [--dry-run]"), process.exit(1));
  const rows = parseCsv(readFileSync(file, "utf8"));
  const channels = await api("GET", "/channels");
  let failed = 0;
  for (const [i, row] of rows.entries()) {
    try {
      const body = toPost(row, channels);
      if (flag === "--dry-run") console.log(`row ${i + 1}: would ${body.action} on ${body.targets[0].channelId}`);
      else console.log(`row ${i + 1}: ${(await api("POST", "/posts", body)).id}`);
    } catch (e) {
      failed++;
      console.error(`row ${i + 1}: ${e.message}`);
    }
  }
  process.exit(failed ? 1 : 0);
}
