# Usage

How an app integrates with notify-mq:

1. **Send**: publish notification events to RabbitMQ.
2. **Read**: query the in-app history over HTTP.

## Setup for a new app

1. Pick a service name (e.g. `billing`) and add it to `private/config.yml`:

   ```yaml
   services:
     billing:
       m2m-token: "<random secret>"
       email:
         from: "noreply@billing.example.com"
   ```
2. Add the templates of the notification types it sends by email, see [Templating](templating.md).
3. Restart notify-mq.

## Sending notifications

Publish a JSON message to the exchange **`nmq`** (direct, durable) with routing key **`nmq`**.

The exchange is declared by notify-mq at startup. Start notify-mq at least once before your producers, or declare it yourself with the same arguments (`direct`, `durable: true`).

Recommended publish options: `persistent: true` (delivery mode 2), `contentType: application/json`, and publisher confirms, so an event is not lost if the broker restarts.

### Event

```json
{
  "uuid": "0193f5a2-7c4e-7b1a-9f3e-2d1c0b9a8e7f",
  "notifications": [
    {
      "type": "auth.welcome",
      "service": "billing",
      "target_id": "user-42",
      "channels": ["in_app", "email"],
      "locale": "it",
      "payload": { "name": "Alice" },
      "links": "https://app.example.com/welcome",
      "email": { "recipients": { "to": "alice@example.com" } }
    }
  ]
}
```

| Field           | Required | Description                                                          |
| --------------- | -------- | -------------------------------------------------------------------- |
| `uuid`          | no       | Your event id, used in logs                                          |
| `notifications` | yes      | Array of notifications. One event can target many users and channels |

An event is validated as a whole: **if one notification is invalid, none is delivered** and the event goes to `nmq_dlq`.

### Notification

