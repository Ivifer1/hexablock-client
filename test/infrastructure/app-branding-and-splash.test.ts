/**
 * @jest-environment node
 */
import appJson from '../../app.json';
import { HOME_TEXT_CATALOG } from '../../src/infrastructure/i18n/homeTranslations';
import { DARK_THEME, LIGHT_THEME } from '../../src/infrastructure/theme';

declare const __dirname: string;

interface NodeFs {
  existsSync(filePath: string): boolean;
  mkdtempSync(prefix: string): string;
  readFileSync(filePath: string, encoding: 'utf8'): string;
  rmSync(filePath: string, options: { recursive: boolean; force: boolean }): void;
}

interface NodeOs {
  tmpdir(): string;
}

interface NodePath {
  join(...segments: readonly string[]): string;
  resolve(...segments: readonly string[]): string;
}

// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require('node:fs') as NodeFs;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const os = require('node:os') as NodeOs;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require('node:path') as NodePath;

// eslint-disable-next-line @typescript-eslint/no-require-imports
const withHexaBlockSplash = require('../../plugins/withHexaBlockSplash') as (
  config: Record<string, unknown>,
  props?: { readonly darkBackgroundColor?: string },
) => {
  readonly mods?: {
    readonly android?: {
      readonly colors?: (mod: Record<string, unknown>) => Promise<Record<string, unknown>>;
      readonly colorsNight?: (mod: Record<string, unknown>) => Promise<Record<string, unknown>>;
      readonly styles?: (mod: Record<string, unknown>) => Promise<Record<string, unknown>>;
      readonly dangerous?: (mod: Record<string, unknown>) => Promise<Record<string, unknown>>;
    };
  };
};

interface ResourceEntry {
  readonly $?: Record<string, string>;
  readonly _?: string;
  readonly item?: readonly ResourceEntry[];
}

interface ResourcesXml {
  readonly resources: {
    readonly color?: readonly ResourceEntry[];
    readonly style?: readonly ResourceEntry[];
  };
}

describe('App branding and adaptive static splash configuration', () => {
  it('should_brand_app_as_hexablock_and_enable_automatic_theme_when_reading_app_config', () => {
    // Arrange
    const expoConfig = appJson.expo;

    // Act
    const appName = expoConfig.name;
    const uiStyle = expoConfig.userInterfaceStyle;
    const titleEs = HOME_TEXT_CATALOG['app.title'].es;
    const titleEn = HOME_TEXT_CATALOG['app.title'].en;

    // Assert
    expect(appName).toBe('HexaBlock');
    expect(uiStyle).toBe('automatic');
    expect(titleEs).toBe('HexaBlock');
    expect(titleEn).toBe('HexaBlock');
  });

  it('should_configure_light_and_dark_splash_colors_and_daynight_theme_when_plugin_runs', async () => {
    // Arrange
    const config = withHexaBlockSplash(
      {
        splash: {
          image: './assets/splash-icon.png',
          backgroundColor: LIGHT_THEME.bg,
        },
      },
      { darkBackgroundColor: DARK_THEME.bg },
    );

    const lightColorsMod = await config.mods?.android?.colors?.({
      modResults: { resources: { color: [] } },
      modRequest: {},
    });
    const darkColorsMod = await config.mods?.android?.colorsNight?.({
      modResults: { resources: { color: [] } },
      modRequest: {},
    });
    const stylesMod = await config.mods?.android?.styles?.({
      modResults: {
        resources: {
          style: [
            {
              $: { name: 'AppTheme', parent: 'Theme.AppCompat.Light.NoActionBar' },
              item: [],
            },
          ],
        },
      },
      modRequest: {},
    });

    // Act
    const lightColors = (lightColorsMod?.modResults as ResourcesXml).resources.color ?? [];
    const darkColors = (darkColorsMod?.modResults as ResourcesXml).resources.color ?? [];
    const styles = (stylesMod?.modResults as ResourcesXml).resources.style ?? [];
    const appTheme = styles.find((entry) => entry.$?.name === 'AppTheme');
    const splashTheme = styles.find((entry) => entry.$?.name === 'Theme.App.SplashScreen');

    // Assert
    expect(lightColors.find((entry) => entry.$?.name === 'splashscreen_background')?._).toBe(
      LIGHT_THEME.bg,
    );
    expect(darkColors.find((entry) => entry.$?.name === 'splashscreen_background')?._).toBe(
      DARK_THEME.bg,
    );
    expect(appTheme?.$?.parent).toBe('Theme.AppCompat.DayNight.NoActionBar');
    expect(
      splashTheme?.item?.find((entry) => entry.$?.name === 'android:windowBackground')?._,
    ).toBe('@drawable/splashscreen');
    expect(
      splashTheme?.item?.find((entry) => entry.$?.name === 'android:windowLightStatusBar')?._,
    ).toBe('true');
  });

  it('should_write_day_and_night_android_splash_resources_when_dangerous_mod_executes', async () => {
    // Arrange
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'hexablock-splash-test-'));
    const projectRoot = path.resolve(__dirname, '../..');
    const config = withHexaBlockSplash(
      {
        splash: {
          image: './assets/splash-icon.png',
          backgroundColor: LIGHT_THEME.bg,
        },
      },
      { darkBackgroundColor: DARK_THEME.bg },
    );

    try {
      // Act
      await config.mods?.android?.dangerous?.({
        modResults: {},
        modRequest: {
          projectRoot,
          platformProjectRoot: tempRoot,
        },
      });

      const resDir = path.join(tempRoot, 'app', 'src', 'main', 'res');
      const drawableXml = fs.readFileSync(path.join(resDir, 'drawable', 'splashscreen.xml'), 'utf8');
      const nightStylesXml = fs.readFileSync(path.join(resDir, 'values-night', 'styles.xml'), 'utf8');
      const v31StylesXml = fs.readFileSync(path.join(resDir, 'values-v31', 'styles.xml'), 'utf8');
      const nightV31StylesXml = fs.readFileSync(
        path.join(resDir, 'values-night-v31', 'styles.xml'),
        'utf8',
      );

      // Assert
      expect(fs.existsSync(path.join(resDir, 'drawable-nodpi', 'splashscreen_logo.png'))).toBe(true);
      expect(drawableXml).toContain('@color/splashscreen_background');
      expect(nightStylesXml).toContain('android:windowLightStatusBar">false<');
      expect(v31StylesXml).toContain('android:windowSplashScreenBackground">@color/splashscreen_background<');
      expect(v31StylesXml).toContain('android:windowLightStatusBar">true<');
      expect(nightV31StylesXml).toContain('android:windowSplashScreenBackground">@color/splashscreen_background<');
      expect(nightV31StylesXml).toContain('android:windowLightStatusBar">false<');
    } finally {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  });
});
