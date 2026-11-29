import { Fragment, useMemo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ITextCatalog, SupportedLocale } from '../../application/ports';
import type { DefeatAction } from '../../application/value-objects';
import { COMPONENT_SIZE, RADIUS, SPACING, type Theme } from '../theme';
import { AppButton, type AppButtonIconContext, type AppButtonVariant } from '../ui';
import {
  HomeOutlineIcon,
  LevelsGridIcon,
  ReplayIcon,
} from '../ui-icons/OutcomeIcons';

export interface DefeatActionDescriptor {
  readonly labelKey: string;
  readonly testID: string;
  readonly variant: AppButtonVariant;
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
    variant: 'ghost',
    group: 'FOOTER',
    icon: ({ color, size }) => <LevelsGridIcon color={color} size={size} />,
  },
  GO_HOME: {
    labelKey: 'common.home',
    testID: 'defeat-action-home',
    variant: 'ghost',
    group: 'FOOTER',
    icon: ({ color, size }) => <HomeOutlineIcon color={color} size={size} />,
  },
};

export interface DefeatActionStackProps {
  readonly availableActions: readonly DefeatAction[];
  readonly onAction: (action: DefeatAction) => void;
  readonly textCatalog: ITextCatalog;
  readonly locale: SupportedLocale;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly actionDescriptors?: Readonly<Record<string, DefeatActionDescriptor>>;
}

export function DefeatActionStack({
  availableActions,
  onAction,
  textCatalog,
  locale,
  theme,
  isDark,
  actionDescriptors,
}: DefeatActionStackProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);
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
          return (
            <AppButton
              key={action}
              testID={descriptor.testID}
              label={textCatalog.resolve(descriptor.labelKey, locale)}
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
