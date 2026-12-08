import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { format } from "../analytics-slack-report/report.mjs";
import { parseCsv, toPost } from "../bulk-schedule-csv/bulk-schedule.mjs";
import { toDraft } from "../ai-drafting/draft.mjs";
import { releaseText } from "../github-release-crosspost/release-post.mjs";
import { api } from "../lib/indrava.mjs";
import { parseFeed, toPost as rssPost } from "../rss-to-post/rss-to-post.mjs";
import { verify } from "../webhook-receiver/receiver.mjs";

test("csv: quotes, commas, newlines and empty cells", () => {
  const rows = parseCsv('text,channel,scheduledAt\r\n"a, ""b""\nc",X,\r\nplain,Y,2027-01-01T00:00:00Z\r\n');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].text, 'a, "b"\nc');
  assert.equal(rows[0].scheduledAt, "");
  assert.equal(rows[1].channel, "Y");
});

test("csv row: schedule vs draft, channel by name, unknown channel", () => {
  const channels = [{ id: "c1", name: "My Channel", handle: "@me" }];
  assert.equal(toPost({ text: "t", channel: "my channel", scheduledAt: "2027-01-31T09:00:00Z", mediaUrl: "" }, channels).action, "schedule");
  const draft = toPost({ text: "t", channel: "@ME", scheduledAt: "", mediaUrl: "https://x/y.jpg" }, channels);
  assert.equal(draft.action, "draft");
  assert.deepEqual(draft.parts[0].mediaUrls, ["https://x/y.jpg"]);
  assert.throws(() => toPost({ text: "t", channel: "nope", scheduledAt: "" }, channels), /no channel/);
});

test("rss and atom items; stable idempotency key", () => {
  const rss = "<rss><channel><item><title><![CDATA[A &amp; B]]></title><link>https://e.com/1</link><guid>g1</guid></item></channel></rss>";
  const atom = '<feed><entry><title>T</title><link href="https://e.com/2"/><id>urn:2</id></entry></feed>';
  assert.deepEqual(parseFeed(rss), [{ title: "A & B", link: "https://e.com/1", id: "g1" }]);
  assert.equal(parseFeed(atom)[0].link, "https://e.com/2");
  const item = parseFeed(rss)[0];
  assert.equal(rssPost(item, "c").idempotencyKey, rssPost(item, "c").idempotencyKey);
});

test("release text fits the limit and keeps the link", () => {
  const text = releaseText({ tag_name: "v1", body: "## What's new\n- " + "x".repeat(400), html_url: "https://g/r" }, "repo");
  assert.ok(text.length <= 280);
  assert.ok(text.endsWith("\nhttps://g/r"));
});

test("slack report lists changes", () => {
  const out = format({ totals: { likes: { current: 12, previous: 9, change: 3, percent: 33.3 }, posts: { current: 1, previous: 1, change: 0, percent: 0 } } }, 1);
  assert.match(out, /likes: 12 \(\+3, \+33.3%\)/);
  assert.match(out, /last 24 hours/);
});

test("ai draft becomes a draft with parts", () => {
  const d = toDraft({ parts: ["one", "two"] }, "c1");
  assert.equal(d.action, "draft");
  assert.equal(d.parts.length, 2);
});

test("api retries a 429 and sends the bearer", async () => {
  process.env.INDRAVA_API_KEY = "k";
  let calls = 0;
  const send = async (url, init) => {
    assert.equal(init.headers.authorization, "Bearer k");
    return ++calls === 1
      ? new Response("{}", { status: 429, headers: { "retry-after": "0" } })
      : new Response('[{"id":"c1"}]');
  };
  assert.deepEqual(await api("GET", "/channels", undefined, { fetch: send }), [{ id: "c1" }]);
  assert.equal(calls, 2);
});

test("webhook signature: valid, rotated, tampered, stale", () => {
  const key = Buffer.from("topsecretkey");
  const secret = `whsec_${key.toString("base64")}`;
  const raw = '{"type":"post.published","data":{"postId":"p1"}}';
  const ts = 1_800_000_000;
  const sig = createHmac("sha256", key).update(`msg_1.${ts}.${raw}`).digest("base64");
  const headers = { "webhook-id": "msg_1", "webhook-timestamp": String(ts), "webhook-signature": `v1,AAAA v1,${sig}` };
  assert.equal(verify(secret, raw, headers, { now: ts }).type, "post.published");
  assert.throws(() => verify(secret, raw + " ", headers, { now: ts }), /no signature/);
  assert.throws(() => verify(secret, raw, headers, { now: ts + 1000 }), /tolerance/);
  assert.throws(() => verify(secret, raw, {}, { now: ts }), /missing/);
});
