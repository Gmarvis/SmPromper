import type { Script, Settings } from "./types";

/**
 * All persistence lives in localStorage — no server, no accounts, no tracking.
 * Every accessor is SSR-safe: on the server (where there is no localStorage)
 * reads return defaults and writes are no-ops.
 */

const K_SCRIPTS = "smprompter:scripts";
const K_SETTINGS = "smprompter:settings";
const K_LAST = "smprompter:lastId";

export const defaultSettings: Settings = {
  speed: 100,
  fontSize: 64,
  width: 85,
  mirrorH: false,
  mirrorV: false,
  countdown: true,
};

const hasStorage = (): boolean =>
  typeof window !== "undefined" && !!window.localStorage;

export function loadScripts(): Script[] {
  if (!hasStorage()) return [];
  try {
    const raw = JSON.parse(localStorage.getItem(K_SCRIPTS) || "null");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function saveScripts(scripts: Script[]): void {
  if (hasStorage()) localStorage.setItem(K_SCRIPTS, JSON.stringify(scripts));
}

export function loadSettings(): Settings {
  if (!hasStorage()) return { ...defaultSettings };
  try {
    const raw = JSON.parse(localStorage.getItem(K_SETTINGS) || "null");
    return { ...defaultSettings, ...(raw || {}) };
  } catch {
    return { ...defaultSettings };
  }
}

export function saveSettings(settings: Settings): void {
  if (hasStorage()) localStorage.setItem(K_SETTINGS, JSON.stringify(settings));
}

export function getLastId(): string | null {
  return hasStorage() ? localStorage.getItem(K_LAST) : null;
}

export function setLastId(id: string): void {
  if (hasStorage()) localStorage.setItem(K_LAST, id);
}

export function uid(): string {
  return "s_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function newScript(title = "", body = ""): Script {
  return { id: uid(), title, body, updatedAt: Date.now() };
}

export const WELCOME_BODY =
  "Welcome to SmPromper — your free teleprompter.\n\n" +
  "Type or paste your script here, then press Start Prompter.\n\n" +
  "Use the sliders to set speed, font size and width. Hit the ⇄ Mirror " +
  "button if you're reading off teleprompter glass.\n\n" +
  "Press the ? button anytime to see all keyboard shortcuts. " +
  "Space plays and pauses; the up and down arrows change speed.\n\n" +
  "Happy filming!";

/**
 * Ensure there is always at least one script and a valid "current" id.
 * Seeds a welcome script on first run. Returns the resolved list + current id.
 */
export function ensureScripts(): { scripts: Script[]; currentId: string } {
  let scripts = loadScripts();
  if (scripts.length === 0) {
    scripts = [newScript("Welcome to SmPromper", WELCOME_BODY)];
    saveScripts(scripts);
    setLastId(scripts[0].id);
  }
  let currentId = getLastId();
  if (!currentId || !scripts.some((s) => s.id === currentId)) {
    currentId = scripts[0].id;
    setLastId(currentId);
  }
  return { scripts, currentId };
}
