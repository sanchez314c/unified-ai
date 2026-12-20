const {
  app,
  BrowserWindow,
  BrowserView,
  Menu,
  ipcMain,
  clipboard,
  shell,
} = require("electron");
const path = require("path");
const {
  detectWindowChrome,
  usesAppDrawnResize,
  needsX11ForAppResize,
} = require("./window-chrome");
const { sanitizeBounds } = require("./window-resize");
const {
  execFilePort,
  HyprlandWindowControls,
} = require("./hyprland-window-controls");
const {
  attachZoomShortcutsGlobally,
} = require("./zoom-shortcuts");

// Who draws the window edge: Hyprland owns it ("compositor"), everywhere else
// the app draws its own shadow inside a transparent margin ("app").
const windowChrome = detectWindowChrome(process.platform, process.env);

// Hyprland needs the desktop's own commands for minimize/maximize.
const hyprlandControls =
  windowChrome === "compositor"
    ? new HyprlandWindowControls(execFilePort, process.pid)
    : null;

// Keyboard zoom (Ctrl+= / Ctrl+- / Ctrl+0) for EVERY surface: the main page
// and every BrowserView/webview, whatever has focus. Registered at module
// load so it catches all webContents the app later creates.
attachZoomShortcutsGlobally(app, process.platform);

let mainWindow;
let views = {};
let currentLayout = "horizontal";
let previousLayout = "horizontal";
let configPanelVisible = false;

// ── Config Panel ──
const CONFIG_PANEL_HEIGHT = 160;

// ── Glass Float Layout Constants ──
// Float gap — room for the body::before rounded window shadow (Rule 5). Must
// exceed the shadow extent or the window edge clips the halo square.
// Compositor chrome (Hyprland): the window IS the panel — no transparent
// margin, so BrowserViews sit flush with the window edge.
const BODY_PAD = windowChrome === "compositor" ? 0 : 40;
const CTRL_BAR_H = 48; // Control bar height
const STATUS_BAR_H = 28; // Status bar footer height
const VIEW_TOP = BODY_PAD + CTRL_BAR_H; // where BrowserViews start vertically
const VIEW_BOTTOM_PAD = BODY_PAD + STATUS_BAR_H; // status bar + bottom body padding
const VIEW_PAD = BODY_PAD; // Side float gap — matches body padding for corner clearance

// ── Window Size Limits ──
// Must match minWidth/minHeight in the BrowserWindow options below.
const MIN_WINDOW_SIZE = { width: 960, height: 600 };

// Configuration for LLM services
const llmConfig = {
  claude: { url: "https://claude.ai/", name: "Claude" },
  grok: { url: "https://grok.x.ai/", name: "Grok" },
  gemini: { url: "https://gemini.google.com/", name: "Gemini" },
  chatgpt: { url: "https://chatgpt.com/", name: "ChatGPT" },
  meta: { url: "https://meta.ai/", name: "Meta AI" },
  openrouter: { url: "https://openrouter.ai/", name: "OpenRouter" },
  together: { url: "https://together.ai/", name: "Together AI" },
  perplexity: { url: "https://perplexity.ai/", name: "Perplexity" },
  mistral: { url: "https://mistral.ai/", name: "Mistral" },
  deepseek: { url: "https://deepseek.com/", name: "DeepSeek" },
  moonshot: { url: "https://moonshot.ai/", name: "Moonshot AI" },
};

// Active LLMs for each layout position (default to first 4)
let activeLLMs = ["claude", "grok", "gemini", "chatgpt"];

function getActiveLLMsForLayout(layout) {
  switch (layout) {
    case "horizontal":
    case "vertical":
      return activeLLMs.slice(0, 3);
    case "grid":
    case "four-column":
      return activeLLMs.slice(0, 4);
    default:
      return activeLLMs.slice(0, 4);
  }
}

function setActiveLLM(position, llmKey) {
  if (position >= 0 && position < 4 && llmConfig[llmKey]) {
    activeLLMs[position] = llmKey;
    switch (currentLayout) {
      case "horizontal":
        setHorizontalLayout();
        break;
      case "vertical":
        setVerticalLayout();
        break;
      case "grid":
        setGridLayout();
        break;
      case "four-column":
        setFourColumnLayout();
        break;
    }
  }
}

