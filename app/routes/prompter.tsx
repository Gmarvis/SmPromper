import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import type { Route } from "./+types/prompter";
import type { Settings } from "~/lib/types";
import { loadScripts, loadSettings, saveSettings } from "~/lib/storage";
import { useTeleprompter } from "~/lib/useTeleprompter";

export function meta(_: Route.MetaArgs) {
  return [{ title: "SmPromper · Prompter" }];
}

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  const script = loadScripts().find((s) => s.id === params.id) ?? null;
  return { script, settings: loadSettings() };
}

export function HydrateFallback() {
  return <div className="boot-screen">Loading prompter…</div>;
}

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

export default function Prompter({ loaderData }: Route.ComponentProps) {
  const navigate = useNavigate();
  const { script } = loaderData;

  const [settings, setSettings] = useState<Settings>(loaderData.settings);
  const [controlsHidden, setControlsHidden] = useState(false);
  const [count, setCount] = useState<number | null>(null); // countdown number
  const [showHelp, setShowHelp] = useState(false);

  const prompterRef = useRef<HTMLElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const { scrollRef, textRef, playing, toggle, play, pause, restart, nudge, measure } =
    useTeleprompter(settings.speed);

  // --- settings mutators (persist on every change) ---
  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const setSpeed = (v: number) => update({ speed: clamp(v, 10, 400) });
  const setFont = (v: number) => update({ fontSize: clamp(v, 24, 160) });
  const setWidth = (v: number) => update({ width: clamp(v, 40, 100) });
  const toggleMirrorH = () => update({ mirrorH: !settings.mirrorH });
  const toggleMirrorV = () => update({ mirrorV: !settings.mirrorV });

  // re-measure scroll distance when text geometry changes
  useEffect(() => {
    measure();
  }, [settings.fontSize, settings.width, script?.body, measure]);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      prompterRef.current?.requestFullscreen?.().catch(() => {});
    }
  }, []);

  // --- controls auto-hide ---
  const revealControls = useCallback(() => {
    setControlsHidden(false);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setControlsHidden(true), 3500);
  }, []);

  // --- countdown then scroll (runs once on mount) ---
  useEffect(() => {
    revealControls();
    if (!settings.countdown) {
      play();
      return;
    }
    let n = 3;
    setCount(n);
    countTimer.current = setInterval(() => {
      n -= 1;
      if (n <= 0) {
        if (countTimer.current) clearInterval(countTimer.current);
        countTimer.current = null;
        setCount(null);
        play();
      } else {
        setCount(n);
      }
    }, 900);
    return () => {
      if (countTimer.current) clearInterval(countTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- keyboard / remote shortcuts ---
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (showHelp) {
        if (e.key === "Escape") setShowHelp(false);
        return;
      }
      let handled = true;
      switch (e.key) {
        case " ":
        case "Spacebar":
          toggle();
          break;
        case "ArrowUp":
          setSpeed(settings.speed + 10);
          break;
        case "ArrowDown":
          setSpeed(settings.speed - 10);
          break;
        case "ArrowRight":
        case "PageDown":
          nudge(window.innerHeight * 0.4);
          break;
        case "ArrowLeft":
        case "PageUp":
          nudge(-window.innerHeight * 0.4);
          break;
        case "+":
        case "=":
          setFont(settings.fontSize + 4);
          break;
        case "-":
        case "_":
          setFont(settings.fontSize - 4);
          break;
        case "r":
        case "R":
        case "Home":
          restart();
          break;
        case "m":
        case "M":
          toggleMirrorH();
          break;
        case "v":
        case "V":
          toggleMirrorV();
          break;
        case "f":
        case "F":
          toggleFullscreen();
          break;
        case "h":
        case "H":
          setControlsHidden((h) => !h);
          break;
        case "Escape":
          navigate("/");
          break;
        default:
          handled = false;
      }
      if (handled) {
        e.preventDefault();
        if (e.key !== "h" && e.key !== "H") revealControls();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!script) {
    return (
      <main className="error-screen">
        <h1>Script not found</h1>
        <p>This script may have been deleted.</p>
        <Link className="btn btn-primary" to="/">
          Back to editor
        </Link>
      </main>
    );
  }

  const scrollClass = [
    "prompter-scroll",
    settings.mirrorH ? "mirror-h" : "",
    settings.mirrorV ? "mirror-v" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      ref={prompterRef}
      className="prompter"
      onMouseMove={revealControls}
      onTouchStart={revealControls}
    >
      <div className="reading-guide" />
      <div ref={scrollRef} className={scrollClass}>
        <div
          ref={textRef}
          className="prompter-text"
          style={{ fontSize: settings.fontSize, width: `${settings.width}%` }}
        >
          {script.body || "Your script is empty — add some text in the editor."}
        </div>
      </div>

      {count !== null && (
        <div className="countdown">
          <span key={count}>{count}</span>
        </div>
      )}

      <div className={`controls${controlsHidden ? " faded" : ""}`}>
        <button className="ctrl ctrl-icon" onClick={() => navigate("/")} title="Exit (Esc)">
          ✕
        </button>
        <button className="ctrl ctrl-play" onClick={toggle} title="Play / Pause (Space)">
          {playing ? "❚❚" : "▶"}
        </button>
        <button className="ctrl ctrl-icon" onClick={restart} title="Restart (R / Home)">
          ⟲
        </button>

        <div className="ctrl-group">
          <label>Speed</label>
          <input
            type="range"
            min={10}
            max={400}
            value={settings.speed}
            onChange={(e) => setSpeed(+e.target.value)}
          />
          <span className="ctrl-val">{settings.speed}</span>
        </div>

        <div className="ctrl-group">
          <label>Font</label>
          <input
            type="range"
            min={24}
            max={160}
            value={settings.fontSize}
            onChange={(e) => setFont(+e.target.value)}
          />
          <span className="ctrl-val">{settings.fontSize}</span>
        </div>

        <div className="ctrl-group">
          <label>Width</label>
          <input
            type="range"
            min={40}
            max={100}
            value={settings.width}
            onChange={(e) => setWidth(+e.target.value)}
          />
          <span className="ctrl-val">{settings.width}</span>
        </div>

        <button
          className={`ctrl ctrl-toggle${settings.mirrorH ? " active" : ""}`}
          onClick={toggleMirrorH}
          title="Mirror horizontally (M)"
        >
          ⇄ Mirror
        </button>
        <button
          className={`ctrl ctrl-toggle${settings.mirrorV ? " active" : ""}`}
          onClick={toggleMirrorV}
          title="Flip vertically (V)"
        >
          ⇅ Flip
        </button>
        <button className="ctrl ctrl-icon" onClick={toggleFullscreen} title="Fullscreen (F)">
          ⛶
        </button>
        <button className="ctrl ctrl-icon" onClick={() => setShowHelp(true)} title="Shortcuts">
          ?
        </button>
      </div>

      {controlsHidden && (
        <button
          className="show-controls"
          onClick={revealControls}
          title="Show controls"
        >
          ⚙
        </button>
      )}

      {showHelp && (
        <div className="modal" onClick={() => setShowHelp(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>Keyboard shortcuts</h2>
            <ul className="shortcuts">
              <li><kbd>Space</kbd> Play / Pause</li>
              <li><kbd>↑</kbd> <kbd>↓</kbd> Adjust speed</li>
              <li><kbd>←</kbd> <kbd>→</kbd> Nudge / jump scroll</li>
              <li><kbd>+</kbd> <kbd>−</kbd> Font size</li>
              <li><kbd>R</kbd> / <kbd>Home</kbd> Restart from top</li>
              <li><kbd>M</kbd> Mirror &nbsp; <kbd>V</kbd> Flip</li>
              <li><kbd>F</kbd> Fullscreen</li>
              <li><kbd>H</kbd> Hide / show controls</li>
              <li><kbd>Esc</kbd> Exit prompter</li>
            </ul>
            <p className="tip">
              💡 A Bluetooth presentation remote emits these standard keys, so you
              can drive the scroll hands-free while you record.
            </p>
            <button className="btn btn-primary" onClick={() => setShowHelp(false)}>
              Got it
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
