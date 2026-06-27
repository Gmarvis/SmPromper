import { useCallback, useEffect, useRef, useState } from "react";

/**
 * The scroll engine. Owns the scroll + text element refs and a
 * requestAnimationFrame loop that is time-based (uses delta-time), so the
 * scroll pace is identical regardless of frame rate or device.
 */
export function useTeleprompter(speed: number) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  const offset = useRef(0); // px scrolled up
  const maxOffset = useRef(0);
  const raf = useRef<number | null>(null);
  const lastTs = useRef(0);
  const speedRef = useRef(speed);

  const [playing, setPlaying] = useState(false);

  // keep latest speed available to the rAF loop without restarting it
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  const apply = useCallback(() => {
    if (textRef.current) {
      textRef.current.style.transform = `translateY(${-offset.current}px)`;
    }
  }, []);

  const measure = useCallback(() => {
    const t = textRef.current;
    const s = scrollRef.current;
    if (!t || !s) return;
    // distance until the last line passes the reading guide (~middle)
    maxOffset.current = Math.max(0, t.scrollHeight - s.clientHeight * 0.5);
  }, []);

  const stop = useCallback(() => {
    setPlaying(false);
    if (raf.current != null) cancelAnimationFrame(raf.current);
    raf.current = null;
  }, []);

  const tick = useCallback(
    (ts: number) => {
      if (!lastTs.current) lastTs.current = ts;
      const dt = (ts - lastTs.current) / 1000;
      lastTs.current = ts;
      offset.current += speedRef.current * dt;
      if (offset.current >= maxOffset.current) {
        offset.current = maxOffset.current;
        apply();
        stop();
        return;
      }
      apply();
      raf.current = requestAnimationFrame(tick);
    },
    [apply, stop]
  );

  const play = useCallback(() => {
    if (raf.current != null) return;
    measure();
    setPlaying(true);
    lastTs.current = 0;
    raf.current = requestAnimationFrame(tick);
  }, [measure, tick]);

  const toggle = useCallback(() => {
    if (raf.current != null) stop();
    else play();
  }, [play, stop]);

  const restart = useCallback(() => {
    offset.current = 0;
    apply();
    if (raf.current == null) play();
  }, [apply, play]);

  const nudge = useCallback(
    (px: number) => {
      const cap = maxOffset.current || Number.POSITIVE_INFINITY;
      offset.current = Math.max(0, Math.min(cap, offset.current + px));
      apply();
    },
    [apply]
  );

  // cleanup on unmount
  useEffect(() => () => stop(), [stop]);

  return {
    scrollRef,
    textRef,
    playing,
    play,
    pause: stop,
    toggle,
    restart,
    nudge,
    measure,
  };
}
