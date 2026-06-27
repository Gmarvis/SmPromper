# 🎬 SmPromper

A **free, open-source teleprompter** for video creators. No subscriptions, no
watermarks, no account. Built with **React Router v7** (framework mode, SSR +
Vite). Your scripts never leave your device.

> Built because the good teleprompter apps are paywalled — this one isn't.

## Features

- **Smooth, steady scroll** — frame-rate-independent, so the pace is identical on
  any device.
- **Live controls** — adjust **speed**, **font size**, and **text width** while
  you read.
- **Mirror & flip** — `⇄ Mirror` for beam-splitter teleprompter glass, `⇅ Flip`
  for ceiling/overhead rigs. Works for reading straight off the screen too.
- **3-2-1 countdown** before scrolling starts + a fixed **reading-guide line** so
  you always know where to look.
- **Saved scripts** — keep as many as you like, switch between them, all stored
  locally in your browser.
- **Hands-free** — full keyboard control, and Bluetooth presentation remotes work
  out of the box.
- **Installable & offline** — it's a PWA, so you can "Install app" and use it with
  no internet.
- **100% local & private** — no server-side storage, no tracking, no analytics.

## Tech stack

- [React Router v7](https://reactrouter.com/) — **framework mode** with
  server-side rendering and Vite.
- React 19 + TypeScript.
- `localStorage` for all data; a service worker + web manifest for PWA/offline.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173 with HMR
```

Other scripts:

```bash
npm run typecheck  # react-router typegen + tsc
npm run build      # production build -> build/
npm run start      # serve the production build
```

## Routes

| Route | File | Purpose |
|---|---|---|
| `/` | `app/routes/home.tsx` | Editor — write, save, and switch scripts |
| `/prompt/:id` | `app/routes/prompter.tsx` | Fullscreen scrolling prompter for a script |

Both routes use a `clientLoader` (data lives in `localStorage`, which is
client-only) with a `HydrateFallback` shown during SSR/hydration. The scroll
engine lives in `app/lib/useTeleprompter.ts`; persistence in `app/lib/storage.ts`.

### Keyboard shortcuts (in the prompter)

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

## Deploy

This is an SSR app, so it needs a Node runtime. `npm run build` produces:

```
build/client/   static assets (served by any CDN / static host)
build/server/   the server bundle (run with: npm run start)
```

Deploy the whole thing to any Node host (Fly.io, Render, Railway, a VPS, etc.),
or to a platform with a React Router v7 preset (Vercel, Netlify). The included
`Dockerfile`-free `npm run start` uses `@react-router/serve`.

> Prefer a purely static, free-on-GitHub-Pages deploy? React Router v7 also
> supports SPA/prerender mode — set `ssr: false` in `react-router.config.ts` and
> `npm run build` emits a static `build/client/` you can host anywhere. (The app
> is fully client-driven, so it works the same either way.)

## Persistence

Everything is saved in `localStorage`:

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

MIT — free to use, modify, and share. See [LICENSE](./LICENSE).
