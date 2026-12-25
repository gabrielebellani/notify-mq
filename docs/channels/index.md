# Channels

A notification lists the channels it must be delivered on:

```json
{ "type": "orders.shipped", "target_id": "user-42", "channels": ["in_app", "email"], "...": "..." }
```

| Channel                  | Status        | Delivered to                       | Needs                         |
| ------------------------ | ------------- | ---------------------------------- | ----------------------------- |
| [`in_app`](in-app.md)    | available     | MySQL, read through the HTTP API   | —                             |
| [`email`](email.md)      | available     | SMTP                               | `email` object, a template    |
| [`push`](push.md)        | not delivered | —                                  | —                             |

## Flow

For every event consumed from the `nmq` queue:

1. The whole event is validated. If one notification is invalid, the event is rejected and moved to `nmq_dlq` (nothing is delivered).
2. In-app notifications of the event are stored in one bulk insert. Each gets a UUIDv7.
3. Each email notification is published as its own message on the `nmq_email` queue, carrying the in-app UUID (when there is one) so the email log is linked to the in-app row.
4. The event is acknowledged. Emails are then sent independently, with their own [retries](email.md#retries).

If step 2 or 3 fails (database or broker down), the event is requeued and processed again.

## Queues

All queues are durable quorum queues, declared by notify-mq at startup.

| Queue                       | Role                                                                |
| --------------------------- | ------------------------------------------------------------------- |
| `nmq`                       | Incoming events (exchange `nmq`, routing key `nmq`)                 |
| `nmq_dlq`                   | Malformed or invalid events                                         |
| `nmq_email`                 | One message per email to send                                       |
| `nmq_email.delay.<seconds>` | Retry delay queues, no consumers: messages expire back to `nmq_email` |
| `nmq_email.dlq`             | Emails that ran out of attempts, or malformed email messages        |

Monitor the two DLQs: a message there was not delivered.

## Adding a channel

Each channel follows the email pattern: its own routing key in `RoutingKeyMap` (`src/enums/RoutingKeyEnum.ts`), its queues in `AMQP_TOPOLOGY` (`src/utils/mq.ts`), a consumer, and a `queueX` step in `notify()` (`src/services/notify.ts`). Outgoing messages are logged in `nmq_notification_log` with the channel name.
