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

let mainWindow;
let views = {};
let currentLayout = "horizontal";
let previousLayout = "horizontal";
let configPanelVisible = false;

// ── Glass Float Layout Constants ──
const BODY_PAD = 16; // Float gap between window edge and app container
const CTRL_BAR_H = 48; // Control bar height
const STATUS_BAR_H = 28; // Status bar footer height
const VIEW_TOP = BODY_PAD + CTRL_BAR_H; // 64 — where BrowserViews start vertically
const VIEW_BOTTOM_PAD = BODY_PAD + STATUS_BAR_H; // 44 — account for status bar + bottom body padding
const VIEW_PAD = BODY_PAD; // Side float gap — matches body padding for corner clearance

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
    hasShadow: false, // NO OS shadow — CSS handles depth
    resizable: true,
    roundedCorners: true,
    ...(isMac ? { titleBarStyle: "hiddenInset" } : {}),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webviewTag: true,
      partition: "persist:main",
      preload: path.join(__dirname, "preload.js"),
      sandbox: false,
      // NEVER set experimentalFeatures: true — it BREAKS contextBridge IPC on Linux
    },
    show: false,
    title: "Unified AI Hub",
    icon: path.join(__dirname, "..", "resources", "icons", "icon.png"),
  });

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
      const allowed = /^https?:/i;
      if (allowed.test(url)) {
        return { action: "allow" };
      }
      return { action: "deny" };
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

function setFocusLayout(focused = "claude") {
  const bounds = mainWindow.getContentBounds();
  const availWidth = bounds.width - 2 * VIEW_PAD;
  const availHeight = bounds.height - VIEW_TOP - VIEW_BOTTOM_PAD;
  const miniHeight = 100;
  const mainHeight = availHeight - miniHeight;

  // Hide all first
  Object.values(views).forEach((view) => {
    view.setBounds({ x: -9999, y: -9999, width: 0, height: 0 });
  });

  // Show focused one large
  views[focused].setBounds({
    x: VIEW_PAD,
    y: VIEW_TOP,
    width: availWidth,
    height: mainHeight,
  });

  // Show only other active views as mini previews at bottom
  const otherActive = activeLLMs.filter((key) => key !== focused);
  if (otherActive.length > 0) {
    const miniWidth = Math.floor(availWidth / otherActive.length);
    otherActive.forEach((key, index) => {
      if (views[key]) {
        views[key].setBounds({
          x: VIEW_PAD + index * miniWidth,
          y: VIEW_TOP + mainHeight,
          width:
            index === otherActive.length - 1
              ? availWidth - miniWidth * index
              : miniWidth,
          height: miniHeight,
        });
      }
    });
  }

  currentLayout = "focus";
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
    case "focus":
      setHorizontalLayout();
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
          accelerator: "CmdOrCtrl+0",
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
  else if (currentLayout === "focus") {
    const focusedView = Object.keys(views).find((key) => {
      const b = views[key].getBounds();
      return (
        b.x === VIEW_PAD && b.y === VIEW_TOP && b.width > 0 && b.height > 200
      );
    });
    if (focusedView) setFocusLayout(focusedView);
  } else if (currentLayout === "maximize") {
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

ipcMain.on("maximize-view", (event, viewKey) => {
  setMaximizeLayout(viewKey);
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
  const configPanelHeight = 160;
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
  const configPanelHeight = 160;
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
  return activeLLMs;
});

ipcMain.handle("get-available-llms", () => {
  return getAvailableLLMs();
});

// ── Window Control IPC Handlers (Dark Neo Glass) ──
ipcMain.handle("minimize-window", async () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.handle("maximize-window", async () => {
  if (mainWindow) {
    mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
  }
});

ipcMain.handle("close-window", async () => {
  if (mainWindow) mainWindow.close();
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
  app.commandLine.appendSwitch("disable-gpu-compositing"); // NOT --disable-gpu
  app.commandLine.appendSwitch("no-sandbox");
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
