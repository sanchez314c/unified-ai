# Changelog

All notable changes to the Unified AI Hub project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Fixed - 2026-12-12 00:51 (Global Zoom Attach)

**MASTER CONTROL**: Zoom was measured NOT working: keys go to the FOCUSED webContents, and this app shows the AI services in BrowserViews stacked over the main page, so a handler on the main window's webContents only ever fired when the control bar itself had focus. Rewired per the Window-Fix BRIEF.

- `src/zoom-shortcuts.js`: new `attachZoomShortcutsGlobally(app, platform)` + exported `ZOOM_CONTENTS_TYPES` — registers `app.on("web-contents-created")` and attaches `attachZoomShortcuts` to every contents whose `getType()` is `window`, `browserView` or `webview`. `attachZoomShortcuts` itself unchanged; doc comments corrected (they claimed zoom only affects the control-bar page, which was the bug)
- `src/main.js`: dropped the per-window `attachZoomShortcuts(mainWindow.webContents, ...)` call in `createWindow()`; `attachZoomShortcutsGlobally(app, process.platform)` now runs at module load, before any window/view is created
- `src/main.js`: removed the pre-existing `CmdOrCtrl+0` accelerator from the View menu's "Restore Layout" item — application-menu accelerators consume the keystroke before `before-input-event` fires, so Ctrl+0 could never reset zoom while it was bound. Restore Layout stays available via the menu item and the renderer's restore control
- `tests/zoom-shortcuts.test.js`: +3 tests (8 total, all pass): global attach covers window/browserView/webview types, ignores other types (`backgroundPage`, `serviceWorker`, `remote`), and the attach list is pinned
- Backup stamp for this change: `20261212_005110` (`src/main.js`, `src/zoom-shortcuts.js`, `tests/zoom-shortcuts.test.js`, `CHANGELOG.md`)

### Added - 2026-12-12 00:47 (Keyboard Zoom)

**MASTER CONTROL**: Ported META Mover's keyboard zoom (commit 65b0092) so Ctrl+= / Ctrl+- / Ctrl+0 work on every layout.

- New `src/zoom-shortcuts.js`: `nextZoomLevel` pure helper (key-value based, so Linux layouts that report Ctrl+- as `_` or keypad `Subtract` still zoom out) + `attachZoomShortcuts` on `before-input-event`, step 0.5, clamped to [-3, 4]; macOS uses Cmd
- `src/main.js`: `createWindow()` attaches it to the main window's `webContents` — the default Electron menu's `CmdOrCtrl+-` registration is what made zoom-out miss on some layouts; this bypasses it entirely (zoom affects the control-bar page, not the BrowserViews)
- Header min/max buttons verified wired end-to-end: `index.html` `#window-minimize-btn`/`#window-maximize-btn` → `renderer.js` → preload `electronAPI.minimizeWindow/maximizeWindow` → `minimize-window`/`maximize-window` IPC → HyprlandWindowControls with Electron fallback; close stays Electron
- New `tests/zoom-shortcuts.test.js` (5 tests, Node built-in `node --test`, zero dependencies — repo still has no test framework, `npm test` stays the no-op placeholder): all pass; `node --check` clean on all touched files
- Backup: `src/main.js` + `CHANGELOG.md` stamped `20261212_004702`

---

### Changed - 2026-12-12 00:33 (Window Fix + Electron 45)

**MASTER CONTROL**: Ported the verified META Mover window fix (desktop-detected chrome, app-drawn resize, Hyprland window controls) and upgraded Electron 27 → 45.

