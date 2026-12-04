import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  FOCUS_PRESETS,
  focusLeftMs,
  focusProgress,
  formatClock,
  newFocus,
  pauseFocus,
  startFocus,
  stepMinutes,
  tickFocus,
  type FocusTimer,
} from '../domain/focusTimer';
import type { ThemeTokens } from '../themes';
import { TermButton } from './Button';
import { winnerHeader } from './FlightLog';
import { Frame } from './Frame';
import { haptic } from './haptics';
import { fonts } from './theme';
import { useTheme, useThemedStyles } from './ThemeContext';

const METER_BLOCKS = 20;

export interface FocusTask {
  title: string;
  projectName: string;
  daysLate?: number;
}

/**
 * Focus mode (clock button next to AGAIN): the landed task and a settable countdown.
 * Set the minutes, START, then PAUSE / RESUME or EXIT EARLY. Runs on the wall clock
 * (src/domain/focusTimer.ts) so a throttled background tab still ends on time.
 */
export function FocusPanel({
  task,
  minutes,
  onMinutes,
  haptics = true,
  onStart,
  onEnd,
  onClose,
  now: nowFn = Date.now,
}: {
  task: FocusTask;
  /** Last length used (remembered in settings) */
  minutes: number;
  onMinutes: (m: number) => void;
  haptics?: boolean;
  /** Timer started (for the flight log) */
  onStart?: (minutes: number) => void;
  /** Timer ended: ran out (`finished`) or exited early after `minutesIn` minutes */
  onEnd?: (finished: boolean, minutesIn: number) => void;
  onClose: () => void;
  /** Clock source (tests) */
  now?: () => number;
}) {
  const t = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [timer, setTimer] = useState<FocusTimer>(() => newFocus(minutes));
  const [now, setNow] = useState(nowFn);
  const ended = useRef(false);

  // Tick while running; when time's up, flip to done once, bump, log.
  useEffect(() => {
    if (timer.state !== 'running') return;
    const id = setInterval(() => {
      const at = nowFn();
      setNow(at);
      const next = tickFocus(timer, at);
      if (next.state !== 'done') return;
      setTimer(next);
      if (!ended.current) {
        ended.current = true;
        if (haptics) haptic('heavy');
        onEnd?.(true, Math.round(next.totalMs / 60_000));
      }
    }, 250);
    return () => clearInterval(id);
  }, [timer, nowFn, haptics, onEnd]);

  const left = focusLeftMs(timer, now);
  const clock = formatClock(left);

  // Web: countdown in the tab title while it runs.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const before = document.title;
    return () => {
      document.title = before;
    };
  }, []);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    if (timer.state === 'running' || timer.state === 'paused') {
      document.title = `${timer.state === 'paused' ? '‖ ' : ''}${clock} · ${task.title}`;
    }
  }, [clock, timer.state, task.title]);

  const setMinutes = (m: number) => {
    const next = newFocus(m);
    setTimer(next);
    onMinutes(next.minutes);
  };
  const setMins = timer.state === 'set' ? timer.minutes : 0;

  const start = () => {
    const at = nowFn();
    setNow(at);
    if (timer.state === 'set') onStart?.(timer.minutes);
    if (haptics) haptic('tap');
    setTimer(startFocus(timer, at));
  };
  const pause = () => {
    const at = nowFn();
    setNow(at);
    setTimer(pauseFocus(timer, at));
  };
  const exit = () => {
    if ((timer.state === 'running' || timer.state === 'paused') && !ended.current) {
      ended.current = true;
      const usedMs = timer.totalMs - focusLeftMs(timer, nowFn());
      onEnd?.(false, Math.floor(usedMs / 60_000));
    }
    onClose();
  };

  const header = winnerHeader(task, 34, 18);
  const progress = focusProgress(timer, now);
  const filled = Math.round(progress * METER_BLOCKS);
  const status =
    timer.state === 'set'
      ? '● SET'
      : timer.state === 'running'
        ? '◌ FOCUS'
        : timer.state === 'paused'
          ? '‖ PAUSED'
          : '■ DONE';

  return (
    <View style={styles.backdrop} accessibilityViewIsModal>
      <Frame title="FOCUS.SYS" right={status} style={styles.win} tagSize={22}>
        <View style={styles.head}>
          <Text style={[styles.big, { fontSize: header.titleSize }]} numberOfLines={3}>
            {header.title}
          </Text>
          <Text style={[styles.sub, { fontSize: header.subSize }]} numberOfLines={1}>
            {header.sub}
          </Text>
        </View>

        <Text
          style={[styles.clock, timer.state === 'paused' ? styles.dim : null]}
          accessibilityRole="timer"
          accessibilityLabel={`${clock} left`}
          accessibilityLiveRegion={timer.state === 'done' ? 'polite' : 'none'}
        >
          {clock}
        </Text>

        {timer.state === 'set' ? (
          <>
            <View style={styles.row}>
              <TermButton
                label="-"
                onPress={() => setMinutes(stepMinutes(setMins, -1))}
                height={48}
                fontSize={28}
                style={styles.step}
                accessibilityLabel="Less time"
              />
              <Text style={[styles.line, styles.mins]}>{setMins} MIN</Text>
              <TermButton
                label="+"
                onPress={() => setMinutes(stepMinutes(setMins, 1))}
                height={48}
                fontSize={28}
                style={styles.step}
                accessibilityLabel="More time"
              />
            </View>
            <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Quick pick">
              {FOCUS_PRESETS.map((m) => (
                <Pressable
                  key={m}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: m === setMins }}
                  accessibilityLabel={`${m} minutes`}
                  onPress={() => setMinutes(m)}
                  style={[styles.preset, m === setMins ? styles.presetOn : null]}
                >
                  <Text
                    style={[styles.presetText, m === setMins ? { color: t.bg, ...t.noGlow } : null]}
                  >
                    {m}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TermButton
              label="▶ START"
              glowBox
              onPress={start}
              height={56}
              fontSize={28}
              accessibilityLabel={`Start ${setMins} minute focus timer`}
            />
            <TermButton
              label="[ CLOSE ]"
              onPress={onClose}
              height={44}
              fontSize={20}
              accessibilityLabel="Close focus timer"
            />
          </>
        ) : (
          <>
            <View
              style={styles.meter}
              accessible
              accessibilityLabel={`${Math.round(progress * 100)} percent of the time used`}
            >
              {Array.from({ length: METER_BLOCKS }, (_, i) => (
                <View key={i} style={[styles.block, i < filled ? styles.blockOn : null]} />
              ))}
            </View>
            {timer.state === 'done' ? (
              <>
                <Text style={styles.inverse}> TIME&apos;S UP </Text>
                <TermButton
                  label="[ CLOSE ]"
                  filled
                  onPress={onClose}
                  height={52}
                  fontSize={24}
                  accessibilityLabel="Close focus timer"
                />
              </>
            ) : (
              <View style={styles.row}>
                <TermButton
                  label={timer.state === 'running' ? 'PAUSE' : 'RESUME'}
                  filled={timer.state === 'paused'}
                  onPress={timer.state === 'running' ? pause : start}
                  height={52}
                  fontSize={24}
                  style={styles.half}
                />
                <TermButton
                  label="EXIT EARLY"
                  onPress={exit}
                  height={52}
                  fontSize={24}
                  style={styles.half}
                  accessibilityLabel="Exit focus early"
                />
              </View>
            )}
          </>
        )}
      </Frame>
    </View>
  );
}

