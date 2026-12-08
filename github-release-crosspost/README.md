# Cross-post a GitHub release

When you publish a release, post it to your channels. Copy `workflow.yml` into the repository
whose releases you announce, add the secret `INDRAVA_API_KEY` and the variable
`INDRAVA_CHANNEL_IDS`, and publish a release.

The text is `<repo> <release name> is out: <first line of the notes>` plus the release link,
shortened to 280 characters (fit for the shortest channel; edit `releaseText` for longer
ones). Pre-releases and drafts are skipped. Set `ACTION=draft` in the workflow to review each
announcement in the app first. The post's `idempotencyKey` is the release id, so re-running the
workflow does not post twice.

If you only want an action and no script, see
[indrava-action](https://github.com/IndravaPosting/indrava-action).
