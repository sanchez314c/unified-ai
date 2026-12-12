// ── Window Chrome (see src/window-chrome.js) ──
// Compositor chrome (Hyprland): the window IS the panel — drop the transparent
// margin and the app-drawn shadow so the compositor's own edge shows instead.
if (window.electronAPI?.windowChrome === "compositor") {
  document.documentElement.classList.add("compositor-chrome");
}

// ── Window Controls ──
document
  .getElementById("window-minimize-btn")
  ?.addEventListener("click", () => {
    if (window.electronAPI?.minimizeWindow)
      window.electronAPI.minimizeWindow();
  });
document
  .getElementById("window-maximize-btn")
  ?.addEventListener("click", () => {
    if (window.electronAPI?.maximizeWindow)
      window.electronAPI.maximizeWindow();
  });
document
  .getElementById("window-close-btn")
  ?.addEventListener("click", () => {
    if (window.electronAPI?.closeWindow) window.electronAPI.closeWindow();
    else window.close();
  });

// ── About Modal ──
const aboutOverlay = document.getElementById("aboutOverlay");
const aboutCloseBtn = document.getElementById("aboutCloseBtn");
const aboutGithub = document.getElementById("aboutGithub");
const aboutEmail = document.getElementById("aboutEmail");

async function openAboutModal() {
  if (window.electronAPI?.getAppInfo) {
    const info = await window.electronAPI.getAppInfo();
    document.getElementById("aboutName").textContent = info.name;
    document.getElementById("aboutVersion").textContent =
      "v" + info.version;
    document.getElementById("aboutDescription").textContent =
      info.description;
  }
  aboutOverlay.classList.add("active");
}

function closeAboutModal() {
  aboutOverlay.classList.remove("active");
}

document
  .getElementById("about-btn")
  ?.addEventListener("click", openAboutModal);
aboutCloseBtn?.addEventListener("click", closeAboutModal);
aboutOverlay?.addEventListener("click", (e) => {
  if (e.target === aboutOverlay) closeAboutModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && aboutOverlay.classList.contains("active"))
    closeAboutModal();
});

aboutGithub?.addEventListener("click", (e) => {
  e.preventDefault();
  if (window.electronAPI?.openExternal) {
    window.electronAPI.openExternal(
      "https://github.com/sanchez314c/unified-ai",
    );
  }
});

aboutEmail?.addEventListener("click", (e) => {
  e.preventDefault();
  if (window.electronAPI?.openExternal) {
    window.electronAPI.openExternal(
      "mailto:software@jasonpaulmichaels.co",
    );
  }
});

// ── Layout & Config ──
let availableLLMs = [];
let activeLLMs = [];

function sendLayout(layout) {
  window.electronAPI.changeLayout(layout);
}

function restoreLayout() {
  window.electronAPI.restoreLayout();
}

function toggleConfigPanel() {
  const panel = document.getElementById("configPanel");
  if (!panel) return;

  if (panel.style.display === "none" || panel.style.display === "") {
    panel.style.display = "block";
    window.electronAPI.showConfigPanel();
    initConfig();
  } else {
    panel.style.display = "none";
    window.electronAPI.hideConfigPanel();
  }
}

function updateActiveLLM(position, llmKey) {
  window.electronAPI.setActiveLLM(position, llmKey);
  activeLLMs[position] = llmKey;
  updateStatusBarCount();
}

async function initConfig() {
  availableLLMs = await window.electronAPI.getAvailableLLMs();
  activeLLMs = await window.electronAPI.getActiveLLMs();
  populateConfigSlots();
}

function populateConfigSlots() {
  for (let i = 0; i < 4; i++) {
    const select = document.getElementById(`slot${i}`);
    select.innerHTML = "";
    availableLLMs.forEach((llm) => {
      const option = document.createElement("option");
      option.value = llm.key;
      option.textContent = llm.name;
      if (activeLLMs[i] === llm.key) {
        option.selected = true;
      }
      select.appendChild(option);
    });
  }
}

// ── Status Bar ──
async function initStatusBar() {
  if (window.electronAPI?.getAppInfo) {
    const info = await window.electronAPI.getAppInfo();
    const versionEl = document.getElementById("statusBarVersion");
    if (versionEl) versionEl.textContent = "v" + info.version;
  }
  updateStatusBarCount();
}

function updateStatusBarCount() {
  const itemsEl = document.getElementById("statusBarItems");
  if (itemsEl) {
    const count = activeLLMs.length;
    itemsEl.textContent =
      count + " active model" + (count !== 1 ? "s" : "");
  }
}

