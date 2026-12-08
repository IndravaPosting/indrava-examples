// Turn new items of an RSS or Atom feed into drafts (or scheduled posts).
//   RSS_URL=https://example.com/feed.xml CHANNEL_ID=<id> node rss-to-post.mjs
// ACTION=draft (default) | now. Seen items are kept in seen.json next to where you run it.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { api, isMain } from "../lib/indrava.mjs";

const decode = (s) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")
    .trim();

// shortcut: regex parsing handles ordinary RSS 2.0 and Atom; use a real XML parser for exotic feeds.
export function parseFeed(xml) {
  const tag = (block, name) => block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1];
  return [...xml.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/g)].map(([block]) => {
    const link = tag(block, "link") ?? block.match(/<link[^>]*href="([^"]+)"/)?.[1] ?? "";
    const title = decode(tag(block, "title") ?? "");
    return { title, link: decode(link), id: decode(tag(block, "guid") ?? tag(block, "id") ?? link) };
  });
}

export const toPost = (item, channelId, action = "draft") => ({
  action,
  parts: [{ text: `${item.title}\n${item.link}` }],
  targets: [{ channelId }],
  // Same item, same key: a rerun or a retry never posts it twice.
  idempotencyKey: `rss-${createHash("sha1").update(item.id).digest("hex")}`,
});

if (isMain(import.meta.url)) {
  const { RSS_URL, CHANNEL_ID, ACTION = "draft" } = process.env;
  if (!RSS_URL || !CHANNEL_ID) (console.error("Set RSS_URL and CHANNEL_ID"), process.exit(1));
  const seenFile = "seen.json";
  const seen = new Set(existsSync(seenFile) ? JSON.parse(readFileSync(seenFile, "utf8")) : []);
  const res = await fetch(RSS_URL);
  if (!res.ok) throw new Error(`Feed answered ${res.status}`);
  const items = parseFeed(await res.text()).filter((i) => i.title && i.link && !seen.has(i.id));
  for (const item of items.reverse()) { // oldest first
    const post = await api("POST", "/posts", toPost(item, CHANNEL_ID, ACTION));
    console.log(`${item.title} -> ${post.id}`);
    seen.add(item.id);
    writeFileSync(seenFile, JSON.stringify([...seen])); // saved per item: a crash loses nothing
  }
  if (!items.length) console.log("Nothing new.");
}
