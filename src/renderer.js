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
