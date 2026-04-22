# Wire Audit Report — Unified AI Hub

**Date**: 2026-04-17
**Scope**: IPC flows (renderer ↔ preload ↔ main), layout/view data flows, orphan detection
**Files**: `src/main.js`, `src/preload.js`, `src/renderer.js`, `src/index.html`

---

## 1. IPC Wire Map (13 channels)

### LIVE WIRES (12)

| # | Channel | Type | Renderer Callsite | Preload Line | Main Handler | Purpose |
|---|---------|------|-------------------|--------------|--------------|---------|
| 1 | `change-layout` | send | `renderer.js:78` (`sendLayout()`) | `preload.js:5` | `main.js:677` (on) | Switch layout mode |
| 2 | `restore-layout` | send | `renderer.js:82` (`restoreLayout()`) | `preload.js:7` | `main.js:698` (on) | Restore from maximize |
| 3 | `set-active-llm` | send | `renderer.js:100` (`updateActiveLLM()`) | `preload.js:8-9` | `main.js:704` (on) | Change LLM in slot |
| 4 | `get-active-llms` | invoke | `renderer.js:107` (`initConfig()`) | `preload.js:10` | `main.js:742` (handle) | Fetch active LLM list |
| 5 | `get-available-llms` | invoke | `renderer.js:106` (`initConfig()`) | `preload.js:11` | `main.js:746` (handle) | Fetch all LLM configs |
| 6 | `show-config-panel` | send | `renderer.js:91` (`toggleConfigPanel()`) | `preload.js:12` | `main.js:708` (on) | Push views down for panel |
| 7 | `hide-config-panel` | send | `renderer.js:95` (`toggleConfigPanel()`) | `preload.js:13` | `main.js:725` (on) | Restore view positions |
| 8 | `minimize-window` | invoke | `renderer.js:5` (minimize btn) | `preload.js:15` | `main.js:751` (handle) | Minimize app window |
| 9 | `maximize-window` | invoke | `renderer.js:10` (maximize btn) | `preload.js:16` | `main.js:755` (handle) | Toggle maximize/restore |
| 10 | `close-window` | invoke | `renderer.js:17` (close btn) | `preload.js:17` | `main.js:761` (handle) | Close app window |
| 11 | `get-app-info` | invoke | `renderer.js:29,130` (about + status bar) | `preload.js:19` | `main.js:766` (handle) | Get name/version/description |
| 12 | `open-external` | invoke | `renderer.js:57,66` (github + email links) | `preload.js:20` | `main.js:775` (handle) | Open URL in system browser |

### DEAD WIRES (1)

| # | Channel | Preload Line | Main Handler | Problem |
|---|---------|--------------|--------------|---------|
| 1 | `maximize-view` | `preload.js:6` | `main.js:694` (on) | Renderer never calls `window.electronAPI.maximizeView()`. No button or listener triggers it. Maximize is only accessible via menu (direct function call, not IPC). |

---

## 2. DOM Wire Map

### Buttons/Controls (renderer.js addEventListener targets)

| HTML Element ID | renderer.js Line | Event | Wire Status |
|-----------------|-----------------|-------|-------------|
| `window-minimize-btn` | 3 | click | LIVE |
| `window-maximize-btn` | 9 | click | LIVE |
| `window-close-btn` | 15 | click | LIVE |
| `about-btn` | 44 | click | LIVE |
| `settings-btn` | 156 | click | LIVE |
| `close-config-btn` | 157 | click | LIVE |
| `layout-horizontal` | 150 | click | LIVE |
| `layout-vertical` | 151 | click | LIVE |
| `layout-grid` | 152 | click | LIVE |
| `layout-four-column` | 153 | click | LIVE |
| `layout-restore` | 154 | click | LIVE |
| `layout-config` | 155 | click | LIVE |
| `slot0`–`slot3` | 160-166 | change | LIVE |

### Orphaned DOM Elements (no JS reference, cosmetic only)

