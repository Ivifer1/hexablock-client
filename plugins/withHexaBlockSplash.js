const fs = require('node:fs');
const path = require('node:path');
const {
  withAndroidColors,
  withAndroidStyles,
  withDangerousMod,
  AndroidConfig,
} = require('expo/config-plugins');

const DEFAULT_BACKGROUND_COLOR = '#F6F4ED';
const DEFAULT_SPLASH_IMAGE = './assets/splash-icon.png';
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

const VALUES_V31_STYLES_XML = `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <style name="Theme.App.SplashScreen" parent="AppTheme">
    <item name="android:windowBackground">@drawable/splashscreen</item>
    <item name="android:windowSplashScreenBackground">@color/splashscreen_background</item>
    <item name="android:windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>
  </style>
</resources>
`;

/**
 * Replaces Expo's bare template placeholder splash screen (a stretched grey grid bitmap)
 * with HexaBlock's centered brand logo on the suite's warm cream background, for both
 * legacy Android (API 24-30) and Android 12+ (API 31+) system splash screens.
 */
function withHexaBlockSplash(config) {
  const backgroundColor = config.splash?.backgroundColor ?? DEFAULT_BACKGROUND_COLOR;
  const splashImage = config.splash?.image ?? DEFAULT_SPLASH_IMAGE;

  let nextConfig = withAndroidColors(config, (mod) => {
    mod.modResults = AndroidConfig.Colors.assignColorValue(mod.modResults, {
      name: 'splashscreen_background',
      value: backgroundColor,
    });
    return mod;
  });

  nextConfig = withAndroidStyles(nextConfig, (mod) => {
    mod.modResults = AndroidConfig.Styles.assignStylesValue(mod.modResults, {
      add: true,
      parent: { name: 'Theme.App.SplashScreen', parent: 'AppTheme' },
      name: 'android:windowBackground',
      value: '@drawable/splashscreen',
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

      const valuesV31Dir = path.join(resDir, 'values-v31');
      fs.mkdirSync(valuesV31Dir, { recursive: true });
      fs.writeFileSync(path.join(valuesV31Dir, 'styles.xml'), VALUES_V31_STYLES_XML);

      return mod;
    },
  ]);

  return nextConfig;
}

module.exports = withHexaBlockSplash;
