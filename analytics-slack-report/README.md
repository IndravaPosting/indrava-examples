# Daily analytics report to Slack

`GET /analytics/overview` for the last day (or `node report.mjs 7` for a week) formatted as
one line per metric with its change against the period before, sent to a Slack incoming
webhook. Needs the `analytics:read` scope.

```sh
export INDRAVA_API_KEY=... SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...
node report.mjs
```

`workflow.yml` runs it every day at 07:00 UTC from GitHub Actions. Any other chat tool with an
incoming webhook works by changing the last request.
