import { useCallback, useEffect, useReducer, useState } from 'react';
import { AppState, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ITextCatalog } from '../../application/ports';
import type { FriendSummaryDTO } from '../../application/dtos';
import type { OnlineBoard, OnlineMove } from '../../application/dtos/online/match';
import type { IOnlineMatchController } from '../../application/ports/online/match';
import { HexStackBoardSvg, SORT_BOARD_HEX_SIZE, SORT_BOARD_VIEW_SIZE } from '../game/HexStackBoardSvg';
import { SortStackTray } from '../game/SortStackTray';
import { useHexDragAndDrop } from '../game/useHexDragAndDrop';
import type { Theme } from '../theme';
import { AppButton } from '../ui';

interface Props {
  readonly create: () => IOnlineMatchController;
  readonly friends: readonly FriendSummaryDTO[];
  readonly locale: string;
  readonly textCatalog: ITextCatalog;
  readonly theme: Theme;
  readonly isDark: boolean;
}

function timer(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
}

export function OnlineSortPanel(props: Props) {
  const [controller, setController] = useState<IOnlineMatchController>();
  const { create, locale, theme, isDark } = props;
  const t = (key: string) => props.textCatalog.resolve(key, locale);
  const close = () => {
    controller?.close();
    setController(undefined);
  };
  return (
    <>
      <AppButton theme={theme} isDark={isDark} onPress={() => setController(create())}
        label={t('online.title')} />
      {controller && (
        <Modal visible animationType="slide" onRequestClose={close}>
          <MatchRoom {...props} controller={controller} close={close} />
        </Modal>
      )}
    </>
  );
}

