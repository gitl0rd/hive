import {
  clampMinutes,
  focusLeftMs,
  focusProgress,
  formatClock,
  newFocus,
  pauseFocus,
  startFocus,
  stepMinutes,
  tickFocus,
} from '../focusTimer';

describe('focusTimer', () => {
  it('clamps minutes to 1..180, whole numbers', () => {
    expect(clampMinutes(0)).toBe(1);
    expect(clampMinutes(999)).toBe(180);
    expect(clampMinutes(12.6)).toBe(13);
    expect(clampMinutes(NaN)).toBe(25);
  });

  it('steps by 1 up to 5 minutes, then by 5 on the grid', () => {
    expect(stepMinutes(1, -1)).toBe(1);
    expect(stepMinutes(1, 1)).toBe(2);
    expect(stepMinutes(4, 1)).toBe(5);
    expect(stepMinutes(5, 1)).toBe(10);
    expect(stepMinutes(5, -1)).toBe(4);
    expect(stepMinutes(10, -1)).toBe(5);
    expect(stepMinutes(7, 1)).toBe(10);
    expect(stepMinutes(7, -1)).toBe(5);
    expect(stepMinutes(180, 1)).toBe(180);
  });

  it('runs on the wall clock and finishes', () => {
    let t = startFocus(newFocus(10), 1_000);
    expect(t.state).toBe('running');
    expect(focusLeftMs(t, 1_000)).toBe(600_000);
    expect(focusLeftMs(t, 301_000)).toBe(300_000);
    expect(focusProgress(t, 301_000)).toBeCloseTo(0.5);
    expect(tickFocus(t, 600_999).state).toBe('running');
    t = tickFocus(t, 601_000);
    expect(t.state).toBe('done');
    expect(focusLeftMs(t, 700_000)).toBe(0);
    expect(focusProgress(t, 700_000)).toBe(1);
  });

  it('pause keeps the time left; resume picks it up', () => {
    let t = startFocus(newFocus(5), 0);
    t = pauseFocus(t, 60_000);
    expect(t).toEqual({ state: 'paused', totalMs: 300_000, leftMs: 240_000 });
    expect(focusLeftMs(t, 10_000_000)).toBe(240_000);
    t = startFocus(t, 1_000_000);
    expect(focusLeftMs(t, 1_000_000)).toBe(240_000);
    expect(pauseFocus(startFocus(newFocus(1), 0), 60_000).state).toBe('done');
  });

  it('formats MM:SS, H:MM:SS from an hour, rounding up', () => {
    expect(formatClock(25 * 60_000)).toBe('25:00');
    expect(formatClock(59_001)).toBe('01:00');
    expect(formatClock(1)).toBe('00:01');
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(-5)).toBe('00:00');
    expect(formatClock(90 * 60_000)).toBe('1:30:00');
  });
});
