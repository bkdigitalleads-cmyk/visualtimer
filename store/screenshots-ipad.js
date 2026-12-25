const sharp = require('sharp');
const opentype = require('opentype.js');
const fs = require('fs');
const path = require('path');

// App Store screenshots for iPad (13 inch, 2064x2752), in the same style as
// store/screenshots.js: the app's oat table colour, a caption in Fredoka
// SemiBold drawn as outlines, and under it the whole screen with its own
// rounded corners, or the nine scenes in a grid. No device frames, no
// gradients, no emoji. The captions are the iPhone set's, word for word.
//
// The screens are the app's real 1.0.2 screens at 834x1194 points @2x
// (docs/design/ipad-light, made by capture.js.txt there). The scenes are cut
// from the iPhone renders (docs/design/light); a scene is the same drawing on
// both. Writes store/screenshots/ipad-13/. Run: node screenshots-ipad.js

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'docs/design/ipad-light');
const PHONE = path.join(ROOT, 'docs/design/light');
const FRED = opentype.loadSync(path.join(ROOT, 'assets/fonts/Fredoka-SemiBold.ttf'));
const TABLE = '#F5EFE4';
const INK = '#2B2622';
const EDGE = 'rgba(43,38,34,0.10)';
const WIDTH = 2064;
const HEIGHT = 2752;
/** The screen in points: an 11 inch iPad upright. */
const PT = { w: 834, h: 1194, corner: 22 };

const SHOTS = [
  { file: '22-run-disc', caption: 'A Timer Kids Can See' },
  { grid: ['30-run-rocket', '30-run-caterpillar', '30-run-icepop', '30-run-sunset', '30-run-train', '30-run-candle', '30-run-sand', '30-run-stars', '22-run-disc'], caption: 'Nine Scenes to Choose From' },
  { file: '44-routine-step', caption: 'Routines, Step by Step' },
  { file: '10-home', caption: 'Big Presets and a Dial' },
  { file: '40-saved-pro', caption: 'Saved Timers for Every Day' },
  { file: '46-child-lock', caption: 'Child Lock for Little Hands' },
];

/** Where the scene sits on a portrait iPhone run screen, in points (393x852). */
const SCENE_BOX = { x: 20, y: 214, size: 353 };

/** The caption on one line, as large as fits. */
function captionSvg(text, top, maxSize) {
  const maxW = WIDTH * 0.88;
  let size = maxSize;
  while (FRED.getAdvanceWidth(text, size) > maxW) size -= 2;
  const x = (WIDTH - FRED.getAdvanceWidth(text, size)) / 2;
  // Every caption sits on the same baseline, whatever its size.
  const baseline = top + maxSize;
  return { paths: `<path d="${FRED.getPath(text, x, baseline, size).toPathData(2)}" fill="${INK}"/>`, bottom: baseline + maxSize * 0.3 };
}

async function roundedImage(input, w, h, r) {
  const img = await sharp(input).resize(w, h, { fit: 'fill', kernel: 'lanczos3' }).png().toBuffer();
  const mask = Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${r}" fill="#fff"/></svg>`);
  return sharp(img).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
}

const background = (extra) => Buffer.from(`<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg"><rect width="${WIDTH}" height="${HEIGHT}" fill="${TABLE}"/>${extra}</svg>`);

/** The nine scenes three by three, each cut from a running screen, centred under the caption. */
async function gridShot(shot, cap) {
  const cols = 3;
  const rows = Math.ceil(shot.grid.length / cols);
  const top0 = Math.round(cap.bottom + 110);
  const gap = 56;
  const availH = HEIGHT - top0 - 150;
  const cell = Math.floor(Math.min((WIDTH - 200 - gap * (cols - 1)) / cols, (availH - gap * (rows - 1)) / rows));
  const left0 = Math.round((WIDTH - (cols * cell + (cols - 1) * gap)) / 2);
  const y0 = top0 + Math.round((availH - (rows * cell + (rows - 1) * gap)) / 2);
  const comps = [];
  for (let i = 0; i < shot.grid.length; i++) {
    const src = path.join(PHONE, `${shot.grid[i]}.png`);
    const meta = await sharp(src).metadata();
    const s = meta.width / 393;
    const crop = await sharp(src)
      .extract({ left: Math.round(SCENE_BOX.x * s), top: Math.round(SCENE_BOX.y * s), width: Math.round(SCENE_BOX.size * s), height: Math.round(SCENE_BOX.size * s) })
      .png()
      .toBuffer();
    comps.push({ input: await roundedImage(crop, cell, cell, Math.round(cell * (46 / 300))), left: left0 + (i % cols) * (cell + gap), top: y0 + Math.floor(i / cols) * (cell + gap) });
  }
  return sharp(background(cap.paths)).composite(comps).flatten({ background: TABLE }).removeAlpha().png({ compressionLevel: 9 }).toBuffer();
}

async function one(shot) {
  const cap = captionSvg(shot.caption, 120, 168);
  if (shot.grid) return gridShot(shot, cap);
  // The screen fills the rest: centred, its top under the caption, its foot just inside the edge.
  const top = Math.round(cap.bottom + 90);
  const screenH = HEIGHT - top - 96;
  const screenW = Math.round(screenH * (PT.w / PT.h));
  const left = Math.round((WIDTH - screenW) / 2);
  const r = Math.round(screenW * (PT.corner / PT.w));
  const rounded = await roundedImage(path.join(SRC, `${shot.file}.png`), screenW, screenH, r);
  const edge = `<rect x="${left - 1.5}" y="${top - 1.5}" width="${screenW + 3}" height="${screenH + 3}" rx="${r + 1.5}" fill="${EDGE}"/>`;
  return sharp(background(cap.paths + edge)).composite([{ input: rounded, left, top }]).flatten({ background: TABLE }).removeAlpha().png({ compressionLevel: 9 }).toBuffer();
}

(async () => {
  const dir = path.join(__dirname, 'screenshots', 'ipad-13');
  fs.mkdirSync(dir, { recursive: true });
  for (let i = 0; i < SHOTS.length; i++) {
    const out = path.join(dir, `${i + 1}-${SHOTS[i].caption.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')}.png`);
    fs.writeFileSync(out, await one(SHOTS[i]));
    console.log(path.relative(ROOT, out));
  }
})();
