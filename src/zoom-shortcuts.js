/**
 * Keyboard zoom (Ctrl/Cmd + = / - / 0) for every surface of the app.
 *
 * Electron's default menu registers zoom-out as CmdOrCtrl+-, which misses on
 * Linux keyboard layouts that report the key differently, so zoom-in worked
 * but zoom-out did not. Handling before-input-event by key value works on
 * every layout and platform. Ported from META Mover's ZoomShortcuts.
 *
 * Keys go to the FOCUSED webContents. This app shows the AI services in
 * BrowserViews stacked over the main page, so attaching only to the main
 * window's webContents never fires while a view has focus (measured). The
 * global hook below covers every surface instead.
 */
"use strict";

const ZOOM_STEP = 0.5;
const ZOOM_MIN_LEVEL = -3;
const ZOOM_MAX_LEVEL = 4;

function clampZoomLevel(level) {
  return Math.min(ZOOM_MAX_LEVEL, Math.max(ZOOM_MIN_LEVEL, level));
}

/**
 * Returns the new zoom level for a zoom shortcut, or null when the input is
 * not one. `input` is the before-input-event payload; `platform` is
 * process.platform ("darwin" uses Cmd instead of Ctrl).
 */
function nextZoomLevel(input, current, platform) {
  if (input.type !== "keyDown" || input.alt) return null;
  const modifier = platform === "darwin" ? input.meta : input.control;
  if (!modifier) return null;
  switch (input.key) {
    case "-":
    case "_":
    case "Subtract":
      return clampZoomLevel(current - ZOOM_STEP);
    case "=":
    case "+":
    case "Add":
      return clampZoomLevel(current + ZOOM_STEP);
    case "0":
      return 0;
    default:
      return null;
  }
}

/**
 * Attaches zoom handling to one webContents in the main process. Called
 * directly only for special cases; prefer attachZoomShortcutsGlobally so
 * BrowserViews/webviews are covered too.
 */
function attachZoomShortcuts(contents, platform) {
  contents.on("before-input-event", (event, input) => {
    const next = nextZoomLevel(input, contents.getZoomLevel(), platform);
    if (next === null) return;
    event.preventDefault();
    contents.setZoomLevel(next);
  });
}

// webContents types that can own keyboard focus and therefore need the zoom
// handler: the main window's page, BrowserViews, and <webview> tags.
const ZOOM_CONTENTS_TYPES = ["window", "browserView", "webview"];

/**
 * Attaches zoom handling to every webContents the app ever creates —
 * main window pages AND BrowserViews/webviews — via the
 * app.on("web-contents-created") hook. Must be registered before the first
 * window/view is created (module load time is fine; the hook also catches
 * contents created before app ready). Whatever surface has focus receives
 * the key, so every surface gets the handler.
 */
function attachZoomShortcutsGlobally(app, platform) {
  app.on("web-contents-created", (_event, contents) => {
    if (ZOOM_CONTENTS_TYPES.includes(contents.getType())) {
      attachZoomShortcuts(contents, platform);
    }
  });
}

module.exports = {
  attachZoomShortcuts,
  attachZoomShortcutsGlobally,
  nextZoomLevel,
  ZOOM_CONTENTS_TYPES,
};