function MatchRoom({ controller, close, friends, theme, isDark, locale, textCatalog }:
  Props & { controller: IOnlineMatchController; close: () => void }) {
  const [, redraw] = useReducer(n => n + 1, 0);
  const [selected, select] = useState<string>();
  const [confirm, setConfirm] = useState(false);
  const run = useCallback((action: Promise<void>) => {
    redraw();
    void action.then(redraw);
  }, []);

  useEffect(() => {
    const refresh = () => run(controller.refresh());
    refresh();
    const poll = setInterval(refresh, 2000);
    const tick = setInterval(redraw, 500);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => {
      subscription.remove();
      clearInterval(poll);
      clearInterval(tick);
      controller.close();
    };
  }, [controller, run]);

  const view = controller.view();
  const level = selected ?? view.levels[0]?.id;
  const t = (key: string) => textCatalog.resolve(key, locale);
  const controls = { theme, isDark };
  const ink = { color: theme.textPrimary };
  return (
    <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={styles.container}
      contentInsetAdjustmentBehavior="automatic">
      <View style={styles.row}>
        <Text style={[styles.heading, ink]}>Hexa Sort · 3 min</Text>
        <AppButton {...controls} variant="ghost" size="s" label={t('online.close')} onPress={close} />
      </View>
      {view.problem && <Text accessibilityRole="alert" style={{ color: theme.danger }}>{t('online.' + view.problem)}</Text>}
      {!view.matchId && !view.problem && (
        <>
          {view.matches.map(match => (
            <AppButton {...controls} key={match.id} variant="secondary" disabled={view.busy}
              label={[(match.invitation ? t('online.invite') : t('online.open')),
                match.order, match.id.slice(0, 6)].join(' · ')}
              onPress={() => run(controller.open(match.id))} />
          ))}
          {view.lastId && !view.matches.some(m => m.id === view.lastId) && (
            <AppButton {...controls} variant="outline" label={t('online.last')}
              onPress={() => run(controller.open(view.lastId!))} />
          )}
          <Text style={ink}>{t('online.board')}</Text>
          <View style={styles.choices}>
            {view.levels.map(item => (
              <AppButton {...controls} key={item.id} variant={level === item.id ? 'primary' : 'outline'}
                size="s" label={String(item.order)} onPress={() => select(item.id)} />
            ))}
          </View>
          {friends.length === 0 && <Text style={ink}>{t('online.friends')}</Text>}
          {friends.filter(f => f.status === 'accepted').map(friend => (
            <AppButton {...controls} key={friend.friendshipId} disabled={!level || view.busy}
              label={textCatalog.resolve({ key: 'online.challenge', parameters: { name: friend.username } }, locale)}
              onPress={() => level && run(controller.invite(friend.friendshipId, level))} />
          ))}
        </>
      )}
      {view.matchId && (
        <>
          <View style={[styles.row, styles.scores, { backgroundColor: theme.surface }]}>
            <Text style={ink}>{t('online.you')} · {view.score}</Text>
            <Text style={[styles.heading, ink]}>{view.result ? t('online.' + view.result) : timer(view.seconds ?? 0)}</Text>
            <Text style={ink}>{t('online.opponent')} · {view.opponentScore}</Text>
          </View>
          {view.waiting && (view.ready
            ? <Text style={ink}>{t('online.waiting')}</Text>
            : <AppButton {...controls} disabled={view.busy} label={t('online.ready')}
                onPress={() => run(controller.ready())} />)}
          {view.countingDown && <Text style={ink}>{t('online.countdown')}</Text>}
          {!view.result && (
            <>
              {view.finished && <Text style={ink}>{t('online.finished')}</Text>}
              {view.opponentFinished && <Text style={ink}>{t('online.rivalFinished')}</Text>}
              {view.board && !view.waiting && !view.finished && (
                <PlayingBoard {...controls} t={t} board={view.board} enabled={view.canPlay}
                  play={move => run(controller.play(move))} />
              )}
              <Text style={{ color: theme.textSecondary }}>
                {t('online.warning')}
              </Text>
              <AppButton {...controls} variant="dangerOutline" disabled={view.busy}
                label={confirm ? t('online.confirm') : t('online.abandon')}
                onPress={() => confirm ? run(controller.abandon()) : setConfirm(true)} />
              {confirm && <AppButton {...controls} label={t('online.cancel')} onPress={() => setConfirm(false)} />}
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}

const layout = {
  viewWidth: SORT_BOARD_VIEW_SIZE, viewHeight: SORT_BOARD_VIEW_SIZE, hexSize: SORT_BOARD_HEX_SIZE,
  offsetX: SORT_BOARD_VIEW_SIZE / 2, offsetY: SORT_BOARD_VIEW_SIZE / 2 + 16, edgeMarginPx: 24,
};

function PlayingBoard({ board, enabled, play, t, theme, isDark }: {
  board: OnlineBoard; enabled: boolean; play: (move: OnlineMove) => void;
  t: (key: string) => string; theme: Theme; isDark: boolean;
}) {
  const {
    setBoardNode, measureBoard, previewController, startDrag, moveDrag, endDrag, clearPreview,
  } = useHexDragAndDrop<null>({
    layout, getPieceCells: () => [{ q: 0, r: 0 }], showOverhang: false,
    isCellOnBoard: (q, r) => board.cells.some(cell => cell.q === q && cell.r === r),
    isCellAvailable: (q, r) => board.cells.some(cell => cell.q === q && cell.r === r && !cell.tiles.length),
  });
  return (
    <>
      <View ref={setBoardNode} onLayout={measureBoard} collapsable={false} style={styles.board}>
        <HexStackBoardSvg cells={board.cells} isDark={isDark} theme={theme} moveCount={board.moveCount}
          previewController={previewController} onCellPress={(q, r) => enabled && play({ q, r })} />
      </View>
      <SortStackTray nextStack={board.nextStack} isDark={isDark} theme={theme} accentColor={theme.primary}
        nextStackLabel={t('sort.next_stack')} undoLabel={t('sort.undo')}
        subtitleHint={t('online.tap')}
        canUndo={enabled && board.canUndo} isAnimating={!enabled} onUndo={() => play('undo')}
        onDragStart={(x, y) => startDrag(null, x, y, { previewImmediately: true })}
        onDragMove={(x, y) => moveDrag(null, x, y)}
        onDragEnd={(x, y) => {
          const coord = endDrag(null, x, y);
          if (enabled && coord) play({ q: coord.q, r: coord.r });
        }}
        onDragCancel={clearPreview} />
    </>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 48, paddingBottom: 48, gap: 16 },
  heading: { fontWeight: '700', fontSize: 22, fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scores: { padding: 14, borderRadius: 16 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  board: { width: '100%', maxWidth: 400, alignSelf: 'center' },
});
