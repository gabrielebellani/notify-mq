# Roadmap

Current version: `0.0.1`. Items are grouped by priority, not by release date.

## Next

- **`app_id` as default service**: read the AMQP `app_id` message property and use it for notifications without `service` (the model already supports it, the consumer doesn't pass it).
- **In-app read state API**: endpoints to mark one notification as read/unread and all as read for a target (the queries exist in `src/services/history.ts`), plus an unread count.
- **Markdown and text emails**: convert `md` templates to HTML and send a plain-text alternative part, instead of sending the rendered source as HTML.
- **Structured logging**: replace `console.*` with a logger (levels, JSON output), log startup failures.

## Push channel

- `nmq_push` queue with retries and DLQ, same model as email.
- Providers: FCM, APNs, Web Push; credentials per service.
- Device token registry or token passed in the notification.
- Title/body from templates, link resolution between notification `links` and template default links.

## Reliability

- Event idempotency: deduplicate on the event `uuid` so a redelivered event doesn't store in-app notifications twice.
- Retry policy (delays, max attempts) configurable instead of hardcoded.
- Reconnect to RabbitMQ instead of exiting on connection loss.
- Health/readiness endpoint for orchestrators.

## Configuration

- Environment variable overrides (secrets without a config file).
- Configurable HTTP port.
- Validation of `config.yml` at startup with clear errors.

## Templating

- Shared partials and layouts (common header/footer per service).
- Custom helpers (dates, numbers, i18n formatting).
- Template preview endpoint or CLI.

## Project

- Documentation on GitHub Pages.
- CI with GitHub Actions: `biome ci`, tests, build.
- Docker image published on GHCR.