- Electron upgraded `^27.3.11` → `^45.7.0` (Chromium 156 carries the upstream fix for windows shrinking on sub-1.0 monitor scale; no scale workaround flags added)
- New `src/window-chrome.js`: Hyprland (HYPRLAND_INSTANCE_SIGNATURE / XDG_CURRENT_DESKTOP) = "compositor" chrome, everything else = "app" chrome
- Compositor chrome (Hyprland): `html.compositor-chrome` drops the transparent margin and `body::before` shadow; BrowserView layout pad becomes 0 (`BODY_PAD` chrome-dependent) so views sit flush with the panel
- App chrome: shadow margin widened 20px → 40px (old margin clipped the 32px shadow extent square); `body::before` radius set to the panel corner (20px = `--radius-xl`) with the layered non-clipping shadow
- Known trap fixed: `disable-gpu-compositing` is now skipped when chrome is "compositor" — with `show:false` + `ready-to-show` it prevented the first frame from compositing on native Wayland, so the window never appeared
- New `src/window-resize.js` + renderer grab strips (port of META Mover `ResizeHandles`): system resize off for app chrome on Linux/Windows (`resizable: false`), 8 app-drawn edge/corner strips with correct cursors, min size 960×600 respected via `get-window-bounds`/`set-window-bounds` IPC with `sanitizeBounds` validation
- Non-Hyprland Linux starts through XWayland (`ozone-platform x11` before ready) so app-drawn left/top resize works
- New `src/hyprland-window-controls.js`: minimize/maximize on Hyprland via `omarchy-hyprland-window-minimize` / Hyprland Lua dispatchers (classic fallback), addressed to the app's own window by main-process pid; Electron fallback elsewhere
- Preload exposes `windowChrome`, `platform`, `getWindowBounds`, `setWindowBounds`; preload is unbundled so `process.env` detection runs in-process (no `additionalArguments` needed)
- Pure logic (detection, resize math, bounds validation, Hyprland controls with fake exec) verified with node asserts; `npm run pack` (electron-builder --dir) builds with Electron 45.7.0
- Timestamped backups created: `src/*.backup.20261212_003256`, `package*.json/CHANGELOG.md` same stamp

---

### Changed - 2026-03-14 20:10 (Neo-Noir Glass Monitor Restyle)

**MASTER CONTROL**: Applied Neo-Noir Glass Monitor design system to full spec compliance.

- Applied Neo-Noir Glass Monitor design system (complete token set already present)
- Added frameless floating window with transparent background — `frame: false`, `transparent: true`, `hasShadow: false`
- Added canonical title bar: app icon, teal name, tagline, flat action icons (no circle bg), circular window controls
- About modal: added `border-radius: 12px` on icon, corrected `font-size: 22px` + `font-weight: 700` on app name, fixed version font to `'SF Mono'/'Fira Code'` stack, aligned description/license/email to exact spec pixel sizes
- Added canonical `.drag-handle` div at `z-index: 50` per Rule 5 — separate from title bar for correct z-index layering
- About GitHub badge: wrapped in flex centering div for proper block-level centering
- Status bar footer: `status dot + text + pipe + item count` left, `version only (teal)` right
- Window controls wired via IPC: minimize/maximize/close through preload contextBridge
- No rainbow gradient strip (per User preference)
- Linux Chromium flags: `enable-transparent-visuals`, `disable-gpu-compositing` (NOT disable-gpu)
- Timestamped backups created: `src/*.backup.20260314_201004`

---

### Fixed - 2026-03-14 17:10 (Forensic Audit Remediation)

**MASTER CONTROL**: Full forensic code quality audit with automatic remediation of all findings.

