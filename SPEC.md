# SmPromper — Specification

A free, open-source teleprompter for video creators. No subscriptions, no watermarks,
no account required.

## 1. Goal

Replace the paywalled teleprompter apps with a tool that:
- Is **free** and works on any device.
- Displays a script scrolling smoothly so you can read it while recording on a
  separate camera/phone.
- Supports **both** recording setups: reading directly off a screen, and reading
  off a beam-splitter teleprompter (which requires mirrored text).

## 2. Platform — Web app (PWA)

- Single static site: `index.html` + `styles.css` + `app.js`. No build step.
- Hostable free on GitHub Pages.
- Installable / offline-capable via a service worker (Progressive Web App).
- Runs on desktop, tablet, and phone browsers.
- The app **displays** the script only; the user records on their own camera/phone.
  (No video capture in v1 — keeps it simple and avoids permissions/storage.)

## 3. Two views

### Editor view
- Title field + large script textarea.
- Live word count and estimated read time.
- Autosaves to `localStorage` as you type.
- Saved-scripts dropdown: create, switch, rename (via title), delete.
- "Start Prompter" button.

### Prompter view (fullscreen, black background)
- Large, centered, high-contrast scrolling text.
- Fixed **reading-guide line** marking where to look.
- Floating control bar (auto-hides while idle, re-shows on mouse move / tap).

## 4. v1 Feature set (all confirmed in scope)

### A. Core scrolling
- Smooth, frame-rate-independent auto-scroll (requestAnimationFrame, time-based).
- **Speed** control (slider + arrow keys).
- **Font size** control (slider + `+`/`-`).
- **Width / margin** control so line length is comfortable.
- **Mirror horizontal** (⇄) for beam-splitter glass.
- **Flip vertical** (⇅) for overhead/ceiling-mounted rigs.
- **Fullscreen** toggle.
- Play / Pause, Restart-to-top.

### B. Saved scripts
- Multiple scripts persisted in `localStorage`.
- Each has a title, body, and last-edited timestamp.
- Switch / create / delete from the editor toolbar.

### C. Remote & keyboard control (hands-free while recording)
- `Space` play/pause, `↑/↓` speed, `←/→` nudge scroll, `+/-` font,
  `R`/`Home` restart, `M` mirror, `V` flip, `F` fullscreen, `H` hide controls,
  `Esc` exit.
- Bluetooth presentation remotes emit standard key events (PageUp/Down, arrows),
  so they work for free.

### D. Countdown + reading guide
- Optional 3-2-1 countdown before scrolling begins.
- Persistent reading-guide marker line at a fixed vertical position.

## 5. Persistence model (localStorage)

```
smprompter:scripts  -> [{ id, title, body, updatedAt }]
smprompter:settings -> { speed, fontSize, width, mirrorH, mirrorV, countdown }
smprompter:lastId   -> id of last-opened script
```

All data stays on the user's device. No server, no tracking.

## 6. Non-goals for v1 (possible later)

- In-app video/audio recording.
- Cloud sync / accounts.
- Rich text formatting, images, cue markers.
- Voice-activated scrolling (scroll follows your speech).
- Desktop/mobile native wrappers (Tauri/Electron/Capacitor) — same code, later.

## 7. Tech

- **React Router v7** in **framework mode** (SSR + Vite), React 19, TypeScript.
- Routes: `/` (editor) and `/prompt/:id` (prompter), each using a `clientLoader`
  + `HydrateFallback` since data lives in client-only `localStorage`.
- Scroll engine: `app/lib/useTeleprompter.ts`; persistence: `app/lib/storage.ts`.
- Service worker + web manifest (in `public/`) for offline/PWA install.
- Deploy to any Node host (`npm run start` via `@react-router/serve`). Can switch
  to `ssr: false` for a static/GitHub-Pages build if desired.
