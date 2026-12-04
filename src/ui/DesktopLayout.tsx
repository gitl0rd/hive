import { useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { pad2 } from '../domain/labels';
import { ActionRow } from './ActionRow';
import { CoinPanel } from './CoinFlip';
import { CombButton } from './CombButton';
import { TermButton } from './Button';
import { Comb } from './Comb';
import { FlightLog, winnerHeader } from './FlightLog';
import { Footer } from './Footer';
import { Frame } from './Frame';
import { History } from './History';
import { LogWindow } from './LogWindow';
import { FrameTabs } from './Tabs';
import { TodayList } from './TodayList';
import type { ThemeTokens } from '../themes';
import { fonts, layout, sizes } from './theme';
import { useTheme, useThemedStyles } from './ThemeContext';
import type { Chrome } from './MobileLayout';
import type { BoardModel } from './useBoard';
import type { CoinModel } from './useCoin';

type Tab = 'today' | 'history' | 'flip';

/** K desktop (≥ 900px). Below ~1000px the right column wraps under the comb. */
export function DesktopLayout({
  board,
  coin,
  chrome,
}: {
  board: BoardModel;
  coin: CoinModel;
  chrome: Chrome;
}) {
  const t = useTheme();
  const words = t.theme.words;
  const styles = useThemedStyles(makeStyles);
  const [tab, setTab] = useState<Tab>('today');
  const { width, height } = useWindowDimensions();
  const wrapped = width < layout.desktopWrapWidth;
  const size = sizes.desktop;
  const { spin, winner, actions } = board;
  const flying = spin.phase === 'flying';
  const nothingToSpin = board.counts.flowers === 0;
  const spinLabel = flying ? words.spinning : nothingToSpin ? words.nothingToSpin : words.spin;
  const phaseTag = flying ? words.phase.flying : winner ? words.phase.landed : words.phase.ready;
  const tabs = [
    { id: 'today' as const, label: `TODAY · ${pad2(board.counts.flowers)}` },
    { id: 'history' as const, label: 'HISTORY' },
    { id: 'flip' as const, label: 'FLIP' },
  ];

  // Side by side: fill the window exactly (definite height, so lists scroll inside their windows).
  // Wrapped (< 1000px): stack and let the page scroll.
  // The coin needs room to fly, so FLIP shrinks the log.
  const logHeight =
    tab === 'flip' ? 170 : wrapped ? 290 : Math.max(180, Math.min(290, Math.round(height * 0.32)));

  const content = (
    <>
      <View style={styles.header}>
        <Text style={styles.brand}>
          {words.brand} <Text style={{ opacity: 0.55 }}>{'// DAILY SPIN'}</Text>
        </Text>
        {/* Right side of the header is reserved (owner has plans for it). */}
        <View style={styles.headerRight} />
      </View>

      <View style={[styles.main, wrapped ? styles.mainWrapped : null]}>
        <Frame
          title={words.comb}
          right={phaseTag}
          bottomRight={
            board.flowers.length > 0 ? (
              <CombButton
                phase={spin.phase}
                onShuffle={actions.shuffle}
                onReset={actions.reset}
                fontSize={22}
              />
            ) : undefined
          }
          tagSize={22}
          style={[styles.combWin, wrapped ? styles.combWinWrapped : null]}
          accessibilityLabel={words.a11y.comb}
        >
          <View style={styles.combArea}>
            <Comb
              flowers={board.flowers}
              layout={board.layout}
              excluded={board.excluded}
              size={size}
              spin={spin}
              onToggle={actions.toggle}
              emptyMessage={
                board.ready && board.flowers.length === 0 ? words.emptyBoard : undefined
              }
            />
          </View>
          {winner ? (
            <View style={styles.spin}>
              <ActionRow
                source={winner.source}
                title={winner.title}
                onOpen={actions.open}
                onDone={actions.done}
                onRemove={actions.remove}
                onAgain={actions.spin}
                onFocus={chrome.onFocus}
                height={60}
                fontSize={30}
              />
            </View>
          ) : (
            <TermButton
              label={spinLabel}
              glowBox={!flying && !nothingToSpin}
              disabled={flying || nothingToSpin}
              onPress={actions.spin}
              height={60}
              fontSize={30}
              style={styles.spin}
              accessibilityLabel={
                flying
                  ? words.a11y.inFlight
                  : nothingToSpin
                    ? words.a11y.nothingToSpin
                    : words.a11y.spin
              }
            />
          )}
        </Frame>

        <View style={[styles.right, wrapped ? styles.rightWrapped : null]}>
          <Frame
            title={<FrameTabs tabs={tabs} active={tab} onChange={setTab} />}
            style={[styles.listWin, wrapped ? styles.listWinWrapped : null]}
          >
            {tab === 'today' ? (
              <TodayList
                flowers={board.flowers}
                excluded={board.excluded}
                onToggle={actions.toggle}
                onAdd={actions.add}
                onDelete={actions.del}
                onSync={actions.sync}
                fontSize={24}
                highlightId={winner?.id}
                locked={board.locked}
              />
            ) : tab === 'history' ? (
              <History landings={board.history} fontSize={24} onDelete={actions.deleteLanding} />
            ) : (
              <CoinPanel coin={coin} fontSize={22} buttonHeight={52} buttonFontSize={28} compact />
            )}
          </Frame>
          <LogWindow
            collapsed={chrome.logCollapsed}
            onToggle={chrome.onToggleLog}
            lastLine={board.log[board.log.length - 1]}
            tagSize={22}
            lineSize={14}
            style={chrome.logCollapsed ? undefined : { height: logHeight }}
          >
            <FlightLog
              lines={board.log}
              fontSize={14}
              showCursor={!flying}
              header={winner ? winnerHeader(winner, 52, 24) : undefined}
            />
          </LogWindow>
        </View>
      </View>

      <Footer
        label={`${words.brand} v2${chrome.demo ? ' · DEMO' : ''}`}
        onSettings={chrome.onSettings}
        flowers={board.flowers}
        included={board.included}
        done={board.done}
        fontSize={22}
        block={{ w: 10, h: 18, gap: 4, border: 2 }}
      />
    </>
  );

  return wrapped ? (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.root}>
      {content}
    </ScrollView>
  ) : (
    <View style={[styles.scroll, styles.root]}>{content}</View>
  );
}

