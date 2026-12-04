import { Pressable, StyleSheet, View } from 'react-native';

import type { Source } from '../domain/types';
import type { ThemeTokens } from '../themes';
import { TermButton } from './Button';
import { PixelClock } from './PixelClock';
import { useThemedStyles } from './ThemeContext';

/**
 * Landing actions. Todoist: OPEN · REMOVE · AGAIN. Hive: DONE · REMOVE · AGAIN.
 * With `onFocus`, a square clock button after AGAIN opens the focus timer for the winner.
 */
export function ActionRow({
  source,
  title,
  onOpen,
  onDone,
  onRemove,
  onAgain,
  onFocus,
  height = 56,
  fontSize = 24,
}: {
  source: Source;
  title: string;
  onOpen?: () => void;
  onDone?: () => void;
  onRemove?: () => void;
  onAgain?: () => void;
  onFocus?: () => void;
  height?: number;
  fontSize?: number;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      {source === 'todoist' ? (
        <TermButton
          label="OPEN"
          filled
          onPress={onOpen}
          height={height}
          fontSize={fontSize}
          style={styles.cell}
          accessibilityLabel={`Open ${title} in Todoist`}
        />
      ) : (
        <TermButton
          label="DONE"
          filled
          onPress={onDone}
          height={height}
          fontSize={fontSize}
          style={styles.cell}
          accessibilityLabel={`Mark ${title} done`}
        />
      )}
      <TermButton
        label="REMOVE"
        onPress={onRemove}
        height={height}
        fontSize={fontSize}
        style={styles.cell}
        accessibilityLabel={`Remove ${title} from today's spin`}
      />
      <TermButton
        label="AGAIN"
        onPress={onAgain}
        height={height}
        fontSize={fontSize}
        style={styles.cell}
        accessibilityLabel="Spin again"
      />
      {onFocus ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Focus timer for ${title}`}
          onPress={onFocus}
          style={({ pressed }) => [
            styles.clock,
            { width: Math.round(height * 0.85), height },
            pressed ? styles.pressed : null,
          ]}
        >
          <PixelClock size={Math.round(height * 0.46)} />
        </Pressable>
      ) : null}
    </View>
  );
}

const makeStyles = (t: ThemeTokens) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: 8, alignSelf: 'stretch' },
    // Tight padding so REMOVE still fits beside the clock on a 390px phone
    cell: { flex: 1, minWidth: 0, paddingHorizontal: 2 },
    clock: {
      borderWidth: 2,
      borderColor: t.screen,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    pressed: { opacity: 0.7 },
  });
