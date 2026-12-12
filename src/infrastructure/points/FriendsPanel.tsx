import { OnlineSortPanel } from '../online/OnlineSortPanel';
import type { IOnlineMatchController } from '../../application/ports/online/match';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type {
  FriendActionResult,
  FriendSummaryDTO,
  FriendsOverviewDTO,
} from '../../application/dtos';
import type { ITextCatalog, SupportedLocale } from '../../application/ports';
import {
  BORDER_WIDTH,
  LETTER_SPACING,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  type Theme,
} from '../theme';
import { AppButton, Skeleton, UserAvatar } from '../ui';

interface FriendsPanelProps {
  readonly createOnline?: () => IOnlineMatchController;
  readonly isAuthenticated: boolean;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly textCatalog: ITextCatalog;
  readonly locale: SupportedLocale;
  readonly onListFriends: () => Promise<FriendActionResult<FriendsOverviewDTO>>;
  readonly onSendInvitation: (
    username: string,
  ) => Promise<FriendActionResult<FriendSummaryDTO>>;
  readonly onAcceptInvitation: (
    friendshipId: string,
  ) => Promise<FriendActionResult<void>>;
  readonly onDeclineInvitation: (
    friendshipId: string,
  ) => Promise<FriendActionResult<void>>;
  readonly onRemoveFriend: (
    friendshipId: string,
  ) => Promise<FriendActionResult<void>>;
  readonly onPendingCountChange?: (count: number) => void;
  readonly onOpenAuth: () => void;
}

const EMPTY_OVERVIEW: FriendsOverviewDTO = {
  friends: [],
  incomingRequests: [],
  outgoingRequests: [],
};

