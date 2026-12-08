// Post yesterday's numbers to a Slack incoming webhook.
//   SLACK_WEBHOOK_URL=... node report.mjs [days]      (default: the last 1 day)
import { api, isMain } from "../lib/indrava.mjs";

/** One line per metric: "likes: 12 (+3, +25%)". Accepts the overview or its `totals`. */
export function format(overview, days) {
  const totals = overview.totals ?? overview;
  const lines = Object.entries(totals)
    .filter(([, v]) => v && typeof v === "object" && "current" in v)
    .map(([name, v]) => {
      const sign = v.change > 0 ? "+" : "";
      const pct = v.percent == null ? "" : `, ${sign}${v.percent}%`;
      return `${name}: ${v.current} (${sign}${v.change}${pct})`;
    });
  return `*Indrava, last ${days === 1 ? "24 hours" : `${days} days`}* (change against the period before)\n${lines.join("\n") || "No numbers yet."}`;
}

if (isMain(import.meta.url)) {
  const hook = process.env.SLACK_WEBHOOK_URL;
  if (!hook) (console.error("Set SLACK_WEBHOOK_URL"), process.exit(1));
  const days = Number(process.argv[2] ?? 1);
  const to = new Date();
  const from = new Date(to.getTime() - days * 86_400_000);
  const overview = await api("GET", `/analytics/overview?from=${from.toISOString()}&to=${to.toISOString()}`);
  const res = await fetch(hook, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text: format(overview, days) }),
  });
  if (!res.ok) throw new Error(`Slack answered ${res.status}`);
  console.log("Sent.");
}