const makeStyles = (t: ThemeTokens) =>
  StyleSheet.create({
    scroll: { flex: 1 },
    root: { paddingHorizontal: 40, paddingTop: 32, paddingBottom: 28, gap: 26 },
    header: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
      justifyContent: 'space-between',
      alignItems: 'baseline',
      borderBottomWidth: 2,
      borderBottomColor: t.screen,
      paddingBottom: 10,
    },
    brand: {
      fontFamily: fonts.display,
      fontSize: 40,
      letterSpacing: 3,
      color: t.screen,
      ...t.glow,
    },
    headerRight: { flexDirection: 'row', alignItems: 'center', gap: 24 },
    main: { flex: 1, flexDirection: 'row', gap: 28, minHeight: 0 },
    mainWrapped: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', flexDirection: 'column' },
    combWin: {
      flex: 1.6,
      minWidth: 0,
      paddingTop: 36,
      paddingHorizontal: 28,
      paddingBottom: 28,
      gap: 24,
      alignItems: 'center',
    },
    combWinWrapped: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', height: 640 },
    combArea: { flex: 1, alignSelf: 'stretch' },
    spin: { width: '100%', maxWidth: 560 },
    right: { flex: 1, minWidth: 360, gap: 28 },
    rightWrapped: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', minWidth: 0 },
    listWin: { flex: 1, minHeight: 0, paddingTop: 30, paddingHorizontal: 16, paddingBottom: 16 },
    listWinWrapped: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', height: 560 },
  });
