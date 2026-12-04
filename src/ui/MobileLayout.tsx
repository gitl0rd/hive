import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ActionRow } from './ActionRow';
import { CoinPanel } from './CoinFlip';
import { CombButton } from './CombButton';
import { TermButton } from './Button';
import { Comb } from './Comb';
import { FlightLog, winnerHeader } from './FlightLog';
import { Footer } from './Footer';
import { History } from './History';
import { LogWindow } from './LogWindow';
import { BracketTabs } from './Tabs';
import { TodayList } from './TodayList';
import { sizes } from './theme';
import { useTheme } from './ThemeContext';
import type { BoardModel } from './useBoard';
import type { CoinModel } from './useCoin';

/** App-level bits the layouts show: Demo marker, settings cog. */
export interface Chrome {
  demo: boolean;
  onSettings: () => void;
  /** Flight log folded to its title bar (persisted in settings) */
  logCollapsed: boolean;
  onToggleLog: () => void;
  /** Clock button on the landing row: open the focus timer for the winner */
  onFocus?: () => void;
}

type Tab = 'spin' | 'today' | 'log' | 'flip';

/** K wrist unit + flight log (390×844 reference). */
export function MobileLayout({
  board,
  coin,
  chrome,
}: {
  board: BoardModel;
  coin: CoinModel;
  chrome: Chrome;
}) {
  const words = useTheme().theme.words;
  const tabs = [
    { id: 'spin' as const, label: words.spinTab },
    { id: 'today' as const, label: 'TODAY' },
    { id: 'log' as const, label: 'LOG' },
    { id: 'flip' as const, label: 'FLIP' },
  ];
  const [tab, setTab] = useState<Tab>('spin');
  const size = sizes.mobile;
  const { spin, winner, actions } = board;
  const flying = spin.phase === 'flying';
  const nothingToSpin = board.counts.flowers === 0;
  const spinLabel = flying ? words.spinning : nothingToSpin ? words.nothingToSpin : words.spin;

  return (
    <View style={styles.root}>
      <BracketTabs tabs={tabs} active={tab} onChange={setTab} />

      {tab === 'spin' ? (
        <>
          {/* Reserved row under the tabs (owner has plans for it); keeps the comb from shifting. */}
          <View style={styles.stats} />
          <View style={styles.comb}>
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
            {board.flowers.length > 0 ? (
              <View style={styles.cornerBtn}>
                <CombButton
                  phase={spin.phase}
                  onShuffle={actions.shuffle}
                  onReset={actions.reset}
                />
              </View>
            ) : null}
          </View>
          <LogWindow
            collapsed={chrome.logCollapsed}
            onToggle={chrome.onToggleLog}
            lastLine={board.log[board.log.length - 1]}
            style={chrome.logCollapsed ? styles.logCollapsed : styles.log}
          >
            <FlightLog
              lines={board.log}
              showCursor={!flying}
              header={winner ? winnerHeader(winner, 40, 20) : undefined}
            />
          </LogWindow>
          {winner ? (
            <View style={styles.actions}>
              <ActionRow
                source={winner.source}
                title={winner.title}
                onOpen={actions.open}
                onDone={actions.done}
                onRemove={actions.remove}
                onAgain={actions.spin}
                onFocus={chrome.onFocus}
              />
            </View>
          ) : (
            <TermButton
              label={spinLabel}
              glowBox={!flying && !nothingToSpin}
              disabled={flying || nothingToSpin}
              onPress={actions.spin}
              height={58}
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
        </>
      ) : tab === 'today' ? (
        <View style={styles.panel}>
          <TodayList
            flowers={board.flowers}
            excluded={board.excluded}
            onToggle={actions.toggle}
            onAdd={actions.add}
            onDelete={actions.del}
            onSync={actions.sync}
            highlightId={winner?.id}
            locked={board.locked}
          />
        </View>
      ) : tab === 'flip' ? (
        <View style={styles.panel}>
          <CoinPanel coin={coin} />
        </View>
      ) : (
        <View style={styles.panel}>
          <History landings={board.history} onDelete={actions.deleteLanding} />
        </View>
      )}

      <Footer
        label={chrome.demo ? `${words.brand} DEMO` : words.brand}
        flowers={board.flowers}
        included={board.included}
        done={board.done}
        onSettings={chrome.onSettings}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 22, paddingTop: 26, paddingBottom: 26, gap: 10 },
  stats: { height: 22, marginTop: 2 },
  comb: { flex: 1, minHeight: 200 },
  cornerBtn: { position: 'absolute', right: 0, bottom: 0 },
  log: { height: 206, marginTop: 8 },
  logCollapsed: { marginTop: 8 },
  spin: { marginHorizontal: 18, marginTop: 14, marginBottom: 6 },
  actions: { marginTop: 14, marginBottom: 8 },
  panel: { flex: 1, paddingTop: 10, minHeight: 0 },
});
