# Configuration

notify-mq reads two YAML files, relative to the working directory:

1. `defaults/config/config.yml`: shipped defaults, don't edit it.
2. `private/config.yml`: your overrides (git-ignored). Define only the keys you want to change.

The two are deep-merged (`lodash.merge`), the private file wins.

> Without `private/config.yml` the service starts with the defaults only and **the HTTP APIs are disabled**.

Changes are read at startup only: restart the service after editing.

## Full example

```yaml
services:
  billing:
    m2m-token: "a-long-random-secret"
    templates: "./private/templates/billing"
    email:
      from: "noreply@billing.example.com"
      allowed-senders:
        - "invoices@billing.example.com"

templates:
  dir: "./private/templates"

smtp:
  host: "smtp.example.com"
  port: 465
  use-ssl: true
  username: "smtp-user"
  password: "smtp-password"

database:
  mysql:
    host: "127.0.0.1"
    port: 3306
    database: notify_mq
    user: notify
    password: "db-password"

amqp:
  connection:
    url: "amqp://user:password@rabbitmq:5672/vhost"
```

## `services`

Every notification belongs to a service (see [Usage › Service](usage.md#service)). Per-service settings live under `services.<service>`. A service with no entry still works: no HTTP APIs, templates from `templates.dir`, no default sender.

Service names: letters, digits, `-`, `_`, starting with a letter, max 64 chars. Notifications without a service use `default`.

| Key                     | Type     | Default         | Description                                                                                    |
| ----------------------- | -------- | --------------- | ---------------------------------------------------------------------------------------------- |
| `m2m-token`             | string   | —               | Token for the HTTP APIs. It identifies the service: requests only see that service's data      |
| `templates`             | string   | `templates.dir` | Templates root directory for this service                                                      |
| `email.from`            | string   | —               | Sender used when the notification has no `email.from`                                          |
| `email.allowed-senders` | string[] | `[]`            | The only values a notification may pass as `email.from`. Anything else makes the event invalid |

Use a long random value for `m2m-token` (e.g. `openssl rand -hex 32`) and a different one per service.

## `templates`

| Key   | Default     | Description                                                    |
| ----- | ----------- | -------------------------------------------------------------- |
| `dir` | `./private` | Templates root, used by services without their own `templates` |

See [Templating](templating.md) for the directory layout.

## `smtp`

| Key        | Default     | Description                                                                                              |
| ---------- | ----------- | -------------------------------------------------------------------------------------------------------- |
| `host`     | `127.0.0.1` | SMTP host                                                                                                |
| `port`     | `25`        | SMTP port                                                                                                |
| `use-ssl`  | `false`     | `true` for implicit TLS (usually port 465). With `false`, STARTTLS is still used if the server offers it |
| `username` | `smtp`      | Leave empty to connect without authentication                                                            |
| `password` | `password`  |                                                                                                          |

## `database.mysql`

Either a connection URL:

```yaml
database:
  mysql:
    url: "mysql://user:password@host:3306/notify_mq"
```

or the single fields `host`, `port`, `database`, `user`, `password` (defaults: `127.0.0.1`, `3306`, `notify_mq`, `root`, `password`). `url` wins when both are set.

The database must exist. Tables are created at startup by the migrations in `defaults/db/*.sql`, applied once each and tracked in `nmq_migrations`. Dates are stored in UTC.

| Table                      | Content                                                  |
| -------------------------- | -------------------------------------------------------- |
| `nmq_in_app_notifications` | In-app notifications (the history read by the HTTP API)  |
| `nmq_notification_log`     | One row per outgoing message (email): attempts, failures |

## `amqp.connection`

Either a URL:

```yaml
amqp:
  connection:
    url: "amqp://guest:guest@localhost:5672"
```

or the [amqplib connect options](https://amqp-node.github.io/amqplib/channel_api.html#connect) (`hostname`, `port`, `username`, `password`, `vhost`, `heartbeat`, ...). Without the key it falls back to `amqp://guest:guest@localhost:5672`.

notify-mq declares its exchange and queues at startup (idempotent). There is no auto-reconnect: when the connection drops the process exits with code 1, so run it under a supervisor that restarts it (Docker `restart: unless-stopped`, Kubernetes, systemd).

## HTTP server

Listens on port `8538` (fixed). It only starts when `private/config.yml` exists.

## Docker

The image runs from `/home/notify-mq`. Mount your `private/` directory there, with `config.yml` and the templates:

```sh
docker run -p 8538:8538 -v "$PWD/private:/home/notify-mq/private" notify-mq
```

Template paths in `config.yml` are relative to `/home/notify-mq`, so `./private/templates` works both locally and in the container.