const makeStyles = (t: ThemeTokens) =>
  StyleSheet.create({
    backdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor: t.bgA(0.94),
      alignItems: 'center',
      justifyContent: 'center',
      padding: 22,
    },
    win: {
      width: '100%',
      maxWidth: 520,
      paddingTop: 30,
      paddingHorizontal: 16,
      paddingBottom: 16,
      gap: 14,
      backgroundColor: t.bg,
    },
    head: { gap: 2 },
    big: { fontFamily: fonts.display, color: t.screen, lineHeight: undefined, ...t.glow },
    sub: {
      fontFamily: fonts.display,
      color: t.screen,
      opacity: 0.7,
      letterSpacing: 1.5,
      ...t.glow,
    },
    clock: {
      fontFamily: fonts.display,
      fontSize: 104,
      lineHeight: 108,
      color: t.screen,
      textAlign: 'center',
      letterSpacing: 4,
      textShadowColor: t.a(0.6),
      textShadowOffset: { width: 0, height: 0 },
      textShadowRadius: 14,
    },
    dim: { opacity: 0.55 },
    row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
    line: {
      fontFamily: fonts.display,
      fontSize: 26,
      color: t.screen,
      letterSpacing: 2,
      ...t.glow,
    },
    mins: { flex: 1, textAlign: 'center' },
    step: { width: 64 },
    preset: {
      flex: 1,
      minHeight: 40,
      borderWidth: 1.5,
      borderColor: t.a(0.6),
      alignItems: 'center',
      justifyContent: 'center',
    },
    presetOn: { backgroundColor: t.screen, borderColor: t.screen },
    presetText: { fontFamily: fonts.display, fontSize: 22, color: t.screen, ...t.glow },
    meter: { flexDirection: 'row', gap: 3, justifyContent: 'center' },
    block: { flex: 1, maxWidth: 16, height: 14, borderWidth: 1.5, borderColor: t.screen },
    blockOn: { backgroundColor: t.screen },
    half: { flex: 1 },
    inverse: {
      alignSelf: 'center',
      fontFamily: fonts.display,
      fontSize: 30,
      letterSpacing: 3,
      backgroundColor: t.screen,
      color: t.bg,
    },
  });