function getAvailableLLMs() {
  return Object.keys(llmConfig).map((key) => ({
    key: key,
    name: llmConfig[key].name,
    url: llmConfig[key].url,
  }));
}

function createWindow() {
  const isMac = process.platform === "darwin";

  mainWindow = new BrowserWindow({
    width: 1920,
    height: 1080,
    minWidth: 960,
    minHeight: 600,
    frame: false, // NO native chrome — CRITICAL
    transparent: true, // Alpha channel enabled
    backgroundColor: "#00000000", // Fully transparent
    hasShadow: false, // NO OS shadow — CSS handles depth (app chrome) or the compositor draws it
    // App-drawn chrome: the system border sits in the transparent margin, so the
    // renderer's own grab strips on the visible edge do the resizing instead.
    // Compositor chrome (Hyprland): the system border is already the visible edge.
    resizable: !usesAppDrawnResize(process.platform, windowChrome),
    roundedCorners: true,
    ...(isMac ? { titleBarStyle: "hiddenInset" } : {}),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webviewTag: false,
      partition: "persist:main",
      preload: path.join(__dirname, "preload.js"),
      sandbox: false,
      // NEVER set experimentalFeatures: true — it BREAKS contextBridge IPC on Linux
    },
    show: false,
    title: "Unified AI Hub",
    icon: path.join(__dirname, "..", "resources", "icons", "icon.png"),
  });

  // Keyboard zoom (Ctrl+= / Ctrl+- / Ctrl+0) is attached globally via
  // app.on("web-contents-created") — see the attachZoomShortcutsGlobally call
  // near the top of this file — because keys go to the FOCUSED webContents:
  // while a BrowserView has focus, a handler on the main window's page never
  // fires.

  // Load the control interface
  mainWindow.loadFile(path.join(__dirname, "index.html"));

  // Create browser views for each AI
  createBrowserViews();

  // Set initial layout
  setHorizontalLayout();

  // Create menu
  createMenu();

  // Add resize listeners
  addResizeListeners();

  // Show when ready to prevent white flash
  mainWindow.once("ready-to-show", () => mainWindow.show());

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function createBrowserViews() {
  Object.keys(llmConfig).forEach((key) => {
    views[key] = new BrowserView({
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        partition: `persist:${key}`,
        webSecurity: true,
        allowRunningInsecureContent: false,
        enableWebSQL: false,
      },
    });
    views[key].webContents.loadURL(llmConfig[key].url);
    views[key].webContents.on(
      "did-fail-load",
      (event, errorCode, errorDescription, validatedURL) => {
        console.error(
          `[${key}] Failed to load ${validatedURL}: ${errorDescription} (${errorCode})`,
        );
      },
    );
    views[key].webContents.setWindowOpenHandler(({ url }) => {
      // Open external links in system browser, never embed in app
      if (typeof url === "string" && /^https?:/i.test(url)) {
        shell.openExternal(url);
      }
      return { action: "deny" };
    });
    // Prevent navigation away from the service URL
    views[key].webContents.on("will-navigate", (event, url) => {
      const serviceUrl = llmConfig[key].url;
      if (!url.startsWith(serviceUrl)) {
        event.preventDefault();
        shell.openExternal(url);
      }
    });
    mainWindow.addBrowserView(views[key]);
  });

  applyCustomScrollbars();
  setupContextMenus();
}

function applyCustomScrollbars() {
  // Dark Neo Glass scrollbar — matches theme tokens
  const scrollbarCSS = `
    ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
    ::-webkit-scrollbar-thumb { background: #2a2a32; border-radius: 3px; }
    ::-webkit-scrollbar-thumb:hover { background: #3a3a44; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-corner { background: transparent; }
  `;

  Object.values(views).forEach((view) => {
    view.webContents.on("dom-ready", () => {
      view.webContents.insertCSS(scrollbarCSS);
    });
    if (view.webContents.getURL() !== "") {
      view.webContents.insertCSS(scrollbarCSS);
    }
  });
}

