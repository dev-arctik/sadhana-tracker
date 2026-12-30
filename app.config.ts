// app.config.ts
// Settings Expo uses to build the Android app: name, permanent ID, icon, splash screen, font and version number.
import type { ExpoConfig } from 'expo/config';

import { version } from './package.json';

const LOGO_BLUE = '#00344A';

// Android compares this number to decide what is newer, so it must grow with every release (docs/tech-overview.md, Release path).
function toVersionCode(name: string): number {
  const [major, minor, patch] = name.split('.').map(Number);
  if (![major, minor, patch].every(Number.isInteger) || minor > 99 || patch > 99) {
    throw new Error(`Version "${name}" must look like 1.2.3, with the last two numbers below 100.`);
  }
  return major * 10000 + minor * 100 + patch;
}

// For a number on the app's icon, which the notifications package can draw on many brands of phone. This app never does.
const BADGE_PERMISSIONS = [
  'com.android.launcher.permission.READ_SETTINGS',
  'com.android.launcher.permission.WRITE_SETTINGS',
  'com.android.launcher.permission.INSTALL_SHORTCUT',
  'com.android.launcher.permission.UNINSTALL_SHORTCUT',
  'com.sec.android.provider.badge.permission.READ',
  'com.sec.android.provider.badge.permission.WRITE',
  'com.htc.launcher.permission.READ_SETTINGS',
  'com.htc.launcher.permission.UPDATE_SHORTCUT',
  'com.sonyericsson.home.permission.BROADCAST_BADGE',
  'com.sonymobile.home.permission.PROVIDER_INSERT_BADGE',
  'com.anddoes.launcher.permission.UPDATE_COUNT',
  'com.majeur.launcher.permission.UPDATE_BADGE',
  'com.huawei.android.launcher.permission.CHANGE_BADGE',
  'com.huawei.android.launcher.permission.READ_SETTINGS',
  'com.huawei.android.launcher.permission.WRITE_SETTINGS',
  'android.permission.READ_APP_BADGE',
  'com.oppo.launcher.permission.READ_SETTINGS',
  'com.oppo.launcher.permission.WRITE_SETTINGS',
  'me.everything.badger.permission.BADGE_COUNT_READ',
  'me.everything.badger.permission.BADGE_COUNT_WRITE',
];

const anekLatin = (folder: string) => `./node_modules/@expo-google-fonts/anek-latin/${folder}/AnekLatin_${folder}.ttf`;

const config: ExpoConfig = {
  name: 'Sadhana',
  slug: 'sadhana-tracker',
  scheme: 'sadhana',
  version,
  platforms: ['android'],
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  icon: './assets/images/icon.png',
  android: {
    // Permanent once real users have the app: changing it later means everyone installs again.
    package: 'com.devarctik.sadhana',
    versionCode: toVersionCode(version),
    // Keeps the private sadhana data out of the phone's automatic Google Drive backup.
    allowBackup: false,
    // Added by the React Native template and by packages, but never used here. People installing outside the Play Store look at this list, so keep it short.
    blockedPermissions: [
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.SYSTEM_ALERT_WINDOW',
      // The secure storage could ask for a fingerprint, but this app never does.
      'android.permission.USE_BIOMETRIC',
      'android.permission.USE_FINGERPRINT',
      // Only for reading the phone's address in the Wi-Fi. The app just asks whether there is internet.
      'android.permission.ACCESS_WIFI_STATE',
      // For messages from a server. The reminder is made by the phone itself.
      'com.google.android.c2dm.permission.RECEIVE',
      ...BADGE_PERMISSIONS,
    ],
    adaptiveIcon: {
      backgroundColor: LOGO_BLUE,
      foregroundImage: './assets/images/android-icon-foreground.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
  },
  plugins: [
    // No list of all screens at /_sitemap, which the framework adds for developers.
    ['expo-router', { sitemap: false }],
    'expo-sqlite',
    'expo-status-bar',
    'expo-system-ui',
    // The app has its own rule for backups above: none at all.
    ['expo-secure-store', { configureAndroidBackup: false, faceIDPermission: false }],
    // Only Android's photo picker is used, which needs no permission. The package would ask for camera and microphone.
    ['expo-image-picker', { cameraPermission: false, microphonePermission: false }],
    ['expo-notifications', { icon: './assets/images/notification-icon.png', color: LOGO_BLUE }],
    './plugins/fresh-sign-in-page.js',
    ['expo-splash-screen', { backgroundColor: LOGO_BLUE, image: './assets/images/splash-icon.png', imageWidth: 240 }],
    [
      'expo-font',
      {
        android: {
          fonts: [
            {
              fontFamily: 'AnekLatin',
              fontDefinitions: [
                { path: anekLatin('400Regular'), weight: 400 },
                { path: anekLatin('500Medium'), weight: 500 },
                { path: anekLatin('600SemiBold'), weight: 600 },
                { path: anekLatin('700Bold'), weight: 700 },
              ],
            },
          ],
        },
      },
    ],
  ],
  experiments: { typedRoutes: true, reactCompiler: true },
};

export default config;
