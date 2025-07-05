const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  // ── Layout Controls ──
  changeLayout: (layout) => ipcRenderer.send("change-layout", layout),
  maximizeView: (viewKey) => ipcRenderer.send("maximize-view", viewKey),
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
  // ── About Modal ──
  getAppInfo: () => ipcRenderer.invoke("get-app-info"),
  openExternal: (url) => ipcRenderer.invoke("open-external", url),
});
