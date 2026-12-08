# Webhook receiver with signature verification

Indrava signs every delivery in the [Standard Webhooks](https://www.standardwebhooks.com/)
format: headers `webhook-id`, `webhook-timestamp` and `webhook-signature` (`v1,<base64>`),
where the signature is HMAC-SHA256 over `<id>.<timestamp>.<raw body>` keyed with the endpoint's
secret (`whsec_...`, base64 after the prefix). `receiver.mjs` verifies that with `node:crypto`
only, rejects timestamps older than five minutes, accepts several signatures while a secret is
rotated, and handles each `webhook-id` once.

```sh
INDRAVA_WEBHOOK_SECRET=whsec_... node receiver.mjs
```

Add the public HTTPS address under **Developers > Webhooks** (the secret is shown once), or:

```sh
curl -X POST https://api.indrava.net/api/v1/webhooks \
  -H "Authorization: Bearer $INDRAVA_API_KEY" -H "Content-Type: application/json" \
  -d '{"name":"My server","url":"https://example.com/","events":["post.published","post.failed"]}'
```

then `POST /webhooks/{id}/test` to send a signed test event. Always verify against the raw body,
answer `2xx` fast, and expect repeats and out-of-order events. Events are listed in the
[event catalogue](https://indrava.forumulate.com).
