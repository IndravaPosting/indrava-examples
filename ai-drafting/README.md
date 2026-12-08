# AI-assisted drafting

Ask Indrava's writer for a post from a brief or a web page, then save the result as a draft
to edit and approve in the app. `POST /ai/draft` saves nothing by itself; `draft.mjs` follows
it with `POST /posts` and `action: "draft"`, so nothing is published without a person.

```sh
export INDRAVA_API_KEY=...
node draft.mjs "announce our spring sale, 20% off until Friday"
node draft.mjs --url https://example.com/blog/new-post <channelId>
```

The text is shaped for the channel's length limit; a long source can come back as a thread.
Add `thread`, `autoHashtag` or `hashtagCount` to the request for more control.
