const { contextBridge, ipcRenderer } = require("electron");
const { detectWindowChrome } = require("./window-chrome");

contextBridge.exposeInMainWorld("electronAPI", {
  // ── Window Chrome (see src/window-chrome.js) ──
  // Preload is loaded unbundled straight from src/, so process.env is intact
  // here and the detection can run in-process.
  windowChrome: detectWindowChrome(process.platform, process.env),
  platform: process.platform,
  // ── Layout Controls ──
  changeLayout: (layout) => ipcRenderer.send("change-layout", layout),
  restoreLayout: () => ipcRenderer.send("restore-layout"),
  setActiveLLM: (position, llmKey) =>
    ipcRenderer.send("set-active-llm", { position, llmKey }),
  getActiveLLMs: () => ipcRenderer.invoke("get-active-llms"),
  getAvailableLLMs: () => ipcRenderer.invoke("get-available-llms"),
  showConfigPanel: () => ipcRenderer.send("show-config-panel"),
  hideConfigPanel: () => ipcRenderer.send("hide-config-panel"),
  // ── Window Controls (Dark Neo Glass) ──
  minimizeWindow: () => ipcRenderer.invoke("minimize-window"),
  maximizeWindow: () => ipcRenderer.invoke("maximize-window"),
  closeWindow: () => ipcRenderer.invoke("close-window"),
  // ── App-Drawn Resize (see src/window-resize.js) ──
  getWindowBounds: () => ipcRenderer.invoke("get-window-bounds"),
  setWindowBounds: (bounds) => ipcRenderer.invoke("set-window-bounds", bounds),
  // ── About Modal ──
  getAppInfo: () => ipcRenderer.invoke("get-app-info"),
  openExternal: (url) => ipcRenderer.invoke("open-external", url),
});
