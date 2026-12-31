// The home-screen app on phones and tablets.
//
// When the game is opened straight from its own web address (not inside
// another page, the desktop app or the Android app), a small service worker
// keeps a copy of its files, so the game opened from the home screen also
// starts without a connection. See public/sw.js and docs/mobile-app.md.

export function offlineCopyWanted(w: Window = window): boolean {
  if (!('serviceWorker' in w.navigator)) return false;
  if (w.location.protocol !== 'https:' && w.location.hostname !== 'localhost') return false;
  let topLevel = false;
  try { topLevel = w.top === w.self; } catch { topLevel = false; }
  if (!topLevel) return false;
  // The Android app already carries every file.
  return !(w as Window & { Capacitor?: unknown }).Capacitor;
}

export function keepOfflineCopy() {
  if (!import.meta.env.PROD || !offlineCopyWanted()) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* the game plays the same without it */ });
  });
}