window.addEventListener("DOMContentLoaded", async () => {
  await initConfig();
  await initStatusBar();

  document.getElementById("layout-horizontal")?.addEventListener("click", () => sendLayout("horizontal"));
  document.getElementById("layout-vertical")?.addEventListener("click", () => sendLayout("vertical"));
  document.getElementById("layout-grid")?.addEventListener("click", () => sendLayout("grid"));
  document.getElementById("layout-four-column")?.addEventListener("click", () => sendLayout("four-column"));
  document.getElementById("layout-restore")?.addEventListener("click", () => restoreLayout());
  document.getElementById("layout-config")?.addEventListener("click", () => toggleConfigPanel());
  document.getElementById("settings-btn")?.addEventListener("click", () => toggleConfigPanel());
  document.getElementById("close-config-btn")?.addEventListener("click", () => toggleConfigPanel());

  for (let i = 0; i < 4; i++) {
    const sel = document.getElementById(`slot${i}`);
    if (sel) {
      sel.addEventListener("change", function () {
        updateActiveLLM(i, this.value);
      });
    }
  }
});

// ── App-Drawn Resize Handles (see src/window-resize.js) ──
// Where the app draws its own shadow (app chrome on Linux/Windows) the real
// window edge sits in the transparent margin, so the system resize border is
// off and these grab strips on the visible panel edge do the resizing.
// Compositor chrome (Hyprland) and macOS keep the system resize.
(function initResizeHandles() {
  const api = window.electronAPI;
  if (
    !api ||
    !window.WindowResize ||
    api.windowChrome !== "app" ||
    (api.platform !== "linux" && api.platform !== "win32")
  ) {
    return;
  }

  const { RESIZE_EDGES, resizedBounds } = window.WindowResize;

  // Must match body padding (the shadow margin) in index.html.
  const PANEL_INSET = 40;
  const EDGE = 8;
  const CORNER = 18;
  // Must match minWidth/minHeight on the BrowserWindow in main.js.
  const MIN_SIZE = { width: 960, height: 600 };

  const CURSORS = {
    top: "ns-resize",
    bottom: "ns-resize",
    left: "ew-resize",
    right: "ew-resize",
    "top-left": "nwse-resize",
    "bottom-right": "nwse-resize",
    "top-right": "nesw-resize",
    "bottom-left": "nesw-resize",
  };

  function placement(edge) {
    const near = PANEL_INSET - EDGE / 2;
    const cornerNear = PANEL_INSET - CORNER / 2;
    switch (edge) {
      case "top":
        return {
          top: near,
          left: PANEL_INSET + CORNER / 2,
          right: PANEL_INSET + CORNER / 2,
          height: EDGE,
        };
      case "bottom":
        return {
          bottom: near,
          left: PANEL_INSET + CORNER / 2,
          right: PANEL_INSET + CORNER / 2,
          height: EDGE,
        };
      case "left":
        return {
          left: near,
          top: PANEL_INSET + CORNER / 2,
          bottom: PANEL_INSET + CORNER / 2,
          width: EDGE,
        };
      case "right":
        return {
          right: near,
          top: PANEL_INSET + CORNER / 2,
          bottom: PANEL_INSET + CORNER / 2,
          width: EDGE,
        };
      case "top-left":
        return { top: cornerNear, left: cornerNear, width: CORNER, height: CORNER };
      case "top-right":
        return { top: cornerNear, right: cornerNear, width: CORNER, height: CORNER };
      case "bottom-left":
        return { bottom: cornerNear, left: cornerNear, width: CORNER, height: CORNER };
      case "bottom-right":
        return { bottom: cornerNear, right: cornerNear, width: CORNER, height: CORNER };
    }
  }

  let drag = null;

  function onPointerDown(edge) {
    return (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      const state = {
        edge,
        startX: event.screenX,
        startY: event.screenY,
        start: null,
        frame: null,
        lastX: event.screenX,
        lastY: event.screenY,
      };
      drag = state;
      api.getWindowBounds().then((bounds) => {
        if (drag === state) state.start = bounds;
      });
    };
  }

  function onPointerMove(event) {
    const state = drag;
    if (!state) return;
    state.lastX = event.screenX;
    state.lastY = event.screenY;
    if (state.frame !== null || !state.start) return;
    state.frame = requestAnimationFrame(() => {
      state.frame = null;
      if (!state.start) return;
      const next = resizedBounds(
        state.start,
        state.edge,
        state.lastX - state.startX,
        state.lastY - state.startY,
        MIN_SIZE
      );
      api.setWindowBounds(next);
    });
  }

  function onPointerUp(event) {
    const state = drag;
    if (state && state.frame !== null) cancelAnimationFrame(state.frame);
    drag = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  RESIZE_EDGES.forEach((edge) => {
    const handle = document.createElement("div");
    handle.dataset.resizeEdge = edge;
    handle.addEventListener("pointerdown", onPointerDown(edge));
    handle.addEventListener("pointermove", onPointerMove);
    handle.addEventListener("pointerup", onPointerUp);
    handle.addEventListener("pointercancel", onPointerUp);
    handle.style.position = "fixed";
    handle.style.zIndex = "2147483647";
    handle.style.cursor = CURSORS[edge];
    // Placement values come back as numbers; the CSSOM needs explicit units.
    for (const [prop, value] of Object.entries(placement(edge))) {
      handle.style[prop] = `${value}px`;
    }
    handle.style.setProperty("-webkit-app-region", "no-drag");
    document.body.appendChild(handle);
  });
})();
