// plugins/fresh-sign-in-page.js
// Makes Android open Google's page in a new window each time somebody signs in. Used by app.config.ts while the Android project is made.
// Without it, a page left over from an earlier try comes back when Android had closed the app meanwhile. Its one-time secret is gone, so signing in would fail again and again.
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

const WINDOW = 'expo.modules.webbrowser.BrowserProxyActivity';

module.exports = (config) =>
  withAndroidManifest(config, (project) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(project.modResults);
    app.activity = [
      ...(app.activity ?? []).filter(({ $ }) => $['android:name'] !== WINDOW),
      { $: { 'android:name': WINDOW, 'android:documentLaunchMode': 'always', 'android:autoRemoveFromRecents': 'true', 'android:maxRecents': '1' } },
    ];
    return project;
  });