export function FriendsPanel({
  createOnline,
  isAuthenticated,
  theme,
  isDark,
  textCatalog,
  locale,
  onListFriends,
  onSendInvitation,
  onAcceptInvitation,
  onDeclineInvitation,
  onRemoveFriend,
  onPendingCountChange,
  onOpenAuth,
}: FriendsPanelProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [overview, setOverview] = useState<FriendsOverviewDTO>(EMPTY_OVERVIEW);
  const [usernameInput, setUsernameInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    readonly tone: 'success' | 'error';
    readonly text: string;
  } | null>(null);

  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      setOverview(EMPTY_OVERVIEW);
      onPendingCountChange?.(0);
      return;
    }
    setIsLoading(true);
    const result = await onListFriends();
    if (result.ok) {
      setOverview(result.data);
      onPendingCountChange?.(result.data.incomingRequests.length);
    }
    setIsLoading(false);
  }, [isAuthenticated, onListFriends, onPendingCountChange]);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }
    let cancelled = false;
    void onListFriends().then((result) => {
      if (!cancelled && result.ok) {
        setOverview(result.data);
        onPendingCountChange?.(result.data.incomingRequests.length);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, onListFriends, onPendingCountChange]);

  const handleInvite = async () => {
    setFeedback(null);
    setIsSubmitting(true);
    const result = await onSendInvitation(usernameInput);
    setIsSubmitting(false);
    if (result.ok) {
      setUsernameInput('');
      setFeedback({
        tone: 'success',
        text:
          locale === 'es'
            ? `Invitación enviada a ${result.data.username}.`
            : `Invitation sent to ${result.data.username}.`,
      });
      await refresh();
      return;
    }
    setFeedback({ tone: 'error', text: result.message });
  };

  const handleAction = async (action: () => Promise<FriendActionResult<void>>) => {
    setFeedback(null);
    const result = await action();
    if (!result.ok) {
      setFeedback({ tone: 'error', text: result.message });
      return;
    }
    await refresh();
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.card} testID="friends-guest-card">
        <Text style={styles.cardTitle}>
          {locale === 'es' ? 'Tus amigos' : 'Your Friends'}
        </Text>
        <Text style={styles.mutedBody}>
          {locale === 'es'
            ? 'Inicia sesión para invitar amigos y competir en el leaderboard.'
            : 'Sign in to invite friends and compete on the leaderboard.'}
        </Text>
        <AppButton
          label={textCatalog.resolve('common.sign_in', locale)}
          variant="primary"
          size="m"
          theme={theme}
          isDark={isDark}
          onPress={onOpenAuth}
        />
      </View>
    );
  }

  return (
    <View style={styles.container} testID="friends-panel">
      {createOnline && (
        <OnlineSortPanel textCatalog={textCatalog} create={createOnline} friends={overview.friends} theme={theme}
          isDark={isDark} locale={locale} />
      )}
      <View style={styles.card}>
        <Text style={styles.sectionOverline}>
          {locale === 'es' ? 'AGREGAR AMIGO' : 'ADD FRIEND'}
        </Text>
        <TextInput
          testID="friends-invite-input"
          value={usernameInput}
          onChangeText={setUsernameInput}
          placeholder={
            locale === 'es' ? 'Usuario de tu amigo' : "Friend's username"
          }
          placeholderTextColor={theme.textSecondary}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
        />
        {feedback ? (
          <Text
            testID="friends-feedback-banner"
            style={[
              styles.feedbackText,
              {
                color:
                  feedback.tone === 'success' ? theme.success : theme.danger,
              },
            ]}
          >
            {feedback.text}
          </Text>
        ) : null}
        <AppButton
          testID="friends-invite-submit"
          label={
            isSubmitting
              ? locale === 'es'
                ? 'Enviando...'
                : 'Sending...'
              : locale === 'es'
                ? 'Enviar invitación'
                : 'Send invitation'
          }
          variant="primary"
          size="m"
          disabled={isSubmitting || usernameInput.trim().length === 0}
          theme={theme}
          isDark={isDark}
          onPress={() => void handleInvite()}
        />
      </View>

      {isLoading ? (
        <View testID="friends-loading-skeleton" style={styles.card}>
          <Skeleton width={112} height={10} radius={RADIUS.sm} theme={theme} isDark={isDark} />
          {(['52%', '64%', '44%'] as const).map((nameWidth, idx) => (
            <View key={idx} style={styles.personRow}>
              <Skeleton width={34} height={34} radius={RADIUS.full} theme={theme} isDark={isDark} />
              <View style={styles.skeletonNameWrap}>
                <Skeleton width={nameWidth} height={14} radius={RADIUS.sm} theme={theme} isDark={isDark} />
              </View>
              <Skeleton width={68} height={28} radius={RADIUS.full} theme={theme} isDark={isDark} />
            </View>
          ))}
        </View>
      ) : null}

      {overview.incomingRequests.length > 0 ? (
        <View style={styles.card}>
          <Text style={styles.sectionOverline}>
            {locale === 'es'
              ? `SOLICITUDES RECIBIDAS (${overview.incomingRequests.length})`
              : `INCOMING REQUESTS (${overview.incomingRequests.length})`}
          </Text>
          {overview.incomingRequests.map((req) => (
            <View key={req.friendshipId} style={styles.personRow}>
              <UserAvatar
                displayName={req.username}
                isAuthenticated
                size={34}
                theme={theme}
                isDark={isDark}
              />
              <Text style={styles.personName} numberOfLines={1}>
                {req.username}
              </Text>
              <View style={styles.rowActions}>
                <AppButton
                  label={locale === 'es' ? 'Aceptar' : 'Accept'}
                  variant="primary"
                  size="s"
                  theme={theme}
                  isDark={isDark}
                  onPress={() =>
                    void handleAction(() =>
                      onAcceptInvitation(req.friendshipId),
                    )
                  }
                />
                <AppButton
                  label={locale === 'es' ? 'Rechazar' : 'Decline'}
                  variant="outline"
                  size="s"
                  theme={theme}
                  isDark={isDark}
                  onPress={() =>
                    void handleAction(() =>
                      onDeclineInvitation(req.friendshipId),
                    )
                  }
                />
              </View>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.sectionOverline}>
          {locale === 'es'
            ? `TUS AMIGOS (${overview.friends.length})`
            : `YOUR FRIENDS (${overview.friends.length})`}
        </Text>
        {overview.friends.length === 0 ? (
          <Text style={styles.mutedBody}>
            {locale === 'es'
              ? 'Todavía no tienes amigos agregados. Envía una invitación con su usuario arriba.'
              : 'You have no friends yet. Send an invitation by username above.'}
          </Text>
        ) : (
          overview.friends.map((friend) => (
            <View key={friend.friendshipId} style={styles.personRow}>
              <UserAvatar
                displayName={friend.username}
                isAuthenticated
                size={34}
                theme={theme}
                isDark={isDark}
              />
              <Text style={styles.personName} numberOfLines={1}>
                {friend.username}
              </Text>
              <AppButton
                label={locale === 'es' ? 'Quitar' : 'Remove'}
                variant="ghost"
                size="s"
                theme={theme}
                isDark={isDark}
                onPress={() =>
                  void handleAction(() => onRemoveFriend(friend.friendshipId))
                }
              />
            </View>
          ))
        )}
      </View>

      {overview.outgoingRequests.length > 0 ? (
        <View style={styles.card}>
          <Text style={styles.sectionOverline}>
            {locale === 'es'
              ? `ENVIADAS PENDIENTES (${overview.outgoingRequests.length})`
              : `PENDING SENT (${overview.outgoingRequests.length})`}
          </Text>
          {overview.outgoingRequests.map((req) => (
            <View key={req.friendshipId} style={styles.personRow}>
              <UserAvatar
                displayName={req.username}
                isAuthenticated
                size={34}
                theme={theme}
                isDark={isDark}
              />
              <Text style={styles.personName} numberOfLines={1}>
                {req.username}
              </Text>
              <AppButton
                label={locale === 'es' ? 'Cancelar' : 'Cancel'}
                variant="ghost"
                size="s"
                theme={theme}
                isDark={isDark}
                onPress={() =>
                  void handleAction(() => onRemoveFriend(req.friendshipId))
                }
              />
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    container: { gap: SPACING.s3 },
    card: {
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      padding: SPACING.s4,
      gap: SPACING.s3,
      ...theme.shadowLow,
    },
    cardTitle: {
      fontSize: TYPOGRAPHY.title2.fontSize,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    sectionOverline: {
      fontSize: TYPOGRAPHY.overline.fontSize,
      fontWeight: '700',
      color: theme.textSecondary,
      letterSpacing: LETTER_SPACING.overline,
    },
    input: {
      backgroundColor: theme.surfaceSubdued,
      borderRadius: RADIUS.md,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s3,
      fontSize: TYPOGRAPHY.bodyLg.fontSize,
      color: theme.textPrimary,
    },
    feedbackText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      fontWeight: '600',
    },
    loadingBox: {
      paddingVertical: SPACING.s3,
      alignItems: 'center',
    },
    skeletonNameWrap: {
      flex: 1,
    },
    mutedBody: {
      fontSize: TYPOGRAPHY.body.fontSize,
      lineHeight: TYPOGRAPHY.body.lineHeight,
      color: theme.textSecondary,
    },
    personRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s3,
      paddingVertical: SPACING.s1,
    },
    personName: {
      flex: 1,
      minWidth: 0,
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    rowActions: {
      flexDirection: 'row',
      gap: SPACING.s2,
    },
  });
}