function setupContextMenus() {
  Object.values(views).forEach((view) => {
    view.webContents.on("context-menu", (e, params) => {
      const { x, y } = params;
      const template = [
        {
          label: "Cut",
          accelerator: "CmdOrCtrl+X",
          click: () => view.webContents.cut(),
        },
        {
          label: "Copy",
          accelerator: "CmdOrCtrl+C",
          click: () => view.webContents.copy(),
        },
        {
          label: "Paste",
          accelerator: "CmdOrCtrl+V",
          click: () => view.webContents.paste(),
        },
        { type: "separator" },
        {
          label: "Select All",
          accelerator: "CmdOrCtrl+A",
          click: () => view.webContents.selectAll(),
        },
        { type: "separator" },
        { label: "Reload", click: () => view.webContents.reload() },
        {
          label: "Force Paste Text",
          click: () => {
            const text = clipboard.readText();
            if (text) {
              view.webContents.executeJavaScript(`
                if (document.activeElement) {
                  const el = document.activeElement;
                  if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                    const start = el.selectionStart;
                    const end = el.selectionEnd;
                    const value = el.value;
                    el.value = value.substring(0, start) + ${JSON.stringify(text)} + value.substring(end);
                    el.selectionStart = el.selectionEnd = start + ${text.length};
                    el.dispatchEvent(new Event('input', { bubbles: true }));
                    el.dispatchEvent(new Event('change', { bubbles: true }));
                  } else if (el.contentEditable === 'true') {
                    document.execCommand('insertText', false, ${JSON.stringify(text)});
                  }
                }
              `);
            }
          },
        },
      ];

      const menu = Menu.buildFromTemplate(template);
      menu.popup({ window: mainWindow, x, y });
    });
  });
}

// ── Layout Functions (Glass Float Coordinate System) ──
// Views flush on all edges, offset only by VIEW_TOP (64px) from top for titlebar.

function setHorizontalLayout() {
  const bounds = mainWindow.getContentBounds();
  const availWidth = bounds.width - 2 * VIEW_PAD;
  const availHeight = bounds.height - VIEW_TOP - VIEW_BOTTOM_PAD;
  const viewWidth = Math.floor(availWidth / 3);
  const activeViews = getActiveLLMsForLayout("horizontal");

  // Hide all views first
  Object.keys(views).forEach((key) => {
    views[key].setBounds({ x: -9999, y: -9999, width: 0, height: 0 });
  });

  if (activeViews[0] && views[activeViews[0]]) {
    views[activeViews[0]].setBounds({
      x: VIEW_PAD,
      y: VIEW_TOP,
      width: viewWidth,
      height: availHeight,
    });
  }

  if (activeViews[1] && views[activeViews[1]]) {
    views[activeViews[1]].setBounds({
      x: VIEW_PAD + viewWidth,
      y: VIEW_TOP,
      width: viewWidth,
      height: availHeight,
    });
  }

  if (activeViews[2] && views[activeViews[2]]) {
    views[activeViews[2]].setBounds({
      x: VIEW_PAD + viewWidth * 2,
      y: VIEW_TOP,
      width: availWidth - viewWidth * 2,
      height: availHeight,
    });
  }

  currentLayout = "horizontal";
}

function setVerticalLayout() {
  const bounds = mainWindow.getContentBounds();
  const availWidth = bounds.width - 2 * VIEW_PAD;
  const availHeight = bounds.height - VIEW_TOP - VIEW_BOTTOM_PAD;
  const viewHeight = Math.floor(availHeight / 3);
  const activeViews = getActiveLLMsForLayout("vertical");

  Object.keys(views).forEach((key) => {
    views[key].setBounds({ x: -9999, y: -9999, width: 0, height: 0 });
  });

  if (activeViews[0] && views[activeViews[0]]) {
    views[activeViews[0]].setBounds({
      x: VIEW_PAD,
      y: VIEW_TOP,
      width: availWidth,
      height: viewHeight,
    });
  }

  if (activeViews[1] && views[activeViews[1]]) {
    views[activeViews[1]].setBounds({
      x: VIEW_PAD,
      y: VIEW_TOP + viewHeight,
      width: availWidth,
      height: viewHeight,
    });
  }

  if (activeViews[2] && views[activeViews[2]]) {
    views[activeViews[2]].setBounds({
      x: VIEW_PAD,
      y: VIEW_TOP + viewHeight * 2,
      width: availWidth,
      height: availHeight - viewHeight * 2,
    });
  }

  currentLayout = "vertical";
}

