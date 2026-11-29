import { Fragment, useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ITextCatalog, SupportedLocale } from '../../application/ports';
import type { VictoryAction } from '../../application/value-objects';
import {
  BORDER_WIDTH,
  COMPONENT_SIZE,
  RADIUS,
  SPACING,
  TINT_RATIO,
  TYPOGRAPHY,
  blendHex,
  type Theme,
} from '../theme';
import {
  AppButton,
  type AppButtonIconContext,
  type AppButtonVariant,
  type AppButtonVariantStrategy,
} from '../ui';
import {
  ArrowRightIcon,
  HomeOutlineIcon,
  LevelsGridIcon,
  PlayOutlineIcon,
  ReplayIcon,
} from '../ui-icons/OutcomeIcons';
import { elevatedSecondaryButtonVariant } from './OutcomeShared';

export interface VictoryActionDescriptor {
  readonly labelKey: string;
  readonly testID: string;
  readonly variant: AppButtonVariant | AppButtonVariantStrategy;
  readonly group: 'MAIN' | 'FOOTER';
  readonly iconSide?: 'LEFT' | 'RIGHT';
  readonly icon?: (ctx: AppButtonIconContext) => ReactNode;
}

export const VICTORY_ACTION_DESCRIPTORS: Readonly<
  Record<string, VictoryActionDescriptor>
> = {
  NEXT_LEVEL: {
    labelKey: 'victory.next_level',
    testID: 'victory-action-next-level',
    variant: 'primary',
    group: 'MAIN',
    iconSide: 'RIGHT',
    icon: ({ color, size }) => <ArrowRightIcon color={color} size={size} />,
  },
  NEW_GAME: {
    labelKey: 'victory.new_game',
    testID: 'victory-action-new-game',
    variant: 'primary',
    group: 'MAIN',
    iconSide: 'LEFT',
    icon: ({ color, size }) => <ReplayIcon color={color} size={size} />,
  },
  REPLAY_LEVEL: {
    labelKey: 'victory.replay_level',
    testID: 'victory-action-replay-level',
    variant: elevatedSecondaryButtonVariant,
    group: 'MAIN',
    iconSide: 'LEFT',
    icon: ({ color, size }) => <ReplayIcon color={color} size={size} />,
  },
  KEEP_PLAYING: {
    labelKey: 'victory.keep_playing',
    testID: 'victory-action-keep-playing',
    variant: elevatedSecondaryButtonVariant,
    group: 'MAIN',
    iconSide: 'LEFT',
    icon: ({ color, size }) => <PlayOutlineIcon color={color} size={size} />,
  },
  GO_TO_LEVELS: {
    labelKey: 'common.levels',
    testID: 'victory-action-levels',
    variant: 'ghost',
    group: 'FOOTER',
    iconSide: 'LEFT',
    icon: ({ color, size }) => <LevelsGridIcon color={color} size={size} />,
  },
  GO_HOME: {
    labelKey: 'common.home',
    testID: 'victory-action-home',
    variant: 'ghost',
    group: 'FOOTER',
    iconSide: 'LEFT',
    icon: ({ color, size }) => <HomeOutlineIcon color={color} size={size} />,
  },
};

export interface VictoryActionStackProps {
  readonly availableActions: readonly VictoryAction[];
  readonly showsAllDoneNotice: boolean;
  readonly onAction: (action: VictoryAction) => void;
  readonly textCatalog: ITextCatalog;
  readonly locale: SupportedLocale;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly actionDescriptors?: Readonly<Record<string, VictoryActionDescriptor>>;
}

export function VictoryActionStack({
  availableActions,
  showsAllDoneNotice,
  onAction,
  textCatalog,
  locale,
  theme,
  isDark,
  actionDescriptors,
}: VictoryActionStackProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  const descriptors = actionDescriptors
    ? { ...VICTORY_ACTION_DESCRIPTORS, ...actionDescriptors }
    : VICTORY_ACTION_DESCRIPTORS;
  const mainActions = availableActions.filter(
    (action) => descriptors[action]?.group === 'MAIN',
  );
  const footerActions = availableActions.filter(
    (action) => descriptors[action]?.group === 'FOOTER',
  );

  return (
    <View style={styles.container}>
      {showsAllDoneNotice ? (
        <View testID="victory-all-done-notice" style={styles.allDoneCard}>
          <Text style={styles.allDoneText}>
            {textCatalog.resolve('victory.all_done', locale)}
          </Text>
        </View>
      ) : null}

      <View style={styles.mainStack}>
        {mainActions.map((action) => {
          const descriptor = descriptors[action];
          if (!descriptor) return null;
          const isPrimary = descriptor.variant === 'primary';
          const isRightIcon = descriptor.iconSide === 'RIGHT';
          return (
            <AppButton
              key={action}
              testID={descriptor.testID}
              label={textCatalog.resolve(descriptor.labelKey, locale)}
              onPress={() => onAction(action)}
              theme={theme}
              isDark={isDark}
              variant={descriptor.variant}
              size={isPrimary ? 'l' : 'm'}
              fullWidth
              leftIcon={!isRightIcon ? descriptor.icon : undefined}
              rightIcon={isRightIcon ? descriptor.icon : undefined}
            />
          );
        })}
      </View>

      {footerActions.length > 0 ? (
        <View style={styles.footerRow}>
          {footerActions.map((action, index) => {
            const descriptor = descriptors[action];
            if (!descriptor) return null;
            return (
              <Fragment key={action}>
                {index > 0 ? <View style={styles.footerSeparatorDot} /> : null}
                <AppButton
                  testID={descriptor.testID}
                  label={textCatalog.resolve(descriptor.labelKey, locale)}
                  onPress={() => onAction(action)}
                  theme={theme}
                  isDark={isDark}
                  variant={descriptor.variant}
                  size="m"
                  leftIcon={descriptor.icon}
                />
              </Fragment>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    container: {
      width: '100%',
      gap: SPACING.s2,
    },
    allDoneCard: {
      width: '100%',
      backgroundColor: blendHex(theme.surface, theme.success, TINT_RATIO.subtle),
      borderRadius: RADIUS.lg,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: blendHex(theme.borderDefault, theme.success, TINT_RATIO.strong),
      paddingHorizontal: SPACING.s4,
      paddingVertical: SPACING.s3,
      alignItems: 'center',
    },
    allDoneText: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '600',
      color: theme.success,
      textAlign: 'center',
    },
    mainStack: {
      width: '100%',
      gap: SPACING.s2,
    },
    footerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      flexWrap: 'wrap',
      gap: SPACING.s3,
    },
    footerSeparatorDot: {
      width: COMPONENT_SIZE.footerSeparatorDot,
      height: COMPONENT_SIZE.footerSeparatorDot,
      borderRadius: RADIUS.full,
      backgroundColor: theme.borderStrong,
    },
  });
}
