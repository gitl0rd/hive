// Focus timer: a settable countdown for the task the bee landed on. Pure; the UI just ticks it.
//
// The countdown is wall-clock based (an end time, not a counter), so it stays right when a phone
// browser throttles timers in a background tab. Pausing stores the time that was left.

export const FOCUS_MIN_MINUTES = 1;
export const FOCUS_MAX_MINUTES = 180;
export const FOCUS_DEFAULT_MINUTES = 25;
/** Quick picks shown in the setter */
export const FOCUS_PRESETS = [5, 15, 25, 45, 60] as const;

export type FocusSet = { state: 'set'; minutes: number };

export type FocusTimer =
  | FocusSet
  | { state: 'running'; totalMs: number; endsAt: number }
  | { state: 'paused'; totalMs: number; leftMs: number }
  | { state: 'done'; totalMs: number };

/** Whole minutes within 1..180. */
export function clampMinutes(m: number): number {
  if (!Number.isFinite(m)) return FOCUS_DEFAULT_MINUTES;
  return Math.min(FOCUS_MAX_MINUTES, Math.max(FOCUS_MIN_MINUTES, Math.round(m)));
}

/**
 * Step the setter by `dir` (+1 / -1): 1-minute steps up to 5, 5-minute steps above that,
 * snapping to the 5-minute grid (7 → 10 up, 7 → 5 down).
 */
export function stepMinutes(m: number, dir: 1 | -1): number {
  const cur = clampMinutes(m);
  if (dir > 0) return clampMinutes(cur < 5 ? cur + 1 : Math.floor(cur / 5) * 5 + 5);
  return clampMinutes(cur <= 5 ? cur - 1 : Math.ceil(cur / 5) * 5 - 5);
}

export function newFocus(minutes = FOCUS_DEFAULT_MINUTES): FocusSet {
  return { state: 'set', minutes: clampMinutes(minutes) };
}

export function startFocus(t: FocusTimer, now: number): FocusTimer {
  if (t.state === 'set') {
    const totalMs = clampMinutes(t.minutes) * 60_000;
    return { state: 'running', totalMs, endsAt: now + totalMs };
  }
  if (t.state === 'paused') return { state: 'running', totalMs: t.totalMs, endsAt: now + t.leftMs };
  return t;
}

export function pauseFocus(t: FocusTimer, now: number): FocusTimer {
  if (t.state !== 'running') return t;
  const leftMs = t.endsAt - now;
  return leftMs <= 0
    ? { state: 'done', totalMs: t.totalMs }
    : { state: 'paused', totalMs: t.totalMs, leftMs };
}

/** Ms left on the clock (0 when done, the full length while still being set). */
export function focusLeftMs(t: FocusTimer, now: number): number {
  switch (t.state) {
    case 'set':
      return clampMinutes(t.minutes) * 60_000;
    case 'running':
      return Math.max(0, t.endsAt - now);
    case 'paused':
      return t.leftMs;
    case 'done':
      return 0;
  }
}

/** Move a running timer to 'done' once its time is up; anything else is returned unchanged. */
export function tickFocus(t: FocusTimer, now: number): FocusTimer {
  return t.state === 'running' && now >= t.endsAt ? { state: 'done', totalMs: t.totalMs } : t;
}

/** Share of the time used, 0..1. */
export function focusProgress(t: FocusTimer, now: number): number {
  if (t.state === 'set') return 0;
  if (t.state === 'done') return 1;
  return Math.min(1, Math.max(0, 1 - focusLeftMs(t, now) / t.totalMs));
}

/** Countdown text: `MM:SS`, or `H:MM:SS` from an hour up. Rounds up so 0:00 only shows at the end. */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
