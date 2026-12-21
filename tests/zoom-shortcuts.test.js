// Pure-logic tests for src/zoom-shortcuts.js — run with `node --test tests/`.
// The repo has no test framework installed, so these use Node's built-in
// runner only (zero dependencies; `npm test` remains a no-op placeholder).
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  attachZoomShortcuts,
  attachZoomShortcutsGlobally,
  nextZoomLevel,
  ZOOM_CONTENTS_TYPES,
} = require("../src/zoom-shortcuts");

const keyDown = (key, mods) => ({
  type: "keyDown",
  key,
  control: !!mods.control,
  meta: !!mods.meta,
  shift: !!mods.shift,
  alt: !!mods.alt,
});

test("nextZoomLevel: zoom in/out/reset for Linux/Windows (Ctrl)", () => {
  assert.equal(nextZoomLevel(keyDown("=", { control: true }), 0, "linux"), 0.5);
  assert.equal(nextZoomLevel(keyDown("+", { control: true }), 1, "win32"), 1.5);
  assert.equal(nextZoomLevel(keyDown("-", { control: true }), 0, "linux"), -0.5);
  // Layouts that report Ctrl+- as "_" or keypad "Subtract" still zoom out.
  assert.equal(nextZoomLevel(keyDown("_", { control: true }), 0, "linux"), -0.5);
  assert.equal(
    nextZoomLevel(keyDown("Subtract", { control: true }), 0, "win32"),
    -0.5
  );
  assert.equal(nextZoomLevel(keyDown("Add", { control: true }), 0, "linux"), 0.5);
  assert.equal(nextZoomLevel(keyDown("0", { control: true }), 2, "linux"), 0);
});

test("nextZoomLevel: macOS uses Cmd (meta), not Ctrl", () => {
  assert.equal(nextZoomLevel(keyDown("=", { meta: true }), 0, "darwin"), 0.5);
  assert.equal(
    nextZoomLevel(keyDown("=", { control: true }), 0, "darwin"),
    null
  );
  assert.equal(
    nextZoomLevel(keyDown("-", { meta: true, control: true }), 0, "darwin"),
    -0.5
  );
});

test("nextZoomLevel: clamps at the level bounds", () => {
  assert.equal(nextZoomLevel(keyDown("=", { control: true }), 4, "linux"), 4);
  assert.equal(nextZoomLevel(keyDown("-", { control: true }), -3, "linux"), -3);
});

test("nextZoomLevel: ignores non-zoom input", () => {
  assert.equal(nextZoomLevel(keyDown("=", {}), 0, "linux"), null);
  assert.equal(
    nextZoomLevel(keyDown("x", { control: true }), 0, "linux"),
    null
  );
  assert.equal(
    nextZoomLevel({ ...keyDown("-", { control: true }), type: "keyUp" }, 0, "linux"),
    null
  );
  // Alt-modified (AltGr layouts) must not zoom.
  assert.equal(
    nextZoomLevel(keyDown("-", { control: true, alt: true }), 0, "linux"),
    null
  );
});

test("attachZoomShortcuts: applies and preventDefaults zoom keys only", () => {
  let level = 0;
  const events = [];
  const contents = {
    getZoomLevel: () => level,
    setZoomLevel: (v) => {
      level = v;
    },
    on: (name, listener) => {
      assert.equal(name, "before-input-event");
      events.push(listener);
    },
  };
  attachZoomShortcuts(contents, "linux");
  assert.equal(events.length, 1);
  const listener = events[0];

  let prevented = false;
  listener({ preventDefault: () => (prevented = true) }, keyDown("-", { control: true }));
  assert.equal(prevented, true);
  assert.equal(level, -0.5);

  prevented = false;
  listener({ preventDefault: () => (prevented = true) }, keyDown("x", { control: true }));
  assert.equal(prevented, false);
  assert.equal(level, -0.5);
});

// Fake app: an EventEmitter standing in for Electron's app object.
const EventEmitter = require("node:events");
const fakeApp = () => new EventEmitter();

// Fake webContents with a configurable getType().
const fakeContents = (type) => {
  let level = 0;
  let handler = null;
  return {
    getType: () => type,
    getZoomLevel: () => level,
    setZoomLevel: (v) => {
      level = v;
    },
    on: (name, listener) => {
      assert.equal(name, "before-input-event");
      handler = listener;
    },
    _press: (key) => {
      // No handler registered -> the app ignored this contents type.
      if (!handler) return { level, prevented: false };
      let prevented = false;
      handler({ preventDefault: () => (prevented = true) }, key);
      return { level, prevented };
    },
  };
};

test("attachZoomShortcutsGlobally: attaches to window, browserView and webview contents", () => {
  const app = fakeApp();
  attachZoomShortcutsGlobally(app, "linux");
  for (const type of ["window", "browserView", "webview"]) {
    const contents = fakeContents(type);
    app.emit("web-contents-created", {}, contents);
    assert.equal(contents._press(keyDown("=", { control: true })).level, 0.5);
  }
});

test("attachZoomShortcutsGlobally: ignores other contents types", () => {
  const app = fakeApp();
  attachZoomShortcutsGlobally(app, "linux");
  for (const type of ["backgroundPage", "serviceWorker", "remote", "browserView-ish"]) {
    const contents = fakeContents(type);
    app.emit("web-contents-created", {}, contents);
    // No before-input-event handler was registered, so zoom does nothing.
    contents._press(keyDown("=", { control: true }));
    assert.equal(contents.getZoomLevel(), 0);
  }
});

test("ZOOM_CONTENTS_TYPES is exactly the attach list", () => {
  assert.deepEqual(ZOOM_CONTENTS_TYPES, ["window", "browserView", "webview"]);
});