| Field       | Required             | Description                                                                         |
| ----------- | -------------------- | ----------------------------------------------------------------------------------- |
| `type`      | yes                  | Dot-separated type, e.g. `orders.shipped`. Picks the template                       |
| `target_id` | yes                  | Recipient id in your system. The in-app history is queried by it                    |
| `channels`  | yes                  | Non-empty array of `in_app`, `email`, `push`. See [Channels](channels/index.md)     |
| `service`   | no                   | Owning service, see [Service](#service). Default `default`                          |
| `payload`   | no                   | Object. Template params, and the data stored with in-app notifications              |
| `links`     | no                   | Where the user lands when opening it, see [Links](#links)                           |
| `locale`    | no                   | Template locale, e.g. `it`, `en-US`                                                 |
| `email`     | with `email` channel | Recipients, subject, sender, template format. See [Email](channels/email.md)        |
| `push`      | no                   | Accepted, not used yet. See [Push](channels/push.md)                                |

### Service

The service decides the config (`services.<service>`), the templates directory and which HTTP token can read the notification. Name rules: letters, digits, `-`, `_`, starting with a letter, max 64 chars.

Resolved from the `service` field of each notification, falling back to `default`, so single-service instances don't need to send it.

> The AMQP `app_id` property is meant as a per-message default but is not read yet: always set `service` on each notification (see [Roadmap](roadmap.md)).

### Links

`links` is either:

- a string, the same link for every target:

  ```json
  { "links": "https://app.example.com/orders/42" }
  ```
- an object, one link per target (target names follow the service name rules):

  ```json
  { "links": { "browser": "/orders/42", "app": "myapp://orders/42" } }
  ```

Accepted: absolute URLs with any scheme except `javascript:`, `data:`, `vbscript:`, `file:`, or root-relative paths (`/...`, not `//...`). Max 2048 chars. An invalid link makes the event invalid.

Templates can declare [default links](templating.md#default-links) per type.

### Examples

Node.js ([amqplib](https://www.npmjs.com/package/amqplib)):

```js
import { connect } from 'amqplib';

const connection = await connect('amqp://guest:guest@localhost:5672');
const channel = await connection.createConfirmChannel();

const event = {
  uuid: crypto.randomUUID(),
  notifications: [
    {
      type: 'orders.shipped',
      service: 'shop',
      target_id: 'user-42',
      channels: ['in_app', 'email'],
      payload: { order_id: 1234 },
      links: { browser: '/orders/1234' },
      email: { recipients: { to: 'alice@example.com' } },
    },
  ],
};

channel.publish('nmq', 'nmq', Buffer.from(JSON.stringify(event)), {
  persistent: true,
  contentType: 'application/json',
});
await channel.waitForConfirms();
```

Python ([pika](https://pypi.org/project/pika/)):

```python
import json, uuid, pika

connection = pika.BlockingConnection(pika.URLParameters("amqp://guest:guest@localhost:5672"))
channel = connection.channel()
channel.confirm_delivery()

event = {
    "uuid": str(uuid.uuid4()),
    "notifications": [{
        "type": "orders.shipped",
        "service": "shop",
        "target_id": "user-42",
        "channels": ["in_app"],
        "payload": {"order_id": 1234},
    }],
}

channel.basic_publish(
    exchange="nmq",
    routing_key="nmq",
    body=json.dumps(event),
    properties=pika.BasicProperties(delivery_mode=2, content_type="application/json"),
)
```

### Delivery guarantees

- At-least-once: if processing fails midway (database or broker down) the event is requeued and processed again. Events are not deduplicated yet, so in-app notifications of that event can be stored twice.
- Emails are sent at most once per email message: a redelivery after a successful send is skipped.
- Invalid events are not retried: check `nmq_dlq`.

## HTTP API

Available when `private/config.yml` exists, on port `8538`. Every request is authenticated with the service `m2m-token`, sent as-is (no `Bearer` prefix):

```
Authorization: <m2m-token>
```

The token identifies the service: you only see that service's notifications. A missing or unknown token returns `401`.

### `GET /history/list`

In-app notifications of a target, newest first.

```sh
curl -H "Authorization: $TOKEN" \
  "http://localhost:8538/history/list?target_id=user-42&read=false&limit=20"
```

| Parameter           | Default      | Description                                                              |
| ------------------- | ------------ | ------------------------------------------------------------------------ |
| `target_id`         | required     | Recipient                                                                |
| `read`              | —            | `true`: only read, `false`: only unread                                  |
| `read_after`        | —            | `read_at >=` date                                                        |
| `read_before`       | —            | `read_at <=` date                                                        |
| `types`             | —            | Types separated by `;`, e.g. `orders.shipped;orders.delivered`           |
| `created_at`        | —            | Exact creation date                                                      |
| `created_at_after`  | —            | `created_at >=` date                                                     |
| `created_at_before` | —            | `created_at <=` date                                                     |
| `sort_by`           | `created_at` | Columns separated by `;`: `created_at`, `read_at`, `type`, `uuid`        |
| `sort_order`        | `desc`       | `asc` or `desc`                                                          |
| `limit`             | `50`         | 1–1000                                                                   |
| `page`              | `1`          | 1-based                                                                  |

Dates accept ISO 8601 (`2026-12-25`, `2026-12-25T10:00:00Z`) and are compared in UTC.

Response `200`:

```json
[
  {
    "uuid": "0193f5a2-7c4e-7b1a-9f3e-2d1c0b9a8e7f",
    "service": "shop",
    "type": "orders.shipped",
    "payload": { "order_id": 1234 },
    "links": { "browser": "/orders/1234" },
    "target_id": "user-42",
    "created_at": "2026-12-25T10:00:00.000Z",
    "updated_at": null,
    "read_at": null
  }
]
```

Invalid parameters return `400`:

```json
{ "error": "Invalid data", "details": [{ "message": "target_id is <reason>" }] }
```

Expose this API to your frontend through your own backend: the token grants access to every target of the service.
