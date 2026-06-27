import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import type { Route } from "./+types/home";
import type { Script } from "~/lib/types";
import {
  ensureScripts,
  newScript,
  saveScripts,
  setLastId,
} from "~/lib/storage";

export function meta(_: Route.MetaArgs) {
  return [{ title: "SmPromper · Editor" }];
}

// localStorage lives only on the client, so load there and render a fallback
// during SSR / hydration.
export async function clientLoader() {
  return ensureScripts();
}

export function HydrateFallback() {
  return <div className="boot-screen">Loading SmPromper…</div>;
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const navigate = useNavigate();
  const [scripts, setScripts] = useState<Script[]>(loaderData.scripts);
  const [currentId, setCurrentId] = useState<string>(loaderData.currentId);

  const current = useMemo(
    () => scripts.find((s) => s.id === currentId) ?? null,
    [scripts, currentId]
  );

  // Debounced autosave whenever scripts change.
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveScripts(scripts), 250);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [scripts]);

  function patchCurrent(patch: Partial<Pick<Script, "title" | "body">>) {
    setScripts((prev) =>
      prev.map((s) =>
        s.id === currentId ? { ...s, ...patch, updatedAt: Date.now() } : s
      )
    );
  }

  function selectScript(id: string) {
    setCurrentId(id);
    setLastId(id);
  }

  function handleNew() {
    const s = newScript();
    setScripts((prev) => [s, ...prev]);
    setCurrentId(s.id);
    setLastId(s.id);
  }

  function handleDelete() {
    if (scripts.length > 1 && !confirm("Delete this script? This can't be undone.")) {
      return;
    }
    setScripts((prev) => {
      const next = prev.filter((s) => s.id !== currentId);
      const resolved = next.length ? next : [newScript()];
      const nextId = resolved[0].id;
      setCurrentId(nextId);
      setLastId(nextId);
      saveScripts(resolved);
      return resolved;
    });
  }

  function start() {
    if (!current) return;
    saveScripts(scripts);
    setLastId(current.id);
    navigate(`/prompt/${current.id}`);
  }

  const words = useMemo(() => {
    const t = (current?.body ?? "").trim();
    return t ? t.split(/\s+/).length : 0;
  }, [current?.body]);

  const readTime = useMemo(() => {
    const secs = Math.round((words / 140) * 60); // ~140 wpm read aloud
    const m = Math.floor(secs / 60);
    const ss = String(secs % 60).padStart(2, "0");
    return `~${m}:${ss} read time`;
  }, [words]);

  return (
    <>
      <header className="topbar">
        <div className="brand">
          <span className="logo">🎬</span>
          <h1>SmPromper</h1>
        </div>
        <div className="topbar-actions">
          <button className="btn btn-ghost" onClick={handleNew} title="New script">
            ＋ New
          </button>
          <select
            className="select"
            value={currentId}
            onChange={(e) => selectScript(e.target.value)}
            aria-label="Saved scripts"
          >
            {scripts.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title.trim() || "Untitled script"}
              </option>
            ))}
          </select>
          <button
            className="btn btn-ghost"
            onClick={handleDelete}
            title="Delete current script"
          >
            🗑
          </button>
          <button className="btn btn-primary" onClick={start}>
            ▶ Start Prompter
          </button>
        </div>
      </header>

      <main className="editor">
        <div className="editor-inner">
          <input
            className="title-input"
            type="text"
            placeholder="Untitled script"
            maxLength={120}
            value={current?.title ?? ""}
            onChange={(e) => patchCurrent({ title: e.target.value })}
          />
          <textarea
            className="script-input"
            placeholder="Paste or type your script here…&#10;&#10;Press “Start Prompter” when you're ready."
            spellCheck
            value={current?.body ?? ""}
            onChange={(e) => patchCurrent({ body: e.target.value })}
          />
          <div className="editor-meta">
            <span>{words === 1 ? "1 word" : `${words} words`}</span>
            <span>{readTime}</span>
            <span className="autosave">Autosaved locally</span>
          </div>
        </div>
      </main>
    </>
  );
}