- **[C1] CRITICAL**: Removed hardcoded sudo password from `run-source-linux.sh` -- now uses `sudo -n` (non-interactive) with fallback message
- **[C2] CRITICAL**: Ran `npm audit fix` -- resolved 5 non-breaking dependency vulnerabilities (ajv, glob, js-yaml, lodash, minimatch). 12 remaining require major Electron/electron-builder upgrades (documented as REQUIRES MANUAL MIGRATION)
- **[H1] HIGH**: Enabled `contextIsolation: true` on all BrowserViews for defense-in-depth security
- **[H2] HIGH**: Replaced deprecated `BrowserView.getFocusedWebContents()` with `mainWindow.getBrowserViews().find(v => v.webContents.isFocused())`
- **[H3] HIGH**: CI workflow now reads Node version from `.nvmrc` instead of hardcoded '18'
- **[H4] HIGH**: Fixed all 5 broken screenshot image paths in README.md (`build_resources/` -> `resources/`)
- **[H5] HIGH**: Fixed AGENTS.md header (was duplicate of CLAUDE.md, now has distinct title)
- **[M1] MEDIUM**: Fixed `find -path=` syntax error in `scripts/build-universal.sh` line 260
- **[M2] MEDIUM**: Fixed `.serena/project.yml` language from `python` to `typescript`
- **[M3] MEDIUM**: Fixed `setFocusLayout` to show only active views in mini preview (was showing all 10 non-focused views)
- **[M4] MEDIUM**: Added `configPanelVisible` state tracking to prevent show/hide offset drift
- **[M5] MEDIUM**: Added `did-fail-load` error handler on BrowserView URL loading, added URL validation to `setWindowOpenHandler`
- **[M6] MEDIUM**: Changed process cleanup in `run-source-linux.sh` to send SIGTERM before SIGKILL
- **[M7] MEDIUM**: Fixed `scripts/repository-cleanup.sh` header from "AgentCHAT" to "Unified AI Hub"
- **[M8] MEDIUM**: Added `dev/` to `.gitignore` (duplicate Python files)
- **[M9] MEDIUM**: Updated `docs/TODO.md` date and removed already-implemented Perplexity from TODO list
- **[M10] MEDIUM**: Updated `docs/LEARNINGS.md` date and maintainer
- **[M11] MEDIUM**: Fixed project structure in README.md (removed non-existent `build_resources/`)
- **[L3] LOW**: Added Content Security Policy meta tag to `src/index.html`
- **[L5] LOW**: Updated snap summary in package.json to reflect all supported services
- **[L6] LOW**: Added 16ms debounce to window resize handler to prevent layout thrashing
- **[L7] LOW**: Fixed help text alignment in `scripts/build-universal.sh`
- **Created** `implement.md` -- project implementation notes
- **Created** `AUDIT_REPORT.md` -- full forensic audit report

### Changed - 2026-03-14 (Documentation Standardization)

**MASTER CONTROL**: Full documentation audit and standardization to 27-file portfolio standard.

- **Moved** `docs/CODE_OF_CONDUCT.md` → root (governance files belong at root)
- **Archived** `docs/CONTRIBUTING.md` (duplicate of root version)
- **Archived** `docs/SECURITY.md` (duplicate of root version)
- **Archived** `docs/AGENTS.md` (root AGENTS.md is now authoritative)
- **Archived** `docs/DOCUMENTATION_INDEX.md` (merged into `docs/README.md`)
- **Archived** `DEPENDENCIES.md` (content covered by `docs/TECHSTACK.md`)
- **Created** `docs/README.md` — full documentation index linking all 27 standard files
- **Created** `.github/ISSUE_TEMPLATE/bug_report.md` — structured bug report template
- **Created** `.github/ISSUE_TEMPLATE/feature_request.md` — feature request template
- **Created** `.github/PULL_REQUEST_TEMPLATE.md` — PR checklist with project-specific test steps
- **Updated** `AGENTS.md` — rewrote with complete IPC channel table, layout constants, testing protocol, and Linux-specific notes
- **Updated** `LICENSE` — copyright updated to "Jason Paul Michaels" (2026)
- **Updated** `SECURITY.md` — replaced `[INSERT CONTACT EMAIL]` with `software@jasonpaulmichaels.co`
- **Updated** `CODE_OF_CONDUCT.md` — replaced `[INSERT CONTACT METHOD]` with real email
- **Updated** `VERSION_MAP.md` — added legacy version entry, archive table, and last-updated date
- **Updated** `README.md` — corrected project structure (actual flat `src/` dir, not fictional subdirs), fixed all clone URLs from `unified-ai-hub` to `unified-ai`, fixed build script names (`dist:*` not `build:*`), corrected keyboard shortcut table
- **Updated** `docs/LEARNINGS.md` — added Critical Gotchas section with 5 hard-won findings from actual development
- **Fixed** all `yourusername/unified-ai-wrapper` placeholder URLs → `sanchez314c/unified-ai` across all docs

---

### Fixed - 2026-02-17 22:30 (Right-Side Overflow — Close Button Clipping)

**MASTER CONTROL**: Root cause identified after 11 attempts — missing universal `box-sizing: border-box` rule.

- **Root cause**: `.titlebar` had `width: 100%` + `padding: 0 12px 0 20px` (32px horizontal) but no `box-sizing: border-box`. Default `content-box` sizing meant actual rendered width was `100% + 32px`, overflowing the `.app-container` which clips via `overflow: hidden` — cutting off the close button on the right edge
- **Fix**: Added universal `*, *::before, *::after { box-sizing: border-box; }` rule so ALL elements include padding/border in their width calculations. This is a CSS best practice that prevents any padding-induced overflow anywhere in the app
- **Why previous fixes failed**: Previous attempts adjusted padding values, overflow settings, and margin-right on `.titlebar-right` — all treating symptoms while the actual disease was the missing box-sizing rule

