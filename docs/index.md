# notify-mq

RabbitMQ-first multichannel notification service.

Your services publish **notification events** to RabbitMQ. notify-mq validates them, stores in-app notifications in MySQL, renders and sends emails over SMTP (with delayed retries and dead-lettering) and exposes an HTTP API to read the in-app history.

```
producer ──► [nmq exchange] ──► nmq queue ──► notify-mq ──┬──► MySQL (in_app)
                                                          └──► nmq_email queue ──► SMTP
                                                                     ▲   │ failure
                                                                     └── delay queues ──► nmq_email.dlq
```

> Status: `0.0.1`, early release. Delivered channels: `in_app`, `email`. `push` is accepted by the schema but not delivered yet.

## Documentation

| Page                                  | What's inside                                                         |
| ------------------------------------- | --------------------------------------------------------------------- |
| [Configuration](configuration.md)     | `config.yml`: services, templates, SMTP, MySQL, RabbitMQ              |
| [Channels](channels/index.md)         | How a notification fans out to channels, one page per channel         |
| [Templating](templating.md)           | Template lookup, Handlebars, subject and default links extraction     |
| [Usage](usage.md)                     | Integrating an app: message contract, publishing, HTTP history API    |
| [Roadmap](roadmap.md)                 | Known limitations and planned work                                    |

## Quick start

```sh
npm ci
cp defaults/config/config.yml private/config.yml   # then edit it
npm run dev
```

Requirements: Node.js LTS, MySQL, RabbitMQ 4 (quorum queues), an SMTP server. Database tables and the RabbitMQ topology are created automatically at startup.

With Docker:

```sh
docker build -t notify-mq .
docker run -p 8538:8538 -v "$PWD/private:/home/notify-mq/private" notify-mq
```
