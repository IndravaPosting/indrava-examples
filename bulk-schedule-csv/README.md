# Bulk schedule from a CSV

```sh
export INDRAVA_API_KEY=...
node bulk-schedule.mjs posts.csv --dry-run   # check the rows and channels
node bulk-schedule.mjs posts.csv             # create the posts
```

Columns: `text`, `channel` (id, name or handle), `scheduledAt` (ISO time; empty saves a draft),
`mediaUrl` (optional public image or video; Indrava fetches it into your media library).
Failing rows are reported and the rest go on; the exit code is 1 if any failed. Scheduling
needs the `posts:publish` scope, drafts only `posts:write`; `mediaUrl` also needs `media:write`.

For very large files the API also has `POST /posts/import` (`bulk.import`).