function setGridLayout() {
  const bounds = mainWindow.getContentBounds();
  const availWidth = bounds.width - 2 * VIEW_PAD;
  const availHeight = bounds.height - VIEW_TOP - VIEW_BOTTOM_PAD;
  const halfWidth = Math.floor(availWidth / 2);
  const halfHeight = Math.floor(availHeight / 2);
  const activeViews = getActiveLLMsForLayout("grid");

  Object.keys(views).forEach((key) => {
    views[key].setBounds({ x: -9999, y: -9999, width: 0, height: 0 });
  });

  if (activeViews[0] && views[activeViews[0]]) {
    views[activeViews[0]].setBounds({
      x: VIEW_PAD,
      y: VIEW_TOP,
      width: halfWidth,
      height: halfHeight,
    });
  }

  if (activeViews[1] && views[activeViews[1]]) {
    views[activeViews[1]].setBounds({
      x: VIEW_PAD + halfWidth,
      y: VIEW_TOP,
      width: availWidth - halfWidth,
      height: halfHeight,
    });
  }

  if (activeViews[2] && views[activeViews[2]]) {
    views[activeViews[2]].setBounds({
      x: VIEW_PAD,
      y: VIEW_TOP + halfHeight,
      width: halfWidth,
      height: availHeight - halfHeight,
    });
  }

  if (activeViews[3] && views[activeViews[3]]) {
    views[activeViews[3]].setBounds({
      x: VIEW_PAD + halfWidth,
      y: VIEW_TOP + halfHeight,
      width: availWidth - halfWidth,
      height: availHeight - halfHeight,
    });
  }

  currentLayout = "grid";
}

function setFourColumnLayout() {
  const bounds = mainWindow.getContentBounds();
  const availWidth = bounds.width - 2 * VIEW_PAD;
  const availHeight = bounds.height - VIEW_TOP - VIEW_BOTTOM_PAD;
  const viewWidth = Math.floor(availWidth / 4);
  const activeViews = getActiveLLMsForLayout("four-column");

  Object.keys(views).forEach((key) => {
    views[key].setBounds({ x: -9999, y: -9999, width: 0, height: 0 });
  });

  activeViews.forEach((key, index) => {
    if (views[key]) {
      views[key].setBounds({
        x: VIEW_PAD + index * viewWidth,
        y: VIEW_TOP,
        width: index === 3 ? availWidth - viewWidth * 3 : viewWidth,
        height: availHeight,
      });
    }
  });

  currentLayout = "four-column";
}

function setMaximizeLayout(focused = "claude") {
  const bounds = mainWindow.getContentBounds();
  const availWidth = bounds.width - 2 * VIEW_PAD;
  const availHeight = bounds.height - VIEW_TOP - VIEW_BOTTOM_PAD;

  if (currentLayout !== "maximize") {
    previousLayout = currentLayout;
  }

  Object.keys(views).forEach((key) => {
    if (key === focused) {
      views[key].setBounds({
        x: VIEW_PAD,
        y: VIEW_TOP,
        width: availWidth,
        height: availHeight,
      });
    } else {
      views[key].setBounds({ x: -9999, y: -9999, width: 0, height: 0 });
    }
  });

  currentLayout = "maximize";
}

function restoreFromMaximize() {
  switch (previousLayout) {
    case "horizontal":
      setHorizontalLayout();
      break;
    case "vertical":
      setVerticalLayout();
      break;
    case "grid":
      setGridLayout();
      break;
    case "four-column":
      setFourColumnLayout();
      break;
    default:
      setHorizontalLayout();
  }
}

