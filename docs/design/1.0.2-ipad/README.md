# 1.0.2: the app on iPad

The sheets here are the app's real screens, run in a browser with the native modules stood in, at iPad sizes. They were made to check the iPad layout before any iPad was at hand. They are not App Store screenshots.

- `before-after-ipad-portrait.jpg`: the 1.0.1 code and 1.0.2 at an iPad's width.
- `ipad-portrait-834x1210.jpg`, `ipad-landscape-1210x834.jpg`, `ipad-narrow-window-507x1210.jpg`: ten screens each (Timer, Saved, Routines, History, Settings, a running timer, classroom mode, a running routine, the upgrade screen, first launch).
- `ipad-13-landscape-timer-1376x1032.jpg`: the running timer on a 13 inch iPad on its side.

How they were made (files in `harness/`, ending in .txt so the type check and the bundler leave them alone):

1. A scratch copy of the repo, `npm ci`, then `npm install react-dom@19.2.3 react-native-web@~0.21.0 @expo/metro-runtime@~57.0.9`.
2. `metro.config.js` at the copy's root; `rnpurchases.ts`, `proxy.js` and `keepawake.js` in `mocks/`.
3. In the copy only: drop `|| Platform.OS !== 'ios'` from `initPurchases` in src/purchases.ts; make `IS_PAD` in src/ui/Kit.tsx also true when `globalThis.__PAD` is set; add `"web": { "bundler": "metro", "output": "single" }` to app.json.
4. `npx expo export --platform web --output-dir dist`, serve `dist` on port 8130, then `NPMG=$(npm root -g) node shoot.js <tag> [sizes]` (Playwright with the installed Chrome). The clock is fixed and reduced motion is on, so two runs give the same pictures.

What a browser does not show: how iOS presents a sheet on an iPad (it shows every Modal full window), turning the device, sound, notifications, haptics and the keyboard. Those need a real iPad.
