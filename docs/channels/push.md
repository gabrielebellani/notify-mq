# Push channel

> **Not delivered yet.** `push` is a valid channel value and the notification accepts a free-form `push` object, but notify-mq does nothing with it: no message is queued, nothing is sent, nothing is logged.

Sending `"channels": ["in_app", "push"]` today delivers the in-app notification only, so producers can already include `push` and get it once the channel ships.

## Planned design

- Its own queue (`nmq_push`, routing key already reserved), retries and DLQ, like [email](email.md).
- Device tokens / provider (FCM, APNs, Web Push) configured per service.
- Title and body from a template of the notification type, link resolved per target:
  the notification `links` win over the template [default links](../templating.md#default-links); a string link wins over every target, an object link only on its own targets.

See [Roadmap](../roadmap.md).
