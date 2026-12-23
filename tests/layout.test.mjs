// iPad (1.0.2): on an iPad the tab screens, the first-launch screens and the inside of each sheet
// are one centered column; the running timer uses the whole screen. An iPhone, upright or on its
// side, is laid out exactly as before. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const L = await import('../src/layout.ts');
const ROOT = new URL('..', import.meta.url).pathname;
const src = (f) => readFileSync(`${ROOT}${f}`, 'utf8');
/** Code without its comments. */
const code = (f) => src(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

// Every iPhone the app runs on, in points: upright and on its side.
const PHONES = [[320, 568], [375, 667], [390, 844], [393, 852], [402, 874], [430, 932], [440, 956]];
const PHONE_WINDOWS = [...PHONES, ...PHONES.map(([w, h]) => [h, w])];
// iPad mini, iPad, Air and Pro, upright and on their side, and a narrow window beside another app.
const PADS = [[744, 1133], [820, 1180], [834, 1210], [1032, 1376], [1133, 744], [1180, 820], [1210, 834], [1376, 1032], [507, 1210], [320, 1180]];

test('the column: an iPhone keeps its whole width, even on its side; an iPad is held to 640', () => {
  for (const [w] of PHONE_WINDOWS) assert.equal(L.columnWidth(w, false), w, `iPhone ${w} pt`);
  for (const [w] of PADS) assert.equal(L.columnWidth(w, true), Math.min(w, L.CONTENT_MAX_WIDTH), `iPad ${w} pt`);
  assert.equal(L.CONTENT_MAX_WIDTH, 640);
  assert.equal(L.columnWidth(1210, true), 640);
  assert.equal(L.columnWidth(507, true), 507, 'a narrow iPad window is all column');
  assert.equal(L.columnWidth(-1, true), 0);
  // The rule goes by the device: an iPhone on its side is wider than the column and is not held to it.
  assert.ok(Math.max(...PHONE_WINDOWS.map(([w]) => w)) > L.CONTENT_MAX_WIDTH);
});

test('the dial: on an iPhone the size it always had; on an iPad up to 420, inside the column', () => {
  const before = (w, h) => Math.min(w - 56, 320, Math.max(220, h - 470));
  for (const [w, h] of PHONE_WINDOWS) assert.equal(L.dialSize(w, h, false), before(w, h), `iPhone ${w} x ${h}`);
  assert.equal(L.dialSize(834, 1210, true), 420);
  assert.equal(L.dialSize(1032, 1376, true), 420);
  assert.equal(L.dialSize(1210, 834, true), 364, 'on its side: short enough to leave room for the rows under it');
  assert.equal(L.dialSize(1133, 744, true), 274);
  assert.equal(L.dialSize(507, 1210, true), 420);
  assert.equal(L.dialSize(320, 1180, true), 264, 'a very narrow window: the window less its margins');
  for (const [w, h] of PADS) {
    const d = L.dialSize(w, h, true);
    assert.ok(d >= 220 && d <= 420 && d <= L.columnWidth(w, true) - 56, `iPad ${w} x ${h}: ${d}`);
  }
});

test('the running timer: an iPhone in classroom mode is side by side at once; an iPad follows the way it is held', () => {
  for (const [w, h] of PHONE_WINDOWS) {
    assert.equal(L.runSideBySide(w, h, false, false), w > h, `iPhone ${w} x ${h}`);
    assert.equal(L.runSideBySide(w, h, true, false), true, `iPhone ${w} x ${h}, classroom`);
  }
  for (const [w, h] of PADS) {
    assert.equal(L.runSideBySide(w, h, false, true), w > h, `iPad ${w} x ${h}`);
    assert.equal(L.runSideBySide(w, h, true, true), w > h, `iPad ${w} x ${h}, classroom`);
  }
});

test('app.json: iPad is on and can share the screen with other apps; both ways up, as on iPhone', () => {
  const app = JSON.parse(src('app.json')).expo;
  assert.equal(app.ios.supportsTablet, true);
  assert.ok(!app.ios.requireFullScreen, 'Split View and resized windows stay available');
  assert.ok(!app.ios.isTabletOnly);
  assert.equal(app.orientation, 'default');
});

test('the kit: IS_PAD goes by the device; Column is a plain view on an iPhone', () => {
  const kit = code('src/ui/Kit.tsx');
  assert.match(kit, /export const IS_PAD = Platform\.OS === 'ios' && Platform\.isPad;/);
  assert.match(kit, /export const DEVICE = IS_PAD \? 'iPad' : 'phone';/);
  assert.match(kit, /return <View style=\{\[IS_PAD && styles\.column, fill && styles\.fill, style\]\}>\{children\}<\/View>;/);
  assert.match(kit, /\n  column: \{ width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' \},\n  fill: \{ flex: 1 \},/);
  // Nothing else in the app decides by itself what an iPad is.
  const files = ['App.tsx', ...readdirSync(`${ROOT}src`, { recursive: true }).filter((f) => /\.tsx?$/.test(f)).map((f) => `src/${f}`)];
  for (const f of files) if (f !== 'src/ui/Kit.tsx') assert.ok(!/Platform\.isPad/.test(code(f)), f);
});

test('the tab screens, the first-launch screens, the sheets and the upgrade screen sit in the column', () => {
  assert.match(code('App.tsx'), /<Column fill>\{body\}<\/Column>/);
  assert.match(code('src/screens/Welcome.tsx'), /<Column fill>\s*\{page < PAGES\.length \? <ValuePage [^\n]* \/> : <TryIt [^\n]* \/>\}\s*<\/Column>/);
  // The tab bar runs edge to edge; its tabs are in the column.
  const tabs = code('src/ui/TabBar.tsx');
  assert.match(tabs, /accessibilityRole="tabbar">\s*(\{\}\s*)?<Column style=\{styles\.tabs\}>\s*\{TABS\.map\(/);
  assert.match(tabs, /\n  bar: \{ borderTopWidth: StyleSheet\.hairlineWidth, paddingTop: space\.s \},\n  tabs: \{ flexDirection: 'row' \},/);
  // A sheet's content.
  assert.match(code('src/ui/Kit.tsx'), /<ScrollView contentContainerStyle=\{\[\{ padding: space\.l, paddingBottom: 48 \}, IS_PAD && styles\.column\]\} keyboardShouldPersistTaps="handled">/);
  // The upgrade screen: the scrolling part, and the pinned bar with the button and the legal lines.
  const pay = code('src/screens/Paywall.tsx');
  assert.match(pay, /<ScrollView contentContainerStyle=\{\[styles\.scroll, IS_PAD && styles\.column\]\}>/);
  assert.match(pay, /<View style=\{\[styles\.legal, \{[^\n]*\}\]\}>\s*<Column style=\{styles\.legalColumn\}>/);
  assert.match(pay, /Privacy Policy\s*<\/Text>\s*<\/View>\s*<\/Column>\s*<\/View>/);
  assert.match(pay, /\n  legal: \{ borderTopWidth: StyleSheet\.hairlineWidth, paddingTop: space\.m, paddingBottom: space\.xl \},\n  legalColumn: \{ paddingHorizontal: space\.xl, gap: 6 \},/);
  // A view given the column style directly has padding, never a side margin (width 100% plus a margin overflows).
  assert.match(pay, /\n  scroll: \{ paddingHorizontal: space\.xl, paddingTop: space\.xl, paddingBottom: space\.xl \},/);
});

test('the Timer tab, the first-launch scene and the running timer take their sizes from src/layout.ts', () => {
  assert.match(code('src/screens/TimerHome.tsx'), /const dial = dialSize\(width, height, IS_PAD\);/);
  assert.equal((code('src/screens/Welcome.tsx').match(/const size = Math\.min\(columnWidth\(width, IS_PAD\) - 64, height \* 0\.42, 340\);/g) ?? []).length, 2);
  const run = code('src/screens/Run.tsx');
  assert.match(run, /const landscape = runSideBySide\(width, height, classroom, IS_PAD\);/);
  // The running timer is not in the column: the scene is as big as the window allows.
  assert.ok(!/<Column/.test(run));
  assert.match(run, /const sceneSize = landscape\s*\? Math\.min\(height - insets\.top - insets\.bottom - \(classroom \? 72 : 88\), width \* 0\.5\)\s*: Math\.min\(width - 40, height \* \(settings\.showDigits \? 0\.5 : 0\.58\)\);/);
});

test('every Modal can turn with the device', () => {
  const files = ['App.tsx', ...readdirSync(`${ROOT}src`, { recursive: true }).filter((f) => /\.tsx$/.test(f)).map((f) => `src/${f}`)];
  let modals = 0;
  for (const f of files) {
    for (const m of code(f).matchAll(/<Modal\b[\s\S]*?>\n/g)) {
      modals += 1;
      assert.match(m[0], /supportedOrientations=\{\['portrait', 'landscape'\]\}/, f);
    }
  }
  assert.equal(modals, 3, 'the sheet, the bottom sheet and the upgrade screen');
});

test('wording: iPad on an iPad, and no ring switch or turning the device for it', () => {
  const set = code('src/screens/Settings.tsx');
  assert.match(set, /Everything stays on this \{DEVICE\}\./);
  assert.match(set, /\{IS_PAD\s*\? 'Tap a sound to hear it\. While Visual Timer is open, the end sound plays even with the iPad on silent, unless you turn this off\. With the iPad locked or another app open, the end comes as a notification instead, which needs notifications allowed for Visual Timer and follows silent mode\.'/);
  assert.match(set, /\{IS_PAD\s*\? 'Classroom mode shows the scene and the time as big as they go\. Stand the iPad on its side at the front of the room\.'\s*: 'Classroom mode turns the phone on its side and shows the scene and the time as big as they go\. Lean the phone on something at the front of the room\.'\}/);
  const wel = code('src/screens/Welcome.tsx');
  assert.match(wel, /`Next, allow notifications so you hear the end even with the \$\{DEVICE\} locked or another app open\.`/);
  assert.match(wel, /`Watch the color go\. You can put the \$\{DEVICE\} down\.`/);
  // Every on-screen line that says "phone" has an iPad form: it is in an IS_PAD choice, or it uses DEVICE.
  const files = ['App.tsx', ...readdirSync(`${ROOT}src`, { recursive: true }).filter((f) => /\.tsx$/.test(f)).map((f) => `src/${f}`)];
  for (const f of files) {
    for (const line of code(f).split('\n')) {
      if (!/\bphone\b/.test(line) || /^\s*(import|export const DEVICE)/.test(line)) continue;
      assert.match(line, /^\s*: '/, `${f}: ${line.trim().slice(0, 80)}`);
    }
  }
  // The copy rules hold for the new lines.
  for (const f of ['src/screens/Settings.tsx', 'src/screens/Welcome.tsx', 'src/ui/Kit.tsx', 'src/layout.ts']) assert.ok(!/\u2014/.test(src(f)), f);
});
