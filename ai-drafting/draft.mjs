// Draft a post with Indrava's AI from a brief, a text or a web page, and save it as a draft
// to review in the app.
//   node draft.mjs "announce our spring sale" [channelId]
//   node draft.mjs --url https://example.com/blog/post [channelId]
// Needs the AI credits of your plan; the draft needs posts:write.
import { api, isMain } from "../lib/indrava.mjs";

/** The POST /posts body that saves one AI variant as a draft. */
export const toDraft = (variant, channelId) => ({
  action: "draft",
  aiGenerated: true, // marks the post as AI-written in the app
  parts: variant.parts.map((text) => ({ text })), // several parts make a thread
  targets: [{ channelId }],
});

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  const byUrl = args[0] === "--url";
  const [source, channelArg] = byUrl ? args.slice(1) : args;
  if (!source) (console.error('Usage: node draft.mjs "<brief>" [channelId]  |  --url <page> [channelId]'), process.exit(1));
  const channelId = channelArg ?? (await api("GET", "/channels")).find((c) => c.status === "active")?.id;
  if (!channelId) (console.error("No active channel: connect one in the app."), process.exit(1));

  const out = await api("POST", "/ai/draft", { [byUrl ? "url" : "brief"]: source, channelIds: [channelId] });
  for (const variant of out.variants) {
    const post = await api("POST", "/posts", toDraft(variant, channelId));
    console.log(`Draft ${post.id}:\n${variant.parts.join("\n\n")}\n`);
  }
}
