# Phones and tablets

The game plays on phones and tablets three ways. All three run the same Vite
build as the web page and the desktop app.

## In the browser, and on the home screen

The page carries a web app manifest (`public/manifest.webmanifest`), home-screen
icons (`public/icons/`, `public/apple-touch-icon.png`) and a small service worker
(`public/sw.js`). When the game is opened straight from its own address, not
inside another page, `src/ui/installable.ts` registers the service worker, which
keeps a copy of the game's files so the home-screen app also starts offline.
Inside the Claude artifact, itch.io's frame, the desktop app or the Android app
it does nothing.

- iPhone and iPad: open the game in Safari, tap Share, then Add to Home Screen.
- Android: open it in Chrome, tap the menu, then Add to Home screen or Install app.

## The Android app

`android/` is a Capacitor 8 project that wraps `dist/`. Its version follows
`package.json` (versionCode = major*10000 + minor*100 + patch), so bump the game's
version before each release or phones will refuse the update.

Build:

    npm run android        # vite build, cap sync, gradlew assembleRelease
    # APK: android/app/build/outputs/apk/release/app-release.apk

Needs a JDK 21 and the Android SDK (platform 36, build-tools 36) with
`ANDROID_HOME` set, or `sdk.dir` in `android/local.properties`.

Signing: the release key is kept outside the repository. Set
`IRON_BARONS_KEYSTORE` to the keystore file and `IRON_BARONS_KEYSTORE_PASSWORD`
to its password (alias `iron-barons`). Every release must use the same key, or
Android will not install it over the last one. Without the variables Gradle
builds an unsigned release APK, which phones refuse.

The app's icons and splash pictures under `android/app/src/main/res` were cut
from `desktop/icon.png`.

## iPhone and iPad as a store app

Not built yet. An App Store app (or a TestFlight test copy) needs Xcode on a Mac
and an Apple Developer account. Capacitor can add an `ios/` project beside
`android/` when that day comes.

## Touch

- The map pans with one finger and zooms with two (RailMap pointer handlers).
- A finger held on anything with a `data-tip` shows its tip, and that press does
  not count as a tap (`TooltipLayer` in `src/ui/rail/Icons.tsx`).
- Short screens (a phone turned sideways) and narrow ones (a phone held upright)
  get smaller bars above the map (the "Phones" block at the end of styles.css).

`node scripts/mobile/touch.cjs dist [shots]` plays the built game as a Pixel 7
and as an iPad: starts a game, pinches the map, holds for a tip, and checks the
manifest, icons and offline copy.
