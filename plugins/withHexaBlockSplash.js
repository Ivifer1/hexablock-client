const fs = require('node:fs');
const path = require('node:path');
const {
  withAndroidColors,
  withAndroidColorsNight,
  withAndroidStyles,
  withDangerousMod,
  AndroidConfig,
} = require('expo/config-plugins');

const DEFAULT_BACKGROUND_COLOR = '#F6F4ED';
const DEFAULT_DARK_BACKGROUND_COLOR = '#151821';
const DEFAULT_SPLASH_IMAGE = './assets/splash-icon.png';
const DAY_NIGHT_APP_THEME_PARENT = 'Theme.AppCompat.DayNight.NoActionBar';
const DENSITY_DRAWABLE_DIRS = [
  'drawable-mdpi',
  'drawable-hdpi',
  'drawable-xhdpi',
  'drawable-xxhdpi',
  'drawable-xxxhdpi',
];

const SPLASHSCREEN_DRAWABLE_XML = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
  <item android:drawable="@color/splashscreen_background" />
  <item
    android:width="120dp"
    android:height="120dp"
    android:gravity="center"
    android:drawable="@drawable/splashscreen_logo" />
</layer-list>
`;

const VALUES_NIGHT_STYLES_XML = `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <style name="Theme.App.SplashScreen" parent="AppTheme">
    <item name="android:windowBackground">@drawable/splashscreen</item>
    <item name="android:windowLightStatusBar">false</item>
  </style>
</resources>
`;

const buildV31StylesXml = (lightStatusBar) => `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <style name="Theme.App.SplashScreen" parent="AppTheme">
    <item name="android:windowBackground">@drawable/splashscreen</item>
    <item name="android:windowSplashScreenBackground">@color/splashscreen_background</item>
    <item name="android:windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>
    <item name="android:windowLightStatusBar">${lightStatusBar ? 'true' : 'false'}</item>
  </style>
</resources>
`;

const VALUES_V31_STYLES_XML = buildV31StylesXml(true);
const VALUES_NIGHT_V31_STYLES_XML = buildV31StylesXml(false);

function ensureDayNightAppTheme(stylesXml) {
  const styles = stylesXml?.resources?.style;
  if (!Array.isArray(styles)) {
    return stylesXml;
  }

  for (const style of styles) {
    if (style?.$?.name === 'AppTheme') {
      style.$.parent = DAY_NIGHT_APP_THEME_PARENT;
    }
  }
  return stylesXml;
}

/**
 * Replaces Expo's bare template placeholder splash screen (a stretched grey grid bitmap)
 * with HexaBlock's centered brand logo on adaptive light/dark backgrounds matching
 * LIGHT_THEME.bg (#F6F4ED) and DARK_THEME.bg (#151821), for both legacy Android
 * (API 24-30) and Android 12+ (API 31+) system splash screens.
 */
function withHexaBlockSplash(config, props = {}) {
  const backgroundColor = config.splash?.backgroundColor ?? DEFAULT_BACKGROUND_COLOR;
  const darkBackgroundColor = props?.darkBackgroundColor ?? DEFAULT_DARK_BACKGROUND_COLOR;
  const splashImage = config.splash?.image ?? DEFAULT_SPLASH_IMAGE;

  let nextConfig = withAndroidColors(config, (mod) => {
    mod.modResults = AndroidConfig.Colors.assignColorValue(mod.modResults, {
      name: 'splashscreen_background',
      value: backgroundColor,
    });
    return mod;
  });

  nextConfig = withAndroidColorsNight(nextConfig, (mod) => {
    mod.modResults = AndroidConfig.Colors.assignColorValue(mod.modResults, {
      name: 'splashscreen_background',
      value: darkBackgroundColor,
    });
    return mod;
  });

  nextConfig = withAndroidStyles(nextConfig, (mod) => {
    mod.modResults = ensureDayNightAppTheme(mod.modResults);
    mod.modResults = AndroidConfig.Styles.assignStylesValue(mod.modResults, {
      add: true,
      parent: { name: 'Theme.App.SplashScreen', parent: 'AppTheme' },
      name: 'android:windowBackground',
      value: '@drawable/splashscreen',
    });
    mod.modResults = AndroidConfig.Styles.assignStylesValue(mod.modResults, {
      add: true,
      parent: { name: 'Theme.App.SplashScreen', parent: 'AppTheme' },
      name: 'android:windowLightStatusBar',
      value: 'true',
    });
    return mod;
  });

  nextConfig = withDangerousMod(nextConfig, [
    'android',
    async (mod) => {
      const resDir = path.join(mod.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res');
      const sourceLogo = path.resolve(mod.modRequest.projectRoot, splashImage);

      for (const dir of DENSITY_DRAWABLE_DIRS) {
        const placeholder = path.join(resDir, dir, 'splashscreen_logo.png');
        if (fs.existsSync(placeholder)) {
          fs.unlinkSync(placeholder);
        }
      }

      const nodpiDir = path.join(resDir, 'drawable-nodpi');
      fs.mkdirSync(nodpiDir, { recursive: true });
      fs.copyFileSync(sourceLogo, path.join(nodpiDir, 'splashscreen_logo.png'));

      const drawableDir = path.join(resDir, 'drawable');
      fs.mkdirSync(drawableDir, { recursive: true });
      fs.writeFileSync(path.join(drawableDir, 'splashscreen.xml'), SPLASHSCREEN_DRAWABLE_XML);

      const valuesNightDir = path.join(resDir, 'values-night');
      fs.mkdirSync(valuesNightDir, { recursive: true });
      fs.writeFileSync(path.join(valuesNightDir, 'styles.xml'), VALUES_NIGHT_STYLES_XML);

      const valuesV31Dir = path.join(resDir, 'values-v31');
      fs.mkdirSync(valuesV31Dir, { recursive: true });
      fs.writeFileSync(path.join(valuesV31Dir, 'styles.xml'), VALUES_V31_STYLES_XML);

      const valuesNightV31Dir = path.join(resDir, 'values-night-v31');
      fs.mkdirSync(valuesNightV31Dir, { recursive: true });
      fs.writeFileSync(path.join(valuesNightV31Dir, 'styles.xml'), VALUES_NIGHT_V31_STYLES_XML);

      return mod;
    },
  ]);

  return nextConfig;
}

module.exports = withHexaBlockSplash;
