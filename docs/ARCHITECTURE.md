# Architecture

## System Overview

Unified AI Hub is an Electron desktop application that loads multiple AI web services in isolated BrowserView instances within a single frameless, transparent window. The app has no runtime dependencies beyond Electron itself, no bundler, and no compilation step.

## Architecture Diagram

```
┌── Frameless Transparent Window (frame: false, transparent: true) ──────────┐
│                                                                             │
│  ┌── App Container (rounded corners, gradient bg) ────────────────────────┐ │
│  │                                                                        │ │
│  │  ┌── Titlebar (48px, draggable, ambient gradient mesh) ──────────────┐ │ │
│  │  │  [Logo] [Title]    [Layout Btns] [Config]   [?] [-] [□] [X]      │ │ │
│  │  └───────────────────────────────────────────────────────────────────┘ │ │
│  │                                                                        │ │
│  │  ┌── Config Panel (hidden by default, 160px, absolute positioned) ──┐ │ │
│  │  │  [Position 1 ▼] [Position 2 ▼] [Position 3 ▼] [Position 4 ▼]    │ │ │
│  │  └──────────────────────────────────────────────────────────────────┘ │ │
│  │                                                                        │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
│                                                                             │
│  ┌── BrowserView: claude ──┐ ┌── BrowserView: grok ──┐ ┌── BrowserView ──┐ │
│  │  persist:claude          │ │  persist:grok          │ │  persist:gemini  │ │
│  │  https://claude.ai/      │ │  https://grok.x.ai/    │ │  gemini.google   │ │
│  │  (isolated session)      │ │  (isolated session)     │ │  (isolated)      │ │
│  └──────────────────────────┘ └────────────────────────┘ └─────────────────┘ │
│                                                                             │
│  + 8 more BrowserViews (chatgpt, meta, openrouter, together, perplexity,   │
│    mistral, deepseek, moonshot) -- positioned off-screen when not active    │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Process Architecture

### Main Process (`src/main.js`, ~716 lines)

The single main process file handles everything:

- Creates the frameless transparent BrowserWindow (1920x1080 default, 960x600 min)
- Creates 11 BrowserView instances (one per AI service) at startup
- Manages the layout engine (6 layout modes)
- Handles all IPC messages from the renderer
- Builds the application menu with keyboard shortcuts
- Handles window resize, maximize, fullscreen events
- Injects custom scrollbar CSS into each BrowserView
- Sets up context menus with force paste functionality

### Renderer Process (`src/index.html`)

A single HTML file containing:

- The complete Dark Neo Glass CSS design token system (70+ CSS custom properties)
- Titlebar with drag handle, layout buttons, model selector, window controls
- Config panel for selecting which AI appears in each position
- About modal with app info pulled from package.json
- Inline JavaScript for UI interactions, all IPC calls go through `window.electronAPI`

### Preload Script (`src/preload.js`, 20 lines)

Minimal bridge using `contextBridge.exposeInMainWorld()` to expose safe IPC methods. The renderer can only call the methods defined here -- no direct `ipcRenderer` access.

## Key Design Decisions

### BrowserView over WebView

BrowserView was chosen because it offers better performance, stronger process isolation, and more precise layout control via `setBounds()`. Each BrowserView is a separate Chromium renderer process.

### All Views Created at Startup

All 11 BrowserViews are created when the app launches. Inactive views are positioned off-screen at `{x: -9999, y: -9999, width: 0, height: 0}` rather than destroyed. This preserves session state and avoids URL reload latency when switching models.

### Frameless Transparent Window

The window uses `frame: false` and `transparent: true` with a custom CSS titlebar. On Linux, Chromium flags `enable-transparent-visuals` and `disable-gpu-compositing` are set before `app.ready`, with a 300ms startup delay for compositor initialization.

### No Bundler or Framework

Plain HTML/CSS/JS. No webpack, Vite, React, or TypeScript. The entire UI is in `src/index.html` with inline styles and scripts. This keeps the build simple and the dependency count at zero runtime deps.

### Session Isolation via Partitions

Each AI service uses `persist:<service-key>` as its partition name. This gives each service its own cookie jar, localStorage, and IndexedDB, preventing cross-service data leakage and enabling simultaneous logins.

## Data Flow

```
User clicks layout button
  → index.html: sendLayout('grid')
    → preload.js: ipcRenderer.send('change-layout', 'grid')
      → main.js: ipcMain.on('change-layout') handler
        → setGridLayout()
          → views[key].setBounds({...}) for each active view
          → Hidden views moved to (-9999, -9999)

User selects AI from dropdown
  → index.html: updateActiveLLM(0, 'deepseek')
    → preload.js: ipcRenderer.send('set-active-llm', {position: 0, llmKey: 'deepseek'})
      → main.js: setActiveLLM(0, 'deepseek')
        → activeLLMs[0] = 'deepseek'
        → Re-apply current layout with updated view assignments
```

## Layout Coordinate System

The layout engine uses a fixed coordinate system:

```
Window bounds
├── BODY_PAD (16px) ── transparent frame gap
├── CTRL_BAR_H (48px) ── titlebar height
├── VIEW_TOP (64px) ── BODY_PAD + CTRL_BAR_H, where BrowserViews start
├── VIEW_PAD (8px) ── side float gap
└── VIEW_BOTTOM_PAD (0px) ── flush bottom
```

All six layout functions calculate view bounds from these constants and `mainWindow.getContentBounds()`. The `handleResize()` function re-applies the current layout on any window geometry change (resize, maximize, fullscreen).

## Dependencies

| Dependency         | Version  | Role                                                   |
| ------------------ | -------- | ------------------------------------------------------ |
| `electron`         | ^27.3.11 | Runtime framework (devDependency)                      |
| `electron-builder` | ^24.13.3 | Build tool for creating distributables (devDependency) |

No runtime dependencies. No npm packages are bundled with the app.

## File Map

```
src/main.js       Main process: window, views, layouts, IPC, menus (716 lines)
src/preload.js    contextBridge: 13 exposed methods (20 lines)
src/index.html    UI: titlebar, config panel, about modal, CSS tokens (983 lines)
package.json      Build config (electron-builder), npm scripts, metadata
```

## Security Boundaries

- Main window: `nodeIntegration: false`, `contextIsolation: true`, `sandbox: false` (needed for preload)
- BrowserViews: `contextIsolation: false` (each is a third-party website), `nodeIntegration: false`, `webSecurity: true`
- `open-external` IPC handler validates URLs against `^(https?|mailto):` before calling `shell.openExternal()`
- `experimentalFeatures` is explicitly NOT set -- it breaks contextBridge IPC on Linux
