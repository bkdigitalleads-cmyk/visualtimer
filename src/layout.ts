/**
 * Layout on iPad (1.0.2).
 *
 * On an iPhone, upright or on its side, the app uses the whole screen, as it
 * always has. On an iPad the tab screens, the first-launch screens and the
 * inside of each sheet are one column, at most CONTENT_MAX_WIDTH wide and
 * centered, so a row never stretches the whole width of the tablet. The
 * running timer is not in the column: it has always sized the scene from the
 * window, so on an iPad the scene is simply as big as the screen allows.
 *
 * The rule goes by the device, not by the window's width, because an iPhone
 * on its side is wider than the column and must not change.
 * tests/layout.test.mjs checks both halves.
 */
export const CONTENT_MAX_WIDTH = 640;

/** How wide the column is in a window this wide. */
export function columnWidth(windowWidth: number, isPad: boolean): number {
  const w = Math.max(0, windowWidth);
  return isPad ? Math.min(w, CONTENT_MAX_WIDTH) : w;
}

/**
 * The dial on the Timer tab. On an iPhone: as before 1.0.2 (the window less
 * its margins, 320 at most, and short enough to leave room for the rows
 * under it). On an iPad it may grow to 420 inside the column.
 */
export function dialSize(windowWidth: number, windowHeight: number, isPad: boolean): number {
  return Math.min(columnWidth(windowWidth, isPad) - 56, isPad ? 420 : 320, Math.max(220, windowHeight - 470));
}

/**
 * Whether the running timer lays out side by side (scene left, time right).
 * An iPhone in classroom mode is turned on its side by the app, so it lays
 * out that way at once. An iPad cannot be turned by an app that shares the
 * screen with others, so there the layout follows the way it is held.
 */
export function runSideBySide(windowWidth: number, windowHeight: number, classroom: boolean, isPad: boolean): boolean {
  return windowWidth > windowHeight || (classroom && !isPad);
}
