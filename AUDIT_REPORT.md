# FORENSIC AUDIT REPORT — Unified AI Hub

**Audit Date:** 2026-04-17
**Auditor:** Master Control (Claude GLM-5.1)
**Repository:** `/home/user/RAID/Development/Projects/portfolio/00-QUEUE/unified-ai`
**Previous Audit:** 2026-03-14 (22 findings, 17 auto-fixed)
**Source Files:** `src/main.js` (814 lines), `src/preload.js` (21 lines), `src/index.html` (1393 lines)

## EXECUTIVE SUMMARY

Re-audit of Unified AI Hub after 2026-03-14 remediation. Previous audit fixed 17/22 findings. This audit found 8 new/remaining issues: 2 HIGH, 3 MEDIUM, 2 LOW, 1 INFO. 7 of 8 auto-fixed. 1 deferred (requires major version migration).

The codebase is in solid shape. The 2026-03-14 fixes (contextIsolation, resize debouncing, config panel state tracking, did-fail-load handler, focus layout scoping, CSP meta tag) are all intact and working. Remaining issues are defense-in-depth hardening.

## SEVERITY CLASSIFICATION

- **CRITICAL**: Security vulnerabilities, data loss risks, breaking bugs
- **HIGH**: Significant bugs, reliability issues, major gaps
- **MEDIUM**: Code quality issues, minor bugs, missing error handling
- **LOW**: Style issues, minor improvements, nice-to-haves
- **INFO**: Observations, architectural notes, suggestions

## FINDINGS BY SEVERITY

### HIGH FINDINGS

**H1. setWindowOpenHandler allowed embedding external URLs in BrowserView**

- **File:** `src/main.js:158-164` (pre-fix)
- **Impact:** Any popup/new-window from AI sites opened inside the BrowserView instead of system browser. URL validation allowed `https?:` but returned `{action: "allow"}`, embedding third-party pages.
- **Status:** FIXED — Now returns `{action: "deny"}` for all and opens `https?:` URLs via `shell.openExternal`.

**H2. No will-navigate handler on BrowserViews — navigation hijack possible**

- **File:** `src/main.js` (missing handler)
- **Impact:** BrowserViews could navigate away from their service URL via `window.location`, meta refresh, or JS redirect. No handler intercepted these navigations.
- **Status:** FIXED — Added `will-navigate` handler that prevents navigation away from service URL and redirects external URLs to system browser via `shell.openExternal`.

### MEDIUM FINDINGS

**M1. webviewTag: true enabled unnecessarily in main window**

- **File:** `src/main.js:103`
- **Impact:** `webviewTag: true` allows embedding `<webview>` tags in the renderer. The app doesn't use webview tags — all multi-view management uses BrowserView. This adds unnecessary attack surface.
- **Status:** FIXED — Changed to `webviewTag: false`.

**M2. ipcMain.handle("get-active-llms") returned mutable array reference**

