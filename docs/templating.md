# Templating

Templates are [Handlebars](https://handlebarsjs.com/guide/) files rendered with the notification `payload`. They are used by the [email](channels/email.md) channel (in-app notifications have no template).

## Where templates live

The templates root of a service is `services.<service>.templates`, or `templates.dir` when missing (see [Configuration](configuration.md#templates)).

The notification `type` is split on dots into directories, the last segment is the file name:

```
type: auth.password.reset   →   <root>/auth/password/reset.*
```

`type` may only contain letters, digits, `_`, `-` and dots between segments.

## Lookup order

Only files with the requested extension (`email.meta.extension`, default `hbs`) are considered. With `locale` = `it` and channel `email`, the first existing file wins:

1. `reset.it.email.hbs`
2. `reset.it.hbs`
3. `reset.email.hbs`
4. `reset.hbs`

Without a locale (or with an invalid one: allowed chars are letters, digits, `_`, `-`) only 3 and 4 are tried. If no file exists the attempt fails and is [retried](channels/email.md#retries), so deploy the template before sending notifications of a new type.

Files must be between 1 byte and 3 MB. They are read on every send: you can update templates without restarting.

Example layout:

```
private/templates/
├── auth/
│   ├── welcome.hbs          # fallback
│   ├── welcome.it.hbs       # Italian
│   └── welcome.en.hbs
└── orders/
    └── shipped.email.hbs
```

## Formats

| Extension     | Subject                                             | Default links                            |
| ------------- | --------------------------------------------------- | ---------------------------------------- |
| `hbs`, `html` | element with `id="subject"` (removed from the body) | elements with `id="url_<target>"`        |
| `md`          | first `# Heading` line (removed)                    | `[url_<target>]: <link>` lines           |
| `txt`         | first line `[Subject]: ...` (removed)               | `[url_<target>]: <link>` lines (removed) |

`hbs` and `html` behave the same: both are parsed and serialized back as HTML.

### HTML / hbs

```hbs
<html>
  <head><title id="subject">Welcome {{name}}!</title></head>
  <body>
    <p>Hi {{name}}, your account is ready.</p>
    <a id="url_browser" href="https://app.example.com/start">Get started</a>
  </body>
</html>
```

### Markdown

```md
# Welcome {{name}}!

Hi {{name}}, your account is ready: [get started][url_browser].

[url_browser]: https://app.example.com/start
```

### Text

```txt
[Subject]: Welcome {{name}}!
[url_browser]: https://app.example.com/start
Hi {{name}}, your account is ready.
```

## Handlebars

The context is the notification `payload`:

```json
{ "payload": { "name": "Alice", "items": [{ "sku": "A1", "qty": 2 }], "premium": true } }
```

```hbs
<p>Hi {{name}}</p>
{{#if premium}}<p>Thanks for being premium.</p>{{/if}}
<ul>
  {{#each items}}<li>{{sku}} × {{qty}}</li>{{/each}}
</ul>
```

- `{{value}}` is HTML-escaped, `{{{value}}}` is not: never use triple braces on user-provided data.
- Only the [built-in helpers](https://handlebarsjs.com/guide/builtin-helpers.html) are available (`if`, `unless`, `each`, `with`, `lookup`, `log`). No custom helpers or partials yet.
- A missing value renders as an empty string.

## Default links

A template can declare the default links of its notification type, one per target (`browser`, `app`, `ios`, ...), with the syntax in the [formats table](#formats). Links can use params (`href="/orders/{{order_id}}"`) and are validated after rendering with the same rules as notification links: unsafe ones are dropped.

They are extracted already, and will be used by channels that open a link (push). When a notification also carries `links`, those win: a string link wins over every target, an object link only on its own targets.
