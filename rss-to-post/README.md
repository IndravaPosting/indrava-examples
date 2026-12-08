# RSS to post

```sh
export INDRAVA_API_KEY=... RSS_URL=https://example.com/feed.xml CHANNEL_ID=<channel id>
node rss-to-post.mjs                 # new items become drafts
ACTION=now node rss-to-post.mjs      # or publish them (needs posts:publish)
```

Run it from cron or a scheduled GitHub Action. Items already handled are remembered in
`seen.json`; each post also carries an `idempotencyKey` derived from the item, so even a lost
`seen.json` cannot produce duplicates within the API's idempotency window. In CI, persist
`seen.json` with the cache action or commit it.

Indrava also has built-in RSS feeds in the app (Feeds); use this recipe when you want your own
filtering or text.
