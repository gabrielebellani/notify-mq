# Email channel

`email` renders a template with the notification `payload` and sends it over SMTP.

```json
{
  "type": "auth.welcome",
  "service": "billing",
  "target_id": "user-42",
  "channels": ["email"],
  "locale": "it",
  "payload": { "name": "Alice" },
  "email": {
    "recipients": { "to": "alice@example.com", "cc": ["support@example.com"] },
    "subject": "Benvenuta!",
    "from": "billing@domain.com",
    "meta": { "extension": "hbs" }
  }
}
```

## The `email` object

Required when `channels` contains `email`.

| Field            | Required | Description                                                                                                 |
| ---------------- | -------- | ----------------------------------------------------------------------------------------------------------- |
| `recipients.to`  | yes      | One email address                                                                                           |
| `recipients.cc`  | no       | Array of email addresses                                                                                    |
| `subject`        | no       | Overrides the template subject. Max 998 chars                                                               |
| `from`           | no       | Sender. Must be listed in `services.<service>.email.allowed-senders`, otherwise the whole event is rejected |
| `meta.extension` | no       | Template format: `hbs` (default), `html`, `md`, `txt`                                                       |

## How the email is built

- **Template**: `type` + `service` + `locale` + `meta.extension`, see [Templating](../templating.md). The `payload` is the Handlebars context.
- **Subject**, first match wins: `email.subject` → the subject declared in the template → `New notification from <service>`.
- **Sender**, first match wins: `email.from` → `services.<service>.email.from`. Configure at least the service default: without a sender most SMTP servers reject the message.
- **Body**: `hbs`/`html` templates are sent as the HTML part. `md` and `txt` templates are sent as the plain-text part (Markdown is not converted to HTML yet, see [Roadmap](../roadmap.md)).

## Logging

Each email gets one row in `nmq_notification_log` (`channel = 'email'`), created on the first attempt and updated on each following one:

| Column                 | Description                                                 |
| ---------------------- | ----------------------------------------------------------- |
| `payload`, `metadata`  | The template params and meta (locale, extension, in-app id) |
| `in_app_uuid`          | The in-app notification sent together, if any               |
| `attempt`              | Attempts done                                               |
| `sent_at`              | Set when the email went out                                 |
| `failed_at`, `failure` | Last failure time and error message                         |
| `next_attempt`         | When the next retry is due, `NULL` when none                |

A redelivered message whose log already has `sent_at` is acknowledged without sending again.

## Retries

Any error while rendering or sending (missing template, SMTP refusal, ...) counts as a failed attempt. The message is republished on a delay queue and comes back to `nmq_email` after the delay:

| Attempt         | 1   | 2   | 3   | 4    | 5     | 6     | 7   | 8   |
| --------------- | --- | --- | --- | ---- | ----- | ----- | --- | --- |
| Delay before it | —   | 10s | 60s | 5min | 15min | 30min | 1h  | 2h  |

After the 8th failed attempt (about 4h 16min in total) the message goes to `nmq_email.dlq`.

Infrastructure errors (database or broker unavailable) are not attempts: the message is requeued immediately, up to the queue delivery limit (4), then dead-lettered.

Malformed messages on `nmq_email` go straight to `nmq_email.dlq`.
