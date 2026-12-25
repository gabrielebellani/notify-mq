# notify-mq

RabbitMQ-first multichannel notification service.

Other services publish notification events to RabbitMQ; notify-mq stores in-app notifications in MySQL, renders and sends emails over SMTP and exposes an HTTP API to read the notification history.

> Status: `0.0.1`, early release. Channels: `in_app`, `email`. `push` is accepted by the schema but not delivered yet.

## Requirements

- Node.js LTS
- MySQL
- RabbitMQ 4
- SMTP server


## [Documentation here](https://gabrielebellani.github.io/notify-mq/)

## Configuration

Defaults live in [`defaults/config/config.yml`](defaults/config/config.yml). Put your overrides in `private/config.yml` (git-ignored); Your config.yml file can define only the properties to override.

```yaml
services:
  billing:
    m2m-token: "secret" # enables the HTTP APIs for this service
    templates: "path/to/templates/for/billing/service" # falls back to templates.dir if missing
    email:
      from: "noreply@domain.com" # default email sender address
      allowed-senders:
        - "billing@domain.com"

templates:
  dir: "./private/templates"

smtp: { username: smtp, password: password, host: "127.0.0.1", port: 25, use-ssl: false }

database:
  mysql: { host: "127.0.0.1", port: 3306, database: notify_mq, user: root, password: password }

amqp:
  connection:
    url: "amqp://guest:guest@localhost:5672"
```

Without `private/config.yml` the service starts with the defaults and **the HTTP APIs are disabled**.

## Usage

### Sending a notification

Publish a JSON message to the `nmq` direct exchange with routing key `nmq`:

```json
{
  "uuid": "event-id",
  "notifications": [
    {
      "type": "auth.welcome",
      "service": "billing",
      "target_id": "user-42",
      "channels": ["in_app", "email"],
      "locale": "it",
      "payload": { "name": "Alice" },
      "links": "https://app.test/welcome",
      "email": { "recipients": { "to": "alice@example.com" } }
    }
  ]
}
```

`service` can also be set once per event with the AMQP `app_id` property. Full message contract (services, links, templates): [`docs/usage.md`](docs/usage.md). All docs: [`docs/`](docs/index.md).

Templates (`hbs`, `html`, `md`, `txt`) are resolved from `type`: `auth.welcome` → `<templates dir>/auth/welcome`, trying `welcome.<locale>.<channel>.hbs`, `welcome.<locale>.hbs`, `welcome.<channel>.hbs`, then `welcome.hbs`.

### HTTP API

Listens on port `8538`.

```
GET /history/list?target_id=user-42
Authorization: <m2m-token of the service>
```

Optional filters: `read`, `read_after`, `read_before`, `types`, `created_at`, `created_at_after`, `created_at_before`, `sort_by`, `sort_order`, `limit` (max 1000), `page`.

## Development

```sh
npm ci
npm run dev      # watch mode
npm test         # unit tests (DB and broker are mocked)
npx biome ci     # lint + format check
npm run build && npm start
```

### Docker

```sh
docker build -t notify-mq .
docker run -p 8538:8538 -v "$PWD/private:/home/notify-mq/private" notify-mq
```

## License

[MIT](LICENSE)