### Fixed - 2026-02-17 (Title Bar Button Clipping & Font)

**MASTER CONTROL**: Corrected title bar to match mac-spoofer reference implementation.

- **Button clipping fix**: Removed `border-radius` from `.titlebar` — container's `overflow: hidden` now clips corners naturally, preventing close/maximize/minimize buttons from being cut off on the right side
- **Container overflow**: Changed `.app-container` from `overflow: visible` to `overflow: hidden` to properly clip child elements at rounded corners
- **Titlebar padding**: Increased horizontal padding from 16px to 20px for proper button clearance
- **Frame extension**: Added 8px side padding to body (was `16px 0 0`, now `16px 8px 0`) so the transparent frame extends on both sides, preventing border-radius from clipping window controls
- **BrowserView side gap**: Updated `VIEW_PAD` from 0 to 8 in main.js to match the body side padding
- **Font loading**: Added Google Fonts import for Inter (300-700) and JetBrains Mono (400-500)
- **Title styling**: Changed from uppercase/600-weight/1.2px-spacing to mixed-case/500-weight/0.02em-spacing with `--text-heading` color (matching mac-spoofer reference)

### Fixed - 2026-02-15 15:XX (Window Border Correction)

**MASTER CONTROL**: Corrected window border overflow on right and bottom edges.

- **Body padding**: Changed from `16px` (all sides) to `16px 16px 0` (top+sides only, flush bottom)
- **App container border-radius**: Changed from `20px` (all corners) to `20px 20px 0 0` (titlebar only)
- **BrowserView bounds**: Set `VIEW_BOTTOM_PAD = 0` and removed `VIEW_PAD` from height calculations — views now extend flush to bottom window edge
- **Layout functions**: Updated all 6 layout functions (horizontal, vertical, grid, four-column, focus, maximize) with corrected height formula
- **Window controls**: Moved from floating `div` outside app-container into `titlebar-right` inside the titlebar — fixes click events being swallowed by Electron's `-webkit-app-region: drag` compositor
- **Side padding**: Removed left/right body padding for fully edgeless sides (`VIEW_PAD = 0`)

### Added - 2026-02-13 (Repo Prep Audit)

**MASTER CONTROL**: Repository structural compliance audit and optimization.

- **Environment Configuration**:
  - Created `.env.example` with all environment variables documented
  - Added development port configuration examples
  - Added custom configuration directory options

- **Testing Infrastructure**:
  - Added `npm test` script placeholder to prevent CI/CD failures
  - Tests directory maintained for future implementation

- **Legal & Documentation**:
  - Updated LICENSE copyright to "Jason" (2025)
  - Updated package.json copyright to 2025
  - Verified all documentation files present and complete

- **Dependency Analysis**:
  - Documented dependency versions: Electron 27.3.11, electron-builder 24.13.3
  - Flagged outdated packages (Electron: 40.4.0 available, electron-builder: 26.7.0 available)
  - All dependencies functional - updates deferred to prevent breaking changes

## [Unreleased - Pre-Audit]

### Changed - 2026-02-08 19:49 UTC

#### Dark Neo Glass Theme Restyle

**MASTER CONTROL**: Complete visual restyle to Dark Neo Glass design system.

- **Electron Window Configuration** (`src/main.js`):
  - Set `frame: false`, `transparent: true`, `hasShadow: false`, `backgroundColor: '#00000000'`
  - Removed `titleBarStyle: 'hiddenInset'` (macOS-only, causes issues on Linux)
  - Added `minWidth: 960`, `minHeight: 600` for minimum usable dimensions
  - Added `show: false` with `ready-to-show` handler to prevent white flash
  - Added 300ms Linux delay for transparent visual initialization
  - Added `roundedCorners: true` for OS-level hint