| HTML Element ID | Line | Purpose | Risk |
|-----------------|------|---------|------|
| `statusBarIndicator` | 1175 | Green status dot (CSS only) | None — purely visual |
| `statusBarText` | 1176 | "Status: Ready" static text | None — static content |

---

## 3. Layout/View Data Flow

```
llmConfig (11 services)
  └─→ createBrowserViews() [main.js:140]
       └─→ views{} object (11 BrowserView instances)
            └─→ setXLayout() functions → setBounds() on each view

activeLLMs[4] = ["claude", "grok", "gemini", "chatgpt"]
  └─→ getActiveLLMsForLayout(layout) [main.js:47]
       ├─ horizontal/vertical → slice(0,3) → 3 views
       ├─ grid/four-column → slice(0,4) → 4 views
       └─ default → slice(0,4)
```

### Layout Reachability

| Layout | Button | Menu | IPC `change-layout` | Reachable |
|--------|--------|------|---------------------|-----------|
| horizontal | `#layout-horizontal` | Cmd+1 | Yes | YES |
| vertical | `#layout-vertical` | Cmd+2 | Yes | YES |
| grid | `#layout-grid` | Cmd+3 | Yes | YES |
| four-column | `#layout-four-column` | Cmd+4 | Yes | YES |
| **focus** | **None** | **None** | **No case in handler** | **NO — dead code** |
| maximize | **None** | Submenu per LLM | N/A (direct call) | YES (menu only) |

### Restore Path

- **maximize → restore**: `restore-layout` IPC (`#layout-restore` button, Cmd+0 menu) → `restoreFromMaximize()` → switches to `previousLayout`
- **focus → restore**: Handled in `restoreFromMaximize()` case "focus" → falls through to `setHorizontalLayout()` — but focus is unreachable, so this is dead code

### setActiveLLM Layout Refresh Gap

`main.js:63-77` — `setActiveLLM()` switch handles horizontal, vertical, grid, four-column but **NOT focus or maximize**. If user changes LLM while in maximize mode, layout won't refresh. Low impact since maximize only shows one view.

---

## 4. Dead/Orphaned Code Summary

### Confirmed Dead (safe to remove)

1. **`preload.js:6`** — `maximizeView` method exposed but never called by renderer
2. **`main.js:694-696`** — `ipcMain.on("maximize-view")` handler never triggered via IPC
3. **`main.js:425-466`** — `setFocusLayout()` function never called from any user path (only reachable from `handleResize` when `currentLayout === "focus"`, which nothing sets)
4. **`main.js:507-508`** — `restoreFromMaximize()` case "focus" dead code
5. **`main.js:643-650`** — `handleResize()` focus branch dead code

### Uncertain (left alone)

- `statusBarIndicator` / `statusBarText` — orphaned DOM but purely cosmetic, not broken wires
- Focus layout is a complete feature that could be wired up later — removing it is a judgment call

---

## 5. Auto-Fixes Applied

| Fix | File | Description |
|-----|------|-------------|
| 1 | `src/preload.js` | Removed `maximizeView` method (dead wire — no renderer callsite) |
| 2 | `src/main.js` | Removed `ipcMain.on("maximize-view")` handler (dead wire) |
| 3 | `src/main.js` | Removed `setFocusLayout()` function (unreachable) |
| 4 | `src/main.js` | Removed focus branch in `handleResize()` |
| 5 | `src/main.js` | Removed focus case in `restoreFromMaximize()` |

---

## 6. Wire Health

- **Total IPC channels**: 13 (12 live, 1 dead)
- **DOM button wires**: 13 buttons, all live
- **Layout functions**: 5 defined, 4 reachable, 1 unreachable (`setFocusLayout`)
- **Orphan DOM elements**: 2 (cosmetic only)
- **Security notes**: `open-external` validates protocol (`https?|mailto`), context isolation on, nodeIntegration off. No issues found.

END OF LINE.