function createMenu() {
  const template = [
    {
      label: "UnifiedAI",
      submenu: [
        { role: "about" },
        { type: "separator" },
        { role: "services" },
        { type: "separator" },
        { role: "hide" },
        { role: "hideOthers" },
        { role: "unhide" },
        { type: "separator" },
        { role: "quit" },
      ],
    },
    {
      label: "Edit",
      submenu: [
        { role: "undo" },
        { role: "redo" },
        { type: "separator" },
        { role: "cut" },
        { role: "copy" },
        { role: "paste" },
        { role: "pasteAndMatchStyle" },
        { role: "selectAll" },
        { type: "separator" },
        {
          label: "Force Paste",
          accelerator: "CmdOrCtrl+Shift+V",
          click: () => {
            if (!mainWindow) return;
            const focusedView = mainWindow
              .getBrowserViews()
              .find((v) => v.webContents.isFocused());
            if (focusedView) {
              const text = clipboard.readText();
              if (text) {
                focusedView.webContents.executeJavaScript(`
                  if (document.activeElement) {
                    const el = document.activeElement;
                    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                      el.focus();
                      document.execCommand('selectAll');
                      document.execCommand('insertText', false, ${JSON.stringify(text)});
                    }
                  }
                `);
              }
            }
          },
        },
      ],
    },
    {
      label: "View",
      submenu: [
        {
          label: "Horizontal Layout (3 columns)",
          accelerator: "CmdOrCtrl+1",
          click: () => setHorizontalLayout(),
        },
        {
          label: "Vertical Layout (3 stacked)",
          accelerator: "CmdOrCtrl+2",
          click: () => setVerticalLayout(),
        },
        {
          label: "Grid Layout (2x2)",
          accelerator: "CmdOrCtrl+3",
          click: () => setGridLayout(),
        },
        {
          label: "4-Column Layout",
          accelerator: "CmdOrCtrl+4",
          click: () => setFourColumnLayout(),
        },
        { type: "separator" },
        {
          label: "Maximize",
          submenu: Object.keys(llmConfig).map((key) => ({
            label: `Maximize ${llmConfig[key].name}`,
            click: () => setMaximizeLayout(key),
          })),
        },
        {
          label: "Restore Layout",
          // No accelerator: CmdOrCtrl+0 now resets zoom (the app-menu
          // accelerator would consume the key before the zoom handler in
          // before-input-event ever sees it). Layout restore stays available
          // via this menu item and the renderer's restore-layout control.
          click: () => {
            if (currentLayout === "maximize") {
              restoreFromMaximize();
            }
          },
        },
        { type: "separator" },
        {
          label: "Toggle Fullscreen",
          accelerator: "F11",
          click: () => {
            mainWindow.setFullScreen(!mainWindow.isFullScreen());
          },
        },
        {
          label: "Reload All",
          accelerator: "CmdOrCtrl+R",
          click: () => {
            Object.values(views).forEach((view) => view.webContents.reload());
          },
        },
      ],
    },
    {
      label: "Window",
      submenu: [{ role: "minimize" }, { role: "close" }],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// Handle window resize — re-apply current layout with glass float coordinates
function handleResize() {
  if (currentLayout === "horizontal") setHorizontalLayout();
  else if (currentLayout === "vertical") setVerticalLayout();
  else if (currentLayout === "grid") setGridLayout();
  else if (currentLayout === "four-column") setFourColumnLayout();
  else if (currentLayout === "maximize") {
    const maximizedView = Object.keys(views).find((key) => {
      const b = views[key].getBounds();
      return b.x === VIEW_PAD && b.y === VIEW_TOP && b.width > 0;
    });
    if (maximizedView) setMaximizeLayout(maximizedView);
  }
}

let resizeTimeout = null;
function debouncedResize() {
  if (resizeTimeout) clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(() => handleResize(), 16);
}

function addResizeListeners() {
  if (mainWindow) {
    mainWindow.on("resize", debouncedResize);
    mainWindow.on("maximize", () => handleResize());
    mainWindow.on("unmaximize", () => handleResize());
    mainWindow.on("enter-full-screen", () => handleResize());
    mainWindow.on("leave-full-screen", () => handleResize());
  }
}

// ── IPC Handlers — Layout Controls ──
ipcMain.on("change-layout", (event, layout) => {
  switch (layout) {
    case "horizontal":
      setHorizontalLayout();
      break;
    case "vertical":
      setVerticalLayout();
      break;
    case "grid":
      setGridLayout();
      break;
    case "four-column":
      setFourColumnLayout();
      break;
  }
});

ipcMain.on("restore-layout", (event) => {
  if (currentLayout === "maximize") {
    restoreFromMaximize();
  }
});

ipcMain.on("set-active-llm", (event, data) => {
  setActiveLLM(data.position, data.llmKey);
});

ipcMain.on("show-config-panel", () => {
  if (configPanelVisible) return;
  configPanelVisible = true;
  const configPanelHeight = CONFIG_PANEL_HEIGHT;
  Object.keys(views).forEach((key) => {
    const bounds = views[key].getBounds();
    if (bounds.y > 0) {
      views[key].setBounds({
        x: bounds.x,
        y: bounds.y + configPanelHeight,
        width: bounds.width,
        height: Math.max(0, bounds.height - configPanelHeight),
      });
    }
  });
});

ipcMain.on("hide-config-panel", () => {
  if (!configPanelVisible) return;
  configPanelVisible = false;
  const configPanelHeight = CONFIG_PANEL_HEIGHT;
  Object.keys(views).forEach((key) => {
    const bounds = views[key].getBounds();
    if (bounds.y > configPanelHeight) {
      views[key].setBounds({
        x: bounds.x,
        y: bounds.y - configPanelHeight,
        width: bounds.width,
        height: bounds.height + configPanelHeight,
      });
    }
  });
});

ipcMain.handle("get-active-llms", () => {
  return [...activeLLMs];
});

ipcMain.handle("get-available-llms", () => {
  return getAvailableLLMs();
});

// ── Window Control IPC Handlers (Dark Neo Glass) ──
// On Hyprland, Electron's minimize()/maximize() do nothing, so the buttons go
// through the desktop's own commands addressed to this window; every other
// desktop (or on failure) falls back to Electron.
async function compositorAction(action) {
  if (!hyprlandControls) return false;
  try {
    return await hyprlandControls[action]();
  } catch {
    return false;
  }
}

ipcMain.handle("minimize-window", async () => {
  if (await compositorAction("minimize")) return;
  if (mainWindow) mainWindow.minimize();
});

ipcMain.handle("maximize-window", async () => {
  if (await compositorAction("toggleMaximize")) return;
  if (mainWindow) {
    mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
  }
});

ipcMain.handle("close-window", async () => {
  if (mainWindow) mainWindow.close();
});

// ── App-Drawn Resize IPC (see src/window-resize.js) ──
ipcMain.handle("get-window-bounds", () => {
  if (!mainWindow || mainWindow.isDestroyed()) return null;
  return mainWindow.getBounds();
});

ipcMain.handle("set-window-bounds", (event, value) => {
  const bounds = sanitizeBounds(value, MIN_WINDOW_SIZE);
  if (bounds && mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setBounds(bounds);
  }
});

// ── About Modal IPC Handlers ──
ipcMain.handle("get-app-info", async () => {
  const pkg = require(path.join(__dirname, "..", "package.json"));
  return {
    name: pkg.build?.productName || pkg.name,
    version: pkg.version,
    description: pkg.description,
  };
});

ipcMain.handle("open-external", async (event, url) => {
  // Security: only allow http, https, mailto protocols
  const allowed = /^(https?|mailto):/i;
  if (typeof url === "string" && allowed.test(url)) {
    await shell.openExternal(url);
  }
});

// ── Platform-specific Chromium flags ──
// Must be set BEFORE app.ready
if (process.platform === "linux") {
  app.commandLine.appendSwitch("enable-transparent-visuals");
  // NOT --disable-gpu. Known trap: with show:false + ready-to-show, this switch
  // stops the hidden window from ever compositing a first frame on native
  // Wayland (Hyprland), so ready-to-show never fires and the window never
  // appears. Skip it when the compositor owns the chrome; keep it elsewhere.
  if (windowChrome !== "compositor") {
    app.commandLine.appendSwitch("disable-gpu-compositing");
  }
  app.commandLine.appendSwitch("no-sandbox");
}

// Native Wayland cannot move a window, so left/top app-drawn resize would fail.
// Linux desktops that need app-drawn resize (GNOME, KDE...) run through
// XWayland (X11) instead. Must run before app ready.
if (needsX11ForAppResize(process.platform, process.env)) {
  app.commandLine.appendSwitch("ozone-platform", "x11");
}

// ── App Lifecycle ──
app.whenReady().then(() => {
  if (process.platform === "linux") {
    // 300ms delay for transparent visual initialization on Linux
    setTimeout(createWindow, 300);
  } else {
    createWindow();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (mainWindow === null) {
    createWindow();
  }
});