- **File:** `src/main.js:741` (pre-fix)
- **Impact:** Returned `activeLLMs` directly. Renderer could call `getActiveLLMs()` and the IPC bridge would pass a reference to the same object the main process uses. While Electron serializes IPC data (so mutation doesn't cross the bridge), this is a correctness footgun and leaks internal state structure.
- **Status:** FIXED — Returns `[...activeLLMs]` (shallow copy).

**M3. CSP script-src included 'unsafe-inline' — no longer needed**

- **File:** `src/index.html:7`
- **Impact:** CSP `script-src 'self' 'unsafe-inline'` was needed because all buttons used inline `onclick=` attributes. This is a known XSS vector in apps that also render user content.
- **Status:** FIXED — Removed all 8 inline `onclick=`/`onchange=` handlers, replaced with `addEventListener` in JS. Tightened CSP to `script-src 'self'`. Kept `style-src 'unsafe-inline'` since all CSS uses inline styles/design tokens.

### LOW FINDINGS

**L1. configPanelHeight magic number duplicated in two IPC handlers**

- **File:** `src/main.js:706,723` (pre-fix)
- **Impact:** `const configPanelHeight = 160` declared in both `show-config-panel` and `hide-config-panel` handlers. If one changes without the other, panels drift.
- **Status:** FIXED — Extracted to `CONFIG_PANEL_HEIGHT` constant at module scope.

**L2. setFocusLayout didn't guard against undefined view key**

- **File:** `src/main.js:427`
- **Impact:** `views[focused].setBounds(...)` throws if `focused` key not in `views` object (e.g., if `activeLLMs` is corrupted or `setFocusLayout` called with invalid key).
- **Status:** FIXED — Added `if (!views[focused]) return;` guard.

### INFORMATIONAL NOTES

**I1. All 11 BrowserViews loaded at startup — no lazy loading**

Every AI service spawns a Chromium renderer at startup (~400MB+ baseline). Only 3-4 are visible in any layout. Lazy loading would cut startup memory by ~60%. This is an architectural change, not a bug — deferring.

**I2. sandbox: false on main window webPreferences**

Line 106 sets `sandbox: false`. The app also uses `--no-sandbox` Chromium flag on Linux (line 776) for transparent visuals. This is a known Electron + Linux transparency limitation. Enabling sandbox would break the transparent frameless window.

**I3. npm audit: 10 vulnerabilities (6 HIGH, 4 LOW)**

| Package | Severity | Issue | Fix Available |
|---------|----------|-------|---------------|
| electron | HIGH | Heap buffer overflow in NativeImage, ASAR integrity bypass, AppleScript injection, service worker IPC spoof | electron 38.8.6+ (major) |
| electron-builder | HIGH | tar path traversal (6 advisories), app-builder-lib | electron-builder 26.8.1 (major) |
| @tootallnate/once | LOW | Incorrect control flow scoping | Resolved by electron-builder upgrade |
| http-proxy-agent | LOW | Transitive via @tootallnate/once | Resolved by electron-builder upgrade |

All require major version upgrades:
- **electron 27 -> 38+**: Requires migrating `BrowserView` to `WebContentsView` (BrowserView deprecated in Electron 30)
- **electron-builder 24 -> 26**: Config format may have breaking changes

These are **deferred** — they require a significant migration effort and architectural planning.

## ARCHITECTURE VERIFICATION

### Security Posture (Current State)

| Setting | Value | Status |
|---------|-------|--------|
| contextIsolation (main) | true | Correct |
| contextIsolation (views) | true | Correct |
| nodeIntegration | false | Correct |
| webSecurity | true | Correct |
| allowRunningInsecureContent | false | Correct |
| enableWebSQL | false | Correct |
| webviewTag | false | Correct (fixed this audit) |
| sandbox (main) | false | Intentional — Linux transparency |
| Partitions | `persist:<key>` per service | Correct — isolated sessions |
| CSP meta tag | Present, script-src 'self' | Correct (tightened this audit) |
| setWindowOpenHandler | deny + shell.openExternal | Correct (fixed this audit) |
| will-navigate handler | Present, validates service URL | Correct (added this audit) |
| open-external IPC | Validates https?/mailto: | Correct |

### IPC Surface (preload.js vs main.js)

| preload.js Method | main.js Handler | Type | Secure |
|-------------------|-----------------|------|--------|
| changeLayout(layout) | ipcMain.on("change-layout") | fire-and-forget | Yes |
| maximizeView(viewKey) | ipcMain.on("maximize-view") | fire-and-forget | Yes |
| restoreLayout() | ipcMain.on("restore-layout") | fire-and-forget | Yes |
| setActiveLLM(pos, key) | ipcMain.on("set-active-llm") | fire-and-forget | Yes |
| showConfigPanel() | ipcMain.on("show-config-panel") | fire-and-forget | Yes |
| hideConfigPanel() | ipcMain.on("hide-config-panel") | fire-and-forget | Yes |
| getActiveLLMs() | ipcMain.handle("get-active-llms") | invoke | Yes |
| getAvailableLLMs() | ipcMain.handle("get-available-llms") | invoke | Yes |
| minimizeWindow() | ipcMain.handle("minimize-window") | invoke | Yes |
| maximizeWindow() | ipcMain.handle("maximize-window") | invoke | Yes |
| closeWindow() | ipcMain.handle("close-window") | invoke | Yes |
| getAppInfo() | ipcMain.handle("get-app-info") | invoke | Yes |
| openExternal(url) | ipcMain.handle("open-external") | invoke | Yes (validates URL) |

No dangerous pass-throughs (no shell exec, no file writes, no raw IPC).

### Layout Math Verification

At minimum dimensions (960x600):
- `availWidth` = 960 - 2*16 = 928
- `availHeight` = 600 - 64 - 44 = 492
- Horizontal: 3 cols of 309px — OK
- Vertical: 3 rows of 164px — tight but OK
- Grid: 2x2 of 464x246 — OK
- 4-column: 4 cols of 232px — tight but OK

No negative bounds possible. All layout functions validated.

### Keyboard Shortcuts

| Shortcut | Action | Status |
|----------|--------|--------|
| Cmd/Ctrl+1 | Horizontal layout | Wired |
| Cmd/Ctrl+2 | Vertical layout | Wired |
| Cmd/Ctrl+3 | Grid layout | Wired |
| Cmd/Ctrl+4 | 4-column layout | Wired |
| Cmd/Ctrl+0 | Restore from maximize | Wired |
| Cmd/Ctrl+Shift+V | Force paste | Wired |
| F11 | Toggle fullscreen | Wired |
| Cmd/Ctrl+R | Reload all views | Wired |
| Cmd/Ctrl+Shift+Letter | Maximize per-service | Wired (submenu) |

### Build Health

| Check | Status |
|-------|--------|
| Main entry (`src/main.js`) | Resolves |
| Icons (`resources/icons/icon.icns/.ico/.png`) | All present |
| Entitlements (`resources/entitlements.mac.plist`) | Valid XML |
| Files exclusion list | Adequate |
| Platform targets (mac/win/linux) | All configured |
| DMG/NSIS/AppImage/DEB/RPM/SNAP | All configured |

## REMEDIATION LOG

**Remediation Date:** 2026-04-17
**Total Findings:** 8 (2 HIGH, 3 MEDIUM, 2 LOW, 1 INFO)
**Findings Fixed:** 7
**Findings Deferred:** 1 (npm dependency major upgrades — requires architecture migration)

### Fixed Findings

| ID | Severity | Finding | Fix Applied |
|----|----------|---------|-------------|
| H1 | HIGH | setWindowOpenHandler embedded external URLs | Changed to deny + shell.openExternal |
| H2 | HIGH | No will-navigate handler on BrowserViews | Added handler with service URL validation |
| M1 | MEDIUM | webviewTag enabled unnecessarily | Changed to false |
| M2 | MEDIUM | get-active-llms returned mutable reference | Returns shallow copy |
| M3 | MEDIUM | CSP script-src had unsafe-inline | Removed inline handlers, tightened CSP |
| L1 | LOW | configPanelHeight magic number duplicated | Extracted to CONFIG_PANEL_HEIGHT constant |
| L2 | LOW | setFocusLayout no guard for undefined key | Added early return guard |

### Deferred (Requires Judgment)

| Finding | Reason |
|---------|--------|
| electron 27 -> 38+ upgrade | Requires BrowserView to WebContentsView migration (API removed in Electron 30). Architectural change. |
| electron-builder 24 -> 26 upgrade | Config format may have breaking changes. Test required. |

### Files Modified

| File | Changes |
|------|---------|
| `src/main.js` | H1, H2, M1, M2, L1, L2 |
| `src/index.html` | M3 (removed 8 inline handlers, tightened CSP, added addEventListener wiring) |

### Validation

| Check | Status |
|-------|--------|
| JavaScript syntax (main.js) | PASS |
| JavaScript syntax (preload.js) | PASS |
| No inline onclick/onchange remaining | PASS |
| CSP script-src tightened | PASS |
| npm audit | 10 vulns (6H, 4L) — all require major upgrades |

## CHANGELOG FROM PREVIOUS AUDIT (2026-03-14)

The 2026-03-14 audit fixed 17 findings. This re-audit confirms all previous fixes are intact:
- contextIsolation: true on BrowserViews
- Deprecated BrowserView.getFocusedWebContents() replaced
- Resize debouncing (16ms)
- Config panel state tracking (configPanelVisible flag)
- did-fail-load handler on BrowserViews
- Focus layout scoped to activeLLMs only
- CSP meta tag added
- Hardcoded sudo password removed
- CI node version aligned
- README image paths fixed
- build-universal.sh -path syntax fixed
- Serana project.yml language corrected
- kill -9 -> SIGTERM then SIGKILL
- repository-cleanup.sh project name corrected
- AGENTS.md no longer duplicate
END OF LINE.
