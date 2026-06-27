# 🎬 SmPromper

A **free, open-source teleprompter** for video creators. No subscriptions, no
watermarks, no account. It runs entirely in your browser, works offline, and your
scripts never leave your device.

> Built because the good teleprompter apps are paywalled — this one isn't.

## Features

- **Smooth, steady scroll** — frame-rate-independent, so the pace is identical on
  any device.
- **Live controls** — adjust **speed**, **font size**, and **text width** while
  you read.
- **Mirror & flip** — `⇄ Mirror` for beam-splitter teleprompter glass, `⇅ Flip`
  for ceiling/overhead rigs. Works for reading straight off the screen too.
- **3-2-1 countdown** before scrolling starts (toggleable) + a fixed
  **reading-guide line** so you always know where to look.
- **Saved scripts** — keep as many as you like, switch between them, all stored
  locally in your browser.
- **Hands-free** — full keyboard control, and Bluetooth presentation remotes work
  out of the box.
- **Installable & offline** — it's a PWA, so you can "Install app" and use it with
  no internet.
- **100% local & private** — no server, no tracking, no analytics.

## Use it

1. Open the app (host it yourself — see below — or run locally).
2. Type or paste your script and give it a title.
3. Press **▶ Start Prompter**.
4. After the countdown, the text scrolls. Tweak speed/font/width live, and use
   **⇄ Mirror** if you're reading off teleprompter glass.

### Keyboard shortcuts

| Key | Action |
|---|---|
| `Space` | Play / Pause |
| `↑` / `↓` | Speed up / down |
| `←` / `→` (or `PageUp`/`PageDown`) | Nudge / jump scroll |
| `+` / `-` | Font size |
| `R` / `Home` | Restart from top |
| `M` | Mirror horizontally |
| `V` | Flip vertically |
| `F` | Fullscreen |
| `H` | Hide / show controls |
| `Esc` | Exit prompter |

💡 A cheap Bluetooth presentation remote emits these standard keys, so you can
drive the scroll hands-free while recording.

## Run locally

No build step, no dependencies. Just serve the folder:

```bash
# Python
python3 -m http.server 8000
# then open http://localhost:8000

# or Node
npx serve .
```

A service worker is used for offline support, which needs `http://` (not
`file://`), so use a local server rather than opening `index.html` directly.

## Deploy free on GitHub Pages

1. Push this repo to GitHub.
2. **Settings → Pages → Build and deployment → Source: Deploy from a branch.**
3. Pick the branch and `/ (root)` folder, then **Save**.
4. Your teleprompter is live at `https://<you>.github.io/<repo>/`.

Because it's a static site, any static host works too (Netlify, Vercel, Cloudflare
Pages, etc.).

## How it works

| File | Role |
|---|---|
| `index.html` | Editor + prompter markup |
| `styles.css` | Dark theme, layout, fullscreen prompter |
| `app.js` | Scroll engine, controls, shortcuts, local storage |
| `manifest.webmanifest` + `sw.js` | PWA install + offline cache |
| `SPEC.md` | Design spec |

Scripts and settings are saved in `localStorage`:

```
smprompter:scripts   list of { id, title, body, updatedAt }
smprompter:settings  { speed, fontSize, width, mirrorH, mirrorV, countdown }
smprompter:lastId    last opened script
```

## Roadmap (not in v1)

- In-app video/audio recording
- Cloud sync across devices
- Voice-activated scrolling (text follows your speech)
- Native desktop/mobile wrappers (same code, via Tauri/Capacitor)

## License

MIT — free to use, modify, and share.
