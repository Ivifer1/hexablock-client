import { useMemo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ITextCatalog, SupportedLocale } from '../../application/ports';
import type { DefeatAction } from '../../application/dtos';
import { SPACING, type Theme } from '../theme';
import {
  AppButton,
  type AppButtonIconContext,
  type AppButtonVariant,
  type AppButtonVariantStrategy,
} from '../ui';
import {
  HomeOutlineIcon,
  LevelsGridIcon,
  ReplayIcon,
} from '../ui-icons/OutcomeIcons';
import { elevatedSecondaryButtonVariant } from '../victory/OutcomeShared';

export interface DefeatActionDescriptor {
  readonly labelKey: string;
  readonly testID: string;
  readonly variant: AppButtonVariant | AppButtonVariantStrategy;
  readonly group: 'MAIN' | 'FOOTER';
  readonly icon?: (ctx: AppButtonIconContext) => ReactNode;
}

export const DEFEAT_ACTION_DESCRIPTORS: Readonly<
  Record<string, DefeatActionDescriptor>
> = {
  RETRY: {
    labelKey: 'defeat.retry',
    testID: 'defeat-action-retry',
    variant: 'primary',
    group: 'MAIN',
    icon: ({ color, size }) => <ReplayIcon color={color} size={size} />,
  },
  GO_TO_LEVELS: {
    labelKey: 'common.levels',
    testID: 'defeat-action-levels',
    variant: elevatedSecondaryButtonVariant,
    group: 'FOOTER',
    icon: ({ color, size }) => <LevelsGridIcon color={color} size={size} />,
  },
  GO_HOME: {
    labelKey: 'common.home',
    testID: 'defeat-action-home',
    variant: elevatedSecondaryButtonVariant,
    group: 'FOOTER',
    icon: ({ color, size }) => <HomeOutlineIcon color={color} size={size} />,
  },
};

export interface DefeatActionStackProps {
  readonly availableActions: readonly DefeatAction[];
  readonly isEndless?: boolean;
  readonly onAction: (action: DefeatAction) => void;
  readonly textCatalog: ITextCatalog;
  readonly locale: SupportedLocale;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly actionDescriptors?: Readonly<Record<string, DefeatActionDescriptor>>;
}

export function DefeatActionStack({
  availableActions,
  isEndless = false,
  onAction,
  textCatalog,
  locale,
  theme,
  isDark,
  actionDescriptors,
}: DefeatActionStackProps) {
  const styles = useMemo(() => createStyles(), []);
  const descriptors = actionDescriptors
    ? { ...DEFEAT_ACTION_DESCRIPTORS, ...actionDescriptors }
    : DEFEAT_ACTION_DESCRIPTORS;
  const mainActions = availableActions.filter(
    (action) => descriptors[action]?.group === 'MAIN',
  );
  const footerActions = availableActions.filter(
    (action) => descriptors[action]?.group === 'FOOTER',
  );

  return (
    <View style={styles.container}>
      <View style={styles.mainStack}>
        {mainActions.map((action) => {
          const descriptor = descriptors[action];
          if (!descriptor) return null;
          const labelKey =
            action === 'RETRY' && isEndless ? 'defeat.play_again' : descriptor.labelKey;
          return (
            <AppButton
              key={action}
              testID={descriptor.testID}
              label={textCatalog.resolve(labelKey, locale)}
              onPress={() => onAction(action)}
              theme={theme}
              isDark={isDark}
              variant={descriptor.variant}
              size="l"
              fullWidth
              leftIcon={descriptor.icon}
            />
          );
        })}
      </View>

      {footerActions.length > 0 ? (
        <View style={styles.footerRow}>
          {footerActions.map((action) => {
            const descriptor = descriptors[action];
            if (!descriptor) return null;
            return (
              <View key={action} style={styles.footerCell}>
                <AppButton
                  testID={descriptor.testID}
                  label={textCatalog.resolve(descriptor.labelKey, locale)}
                  onPress={() => onAction(action)}
                  theme={theme}
                  isDark={isDark}
                  variant={descriptor.variant}
                  size="m"
                  fullWidth
                  leftIcon={descriptor.icon}
                />
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

function createStyles() {
  return StyleSheet.create({
    container: {
      width: '100%',
      gap: SPACING.s2,
    },
    mainStack: {
      width: '100%',
      gap: SPACING.s2,
    },
    footerRow: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
    },
    footerCell: {
      flex: 1,
    },
  });
}
