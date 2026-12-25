# Pubblicazione v0.0.1 su GitHub

Stato al 2026-12-25: test 97/97 verdi, `npm run build`, `npx biome ci` e `docker build` ok. Bloccanti (sez. 1) risolti, da committare; nessun remote git, nessun tag.

## 1. Bloccanti

### ✅ 1.1 `biome ci` rosso (rompe anche il `Dockerfile`, che lo esegue)

- Biome controlla `private/` perché `vcs.useIgnoreFile` non è attivo. In `biome.json`:

  ```json
  "vcs": { "enabled": true, "clientKind": "git", "useIgnoreFile": true }
  ```
- `tests/utils/mq.test.ts` non è formattato:

  ```sh
  npx biome format --write tests/utils/mq.test.ts
  npx biome ci   # deve uscire con 0 (i 61 warning non bloccano)
  ```

- Anche `src/services/logger.ts` non era formattato (nascosto dal limite di diagnostiche di Biome).

### ✅ 1.1b Immagine Docker senza `defaults/`

- Lo stage finale copiava solo `dist/`: all'avvio `defaults/config/config.yml` mancava. Aggiunto `COPY --from=build /home/notify-mq/defaults ./defaults`.

### ✅ 1.2 README e licenza

- `README.md`: cos'è, requisiti (Node LTS, MySQL, RabbitMQ, SMTP), configurazione (`defaults/config/config.yml` → `private/config.yml`), `npm run dev` / `npm test` / Docker, link a `docs/notifications.md`.
- `LICENSE` (es. MIT) e i campi in `package.json`:

  ```json
  "license": "MIT",
  "private": true,
  "repository": { "type": "git", "url": "git+https://github.com/gabrielebellani/notify-mq.git" }
  ```

  `"private": true` evita un `npm publish` accidentale.

### ✅ 1.3 `docs/` non tracciata

- `docs/notifications.md` → da committare (è la documentazione del contratto dei messaggi).
- `docs/plan.md` e `docs/volo.md` sono note di lavoro personali: rimuoverle o aggiungerle a `.gitignore`.

## 2. Da verificare prima del push

- **Email nei commit**: la history usa un indirizzo personale, che diventerà pubblico. Se non va bene, usare l'indirizzo noreply di GitHub _prima_ del primo push (dopo serve riscrivere la history):

  ```sh
  git config user.email "<id>+gabrielebellani@users.noreply.github.com"
  ```

  e, per i commit già fatti, `git filter-repo --email-callback ...` (o lasciarli così).
- Nessun segreto tracciato: `private/`, `.env` sono in `.gitignore`; `defaults/config/config.yml` contiene solo placeholder (`password`, `guest:guest`). Ricontrollare con:

  ```sh
  git ls-files | grep -E 'private|\.env'   # deve essere vuoto
  ```

## 3. Pubblicazione

```sh
# 1. verifica finale
npm ci && npm test && npm run build && npx biome ci
docker build -t notify-mq:0.0.1 .

# 2. commit delle correzioni
git add .gitignore Dockerfile biome.json package.json tests/utils/mq.test.ts src/services/logger.ts README.md LICENSE publish.md docs/notifications.md
git commit -m "chore: prepare v0.0.1 release"

# 3. crea il repo vuoto su github.com/new (nome: notify-mq, senza README/licenza), poi:
git remote add origin git@github.com:gabrielebellani/notify-mq.git
git push -u origin main

# 4. tag
git tag -a v0.0.1 -m "notify-mq v0.0.1"
git push origin v0.0.1
```

5. Release: su GitHub → _Releases_ → _Draft a new release_ → tag `v0.0.1`, spunta _Set as a pre-release_ (0.0.x), note di rilascio, ad es.:
   - consumo eventi di notifica da RabbitMQ, canale email con retry (code di ritardo + dead-letter)
   - notifiche in-app su MySQL e API HTTP per lo storico (autenticazione M2M)
   - template Handlebars per servizio/lingua

   In alternativa, con la CLI (`brew install gh && gh auth login`):

   ```sh
   gh release create v0.0.1 --prerelease --title "v0.0.1" --generate-notes
   ```

## 4. Facoltativo

- GitHub Actions che esegue `npm ci && npx biome ci && npm test && npm run build` su push/PR.
- Immagine Docker su GHCR (`ghcr.io/gabrielebellani/notify-mq:0.0.1`).
- `index.ts:11` ha ancora un `TODO: log` nel catch di avvio.