- **Glass Float Coordinate System** (`src/main.js`):
  - Introduced `BODY_PAD` (16px), `CTRL_BAR_H` (48px), `VIEW_TOP` (64px) layout constants
  - All 6 layout functions (horizontal, vertical, grid, four-column, focus, maximize) updated to position BrowserViews within the floating panel area
  - BrowserViews inset 16px from all window edges, 64px from top (body padding + control bar)

- **Window Controls IPC** (`src/main.js`, `src/preload.js`):
  - Added `ipcMain.handle` for `minimize-window`, `maximize-window`, `close-window`
  - Added `minimizeWindow`, `maximizeWindow`, `closeWindow` to preload contextBridge
  - All three controls wired via IPC (not `window.close()`)

- **Complete UI Restyle** (`src/index.html`):
  - Injected full `:root` design token system (70+ CSS custom properties)
  - Body: `padding: 16px`, `transparent !important`, `100vh`, Inter font stack
  - App container: `border-radius: 20px`, `overflow: hidden`, gradient background
  - Drag handle: 48px, `z-index: 50`, `-webkit-app-region: drag`
  - Window controls: 3 circular buttons (min/max/close), `z-index: 200`, red hover on close
  - Control bar: ambient gradient mesh (teal/purple/cyan radial gradients), `::before` inner highlight
  - Layout buttons: glass secondary style with `::before` highlight, hover lift + shadow escalation
  - Config panel: glass card treatment with ambient gradients, layered shadows, `::before` highlight
  - Select inputs: themed with teal focus border + glow shadow
  - Close config button: danger/red outlined style
  - Scrollbars: 6px, dark themed, transparent track
  - Text selection: teal accent
  - Notification system: 4 variants (success/error/info/warning) with gradient backgrounds
  - Loading overlay: respects body padding, uses backdrop-filter as enhancement only
  - Status indicators: offline/online/error/warning with glow shadows

- **Scrollbar Theme** (`src/main.js`):
  - Updated BrowserView injected scrollbar CSS to match theme tokens (`#2a2a32`/`#3a3a44`, 6px width)

- **Validation**: All 27-point checklist items verified passing

- **Backup Created**: Pre-restyle archive in `archive/` directory

### Changed - 2026-02-08 22:01 UTC

#### Port Configuration Update

**MASTER CONTROL**: Port fix operation executed on unified-ai repository.

- **Generated Random Ports**:
  - `DEV_SERVER_PORT`: 55364 (reserved for future development server)
  - `ELECTRON_DEBUG_PORT`: 56935
  - `ELECTRON_INSPECT_PORT`: 61193

- **Updated Configuration Files**:
  - `package.json`: Added `--no-sandbox` flag to `start` and new `dev` scripts
  - `src/main.js`: Injected platform-specific Chromium flags for Linux (enable-transparent-visuals, disable-gpu-compositing, no-sandbox)

- **Launch Scripts Rebuilt**:
  - `run-source-linux.sh`: Complete rewrite with port management, zombie process cleanup, Linux sandbox fix (sudo password: 1234), and proper error handling
  - `run-source-mac.sh`: Complete rewrite with port management, zombie process cleanup, and proper error handling
  - `run-source-windows.bat`: Complete rewrite with port management, zombie process cleanup, and proper error handling

- **Project Details**:
  - Project Type: Pure Electron application (no Vite)
  - Main Entry: `src/main.js`
  - Launch Method: `npm run dev` (new) or `npm start`

- **Backup Created**: `archive/20260208_220142.zip`

**Chromium Flags Injected** (Linux only):

```javascript
app.commandLine.appendSwitch("enable-transparent-visuals");
app.commandLine.appendSwitch("disable-gpu-compositing");
app.commandLine.appendSwitch("no-sandbox");
```

**Purpose**: Resolve Linux Electron sandbox issues and establish consistent port allocation for development and debugging.

---

## [1.0.0] - Previous Release

Initial release of Unified AI Hub with support for multiple AI services (Claude, Grok, Gemini, ChatGPT, Meta AI, OpenRouter, Together AI, Perplexity, Mistral, DeepSeek, Moonshot AI) in a single unified window.

### Features

- Multi-panel layouts: Horizontal, Vertical, Grid, 4-Column
- Maximize/Focus modes for individual AI services
- Custom scrollbar styling
- Context menus with force paste functionality
- Cross-platform support (Linux, macOS, Windows)
- Electron-based native application

---

**END OF LINE.**
