// Post a GitHub release to Indrava. Meant for a workflow on `release: published`
// (see workflow.yml); reads the event from $GITHUB_EVENT_PATH.
import { readFileSync } from "node:fs";
import { api, isMain } from "../lib/indrava.mjs";

/** "Name released: first line of notes\nurl", cut to fit `max` characters. */
export function releaseText(release, repo, max = 280) {
  const name = release.name || release.tag_name;
  const note = (release.body ?? "").split("\n").map((l) => l.replace(/^[#>*\-\s]+/, "").trim()).find(Boolean) ?? "";
  const tail = `\n${release.html_url}`;
  const head = `${repo} ${name} is out${note ? `: ${note}` : ""}`;
  return (head.length + tail.length > max ? `${head.slice(0, max - tail.length - 1)}…` : head) + tail;
}

if (isMain(import.meta.url)) {
  const { GITHUB_EVENT_PATH, GITHUB_REPOSITORY = "", CHANNEL_IDS, ACTION = "now" } = process.env;
  if (!GITHUB_EVENT_PATH || !CHANNEL_IDS) (console.error("Set CHANNEL_IDS (comma separated); run inside GitHub Actions"), process.exit(1));
  const { release } = JSON.parse(readFileSync(GITHUB_EVENT_PATH, "utf8"));
  if (release.prerelease || release.draft) (console.log("Skipping a pre-release or draft."), process.exit(0));
  const post = await api("POST", "/posts", {
    action: ACTION, // "draft" lets you review it in the app first
    parts: [{ text: releaseText(release, GITHUB_REPOSITORY.split("/").pop()) }],
    targets: CHANNEL_IDS.split(",").map((channelId) => ({ channelId: channelId.trim() })),
    idempotencyKey: `release-${release.id}`, // a re-run of the workflow does not post twice
  });
  console.log(`Posted ${post.id}`);
}
