# Vanta

A keyless, ChatGPT-style AI assistant you can open in a browser: streaming chat, free image generation, themes, plugins pages, scheduled prompts and a PWA shell. Visitors never need an API key — the Worker holds one and only allows free models.

Live: https://site-b9ea1168c64b4b9ca02696df415ecaa8.freebuff.page

## What's inside

- Streaming chat through `POST /api/chat` with a 10-model free fallback chain.
- Images through `POST /api/image`: FLUX.1 schnell on a public Hugging Face Space, with Pollinations as the fallback. 1K/2K/4K sizes, webp output.
- Per-IP rate limits in Cloudflare D1 (`rate_limits` table), with an in-memory fallback for local runs.
- Name-only profile (no accounts), local storage for chats, images, presets and settings.
- Sidebar pages: Chats, Images, Scheduled, Library, Plugins, Explore, Settings.
- Command palette (Ctrl K): arrow/Enter navigation, share, export, and delete actions for a chat, all chats, or generated images.
- Themes: default, Minecraft and Hacker (with matrix rain), plus appearance overrides for accent, background and text colour.
- Composer extras: Think toggle, image mode, prompt presets, drag-and-drop files, voice input and speech.
- Share links encoded in the URL hash (gzip + base64) — no server storage involved.
- PWA manifest, icons, install prompt and an offline UI shell (`sw.js`).

## Run locally

Serve the folder with any static server (service workers need `https` or `localhost`):

```bash
npx serve .
```

Chat and images need the Worker routes. Open the page through a deployed site, or run `wrangler dev` with the `manifest.json` assets directory and the `DB` / `OPENROUTER_API_KEY` bindings.

## Deploy

The hosting unit is `worker.js` plus the static folder. `manifest.json` describes it:

```json
{ "entrypoint": "worker.js", "compatibilityDate": "2026-11-01", "assetsDirectory": "./site", "spa": true }
```

Two bindings are required:

| Binding | Type | Purpose |
|---|---|---|
| `DB` | D1 database | Durable per-IP rate limits |
| `OPENROUTER_API_KEY` | Secret | Free-model chat proxy (never sent to visitors) |

`manifest.json` here points at `./site` because this workspace keeps the deploy copy there; point it at the folder that holds `index.html` when you deploy from a clone.

## Add it to GitHub

```bash
# 1. unzip this project into a folder, then
cd vanta
git init
git add -A
git commit -m "Vanta: keyless AI assistant with chat, images, themes and plugins"

# 2. create the repo and push (GitHub CLI)
gh repo create vanta --public --source=. --remote=origin --push

# or, with an existing repo
git remote add origin https://github.com/<you>/vanta.git
git branch -M main
git push -u origin main
```

Never commit keys. Keep `OPENROUTER_API_KEY` in the host's secret store, add `.secrets/` and `.env` to `.gitignore`, and note that GitHub Pages serves static files only — `/api/chat` and `/api/image` need the Worker host.

## Layout

```text
index.html            markup: sidebar, views, composer, dialogs
css/                  glass/layout/components + chatgpt.css + themes.css
js/app.js             bootstrap, name prompt, install prompt, shared links
js/ui.js              rendering, composer, actions, command palette
js/views.js           Scheduled / Library / Plugins / Explore pages
js/ai.js              streaming chat, presets, think mode
js/images.js          image requests, gallery, storage shrinking
js/settings.js        defaults, models, themes, appearance, import/export
js/storage.js         localStorage persistence (migrates older wxter data)
js/effects.js         matrix rain for the Hacker theme
js/voice.js           speech recognition and synthesis
worker.js             static passthrough + /api/chat + /api/image
manifest.json         deploy manifest (Worker + assets + D1)
sw.js                 offline shell cache
```

## Notes and limits

- Plugins are local toggles, not real OAuth connections.
- "Search the web" has no live browsing; answers come from the model.
- Scheduled prompts fire only while the tab is open.
- Free image providers are best-effort: the Hugging Face Space can be busy, and the Pollinations fallback is rate limited.
- No accounts: clearing browser storage deletes chats and images.
