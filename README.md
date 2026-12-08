# indrava-examples

Recipes for the [Indrava](https://indrava.net) API: small, runnable scripts for jobs people
actually do. Plain Node.js 22 (`.mjs`), no dependencies, one shared 40-line client in
`lib/indrava.mjs`. Copy a folder and change what you need.

| Recipe | Does |
| --- | --- |
| [bulk-schedule-csv](bulk-schedule-csv) | Schedule or draft many posts from a CSV file |
| [rss-to-post](rss-to-post) | Turn new feed items into drafts or posts, without duplicates |
| [github-release-crosspost](github-release-crosspost) | Announce a GitHub release on your channels (workflow included) |
| [analytics-slack-report](analytics-slack-report) | Send the day's numbers to a Slack webhook |
| [ai-drafting](ai-drafting) | Draft a post with Indrava's AI and save it for review |
| [webhook-receiver](webhook-receiver) | Receive events and verify their signature |

## Run

```sh
git clone https://github.com/IndravaPosting/indrava-examples
cd indrava-examples
export INDRAVA_API_KEY=...        # app.indrava.net > Developers > API keys
node bulk-schedule-csv/bulk-schedule.mjs bulk-schedule-csv/posts.csv --dry-run
npm test                          # offline tests of every recipe
```

`INDRAVA_BASE_URL` overrides `https://api.indrava.net`. Each recipe's README lists the scopes
its key needs; scheduling and publishing need `posts:publish`, a key without it can save drafts.

## More

- Docs: https://indrava.forumulate.com
- Starters: [node](https://github.com/IndravaPosting/indrava-quickstart-node),
  [python](https://github.com/IndravaPosting/indrava-quickstart-python),
  [nextjs](https://github.com/IndravaPosting/indrava-quickstart-nextjs),
  [cloudflare](https://github.com/IndravaPosting/indrava-quickstart-cloudflare),
  [go](https://github.com/IndravaPosting/indrava-quickstart-go),
  [curl](https://github.com/IndravaPosting/indrava-quickstart-curl)

MIT licensed.
