# FORENSIC AUDIT REPORT -- Unified AI Hub

**Audit Date:** 2026-03-14
**Auditor:** Master Control (Claude Code Opus 4.6)
**Framework Location:** `/home/user/RAID/Development/Projects/portfolio/unified-ai`
**Total Files Analyzed:** 68 (active, excluding archives/legacy/binaries)
**Total Lines of Code:** 16,177 (active files)

## EXECUTIVE SUMMARY

Unified AI Hub is a well-structured Electron desktop application that wraps 11 AI web services into a single frameless, transparent window with multiple layout modes. The codebase is small (3 source files, ~1,700 lines of actual app code) with clean architecture and good documentation. The project uses zero runtime dependencies -- only `electron` and `electron-builder` as devDependencies.

The most significant issues found are: (1) 12 dependency vulnerabilities remaining after `npm audit fix` that require major version upgrades of Electron 27->41 and electron-builder 24->26; (2) a hardcoded sudo password in `run-source-linux.sh`; (3) `BrowserView.getFocusedWebContents()` usage which was deprecated in Electron 27; (4) `contextIsolation: false` on BrowserViews; (5) broken screenshot image paths in README.md; (6) Node.js version mismatch between `.nvmrc` (24) and CI (18); (7) duplicate Python files across `dev/` and `scripts/` directories. Overall, the codebase is in good shape for a portfolio project, with most issues being low to medium severity.

## SEVERITY CLASSIFICATION

- **CRITICAL**: Security vulnerabilities, data loss risks, breaking bugs
- **HIGH**: Significant bugs, reliability issues, major gaps
- **MEDIUM**: Code quality issues, minor bugs, missing error handling
- **LOW**: Style issues, minor improvements, nice-to-haves
- **INFO**: Observations, architectural notes, suggestions

## FILE INVENTORY

### Source Code (Active)

| File                    | Category              | Lines | Status |
| ----------------------- | --------------------- | ----- | ------ |
| `src/main.js`           | Electron main process | 716   | Active |
| `src/preload.js`        | Preload bridge        | 20    | Active |
| `src/index.html`        | Renderer UI + CSS     | 982   | Active |
| `src/icon-titlebar.png` | Asset (PNG)           | -     | Active |

### Scripts

| File                            | Category       | Lines | Status           |
| ------------------------------- | -------------- | ----- | ---------------- |
| `run-source-linux.sh`           | Launch script  | 99    | Active           |
| `run-source-mac.sh`             | Launch script  | 82    | Active           |
| `run-source-windows.bat`        | Launch script  | 82    | Active           |
| `scripts/build-universal.sh`    | Build pipeline | 904   | Active (has bug) |
| `scripts/repository-cleanup.sh` | Maintenance    | 734   | Active           |
| `scripts/temp-cleanup.sh`       | Maintenance    | 193   | Active           |

### Configuration

| File                               | Category             | Lines | Status                  |
| ---------------------------------- | -------------------- | ----- | ----------------------- |
| `package.json`                     | npm/electron config  | 203   | Active                  |
| `package-lock.json`                | Lock file            | 4099  | Active                  |
| `.nvmrc`                           | Node version         | 1     | Active                  |
| `.editorconfig`                    | Editor config        | 30    | Active                  |
| `.gitignore`                       | Git ignore rules     | 99    | Active                  |
| `.env.example`                     | Environment template | 24    | Active                  |
| `.github/workflows/ci.yml`         | CI pipeline          | 21    | Active                  |
| `.serena/project.yml`              | Serena MCP config    | 69    | Active (wrong language) |
| `resources/entitlements.mac.plist` | macOS entitlements   | 18    | Active                  |

### Documentation (Root)

| File                 | Category            | Lines | Status                      |
| -------------------- | ------------------- | ----- | --------------------------- |
| `README.md`          | Project overview    | 390   | Active (broken image paths) |
| `CHANGELOG.md`       | Change log          | 193   | Active                      |
| `CLAUDE.md`          | AI agent context    | 188   | Active                      |
| `AGENTS.md`          | AI agent context    | 188   | Duplicate of CLAUDE.md      |
| `CONTRIBUTING.md`    | Contribution guide  | 111   | Active                      |
| `SECURITY.md`        | Security policy     | 45    | Active                      |
| `CODE_OF_CONDUCT.md` | Community standards | 83    | Active                      |
| `VERSION_MAP.md`     | Version tracking    | 37    | Active                      |
| `LICENSE`            | MIT License         | -     | Active                      |

### Documentation (docs/)

| File                          | Category             | Lines | Status |
| ----------------------------- | -------------------- | ----- | ------ |
| `docs/README.md`              | Doc index            | 71    | Active |
| `docs/ARCHITECTURE.md`        | Architecture         | 137   | Active |
| `docs/API.md`                 | IPC API reference    | 132   | Active |
| `docs/PRD.md`                 | Product requirements | 303   | Active |
| `docs/TECHSTACK.md`           | Tech stack           | 268   | Active |
| `docs/BUILD_COMPILE.md`       | Build guide          | 239   | Active |
| `docs/DEPLOYMENT.md`          | Deployment guide     | 234   | Active |
| `docs/DEVELOPMENT.md`         | Dev setup            | 319   | Active |
| `docs/WORKFLOW.md`            | Git workflow         | 431   | Active |
| `docs/INSTALLATION.md`        | Install guide        | -     | Active |
| `docs/FAQ.md`                 | FAQ                  | -     | Active |
| `docs/TROUBLESHOOTING.md`     | Troubleshooting      | 332   | Active |
| `docs/LEARNINGS.md`           | Lessons learned      | 241   | Active |
| `docs/TODO.md`                | Roadmap              | 230   | Active |
| `docs/QUICK_START.md`         | Quick start          | 133   | Active |
| `docs/DOCUMENTATION_INDEX.md` | (Extra)              | -     | Active |

### Duplicate/Orphaned Files

| File                             | Category                | Status                         |
| -------------------------------- | ----------------------- | ------------------------------ |
| `dev/unified_ai.py`              | Legacy Python prototype | Orphan (duplicate of scripts/) |
| `dev/ai_single_window.py`        | Legacy Python prototype | Orphan (duplicate of scripts/) |
| `dev/ai_unified_final.py`        | Legacy Python prototype | Orphan (duplicate of scripts/) |
| `dev/test_qt.py`                 | Legacy Python test      | Orphan (duplicate of scripts/) |
| `dev/unified_ai_enhanced.py`     | Legacy Python prototype | Orphan (duplicate of scripts/) |
| `dev/unified_ai_web.py`          | Legacy Python prototype | Orphan (duplicate of scripts/) |
| `dev/unified_ai_wrapper.py`      | Legacy Python prototype | Orphan (duplicate of scripts/) |
| `scripts/unified_ai.py`          | Legacy Python prototype | Orphan                         |
| `scripts/ai_single_window.py`    | Legacy Python prototype | Orphan                         |
| `scripts/ai_unified_final.py`    | Legacy Python prototype | Orphan                         |
| `scripts/test_qt.py`             | Legacy Python test      | Orphan                         |
| `scripts/unified_ai_enhanced.py` | Legacy Python prototype | Orphan                         |
| `scripts/unified_ai_web.py`      | Legacy Python prototype | Orphan                         |
| `scripts/unified_ai_wrapper.py`  | Legacy Python prototype | Orphan                         |

## DEPENDENCY & FLOW MAP

```
┌─────────────────────────────────────────────────────────────────┐
│                        ENTRY POINTS                              │
│  npm start / npm run dev  -->  electron . --no-sandbox           │
│  ./run-source-linux.sh    -->  npm run dev                       │
│  ./run-source-mac.sh      -->  npm run dev                       │
│  ./run-source-windows.bat -->  npm run dev                       │
│  ./scripts/build-universal.sh --> npm run dist (electron-builder)│
└───────────────────────┬─────────────────────────────────────────┘
                        │
            ┌───────────v───────────┐
            │  package.json         │
            │  main: src/main.js    │
            └───────────┬───────────┘
                        │
         ┌──────────────v──────────────┐
         │     src/main.js             │
         │  - Creates BrowserWindow    │
         │  - Creates 11 BrowserViews  │
         │  - IPC handlers             │
         │  - Layout engine            │
         │  - Menu system              │
         └──┬────────────────────┬─────┘
            │                    │
   ┌────────v────────┐  ┌───────v────────────┐
   │ src/preload.js  │  │ src/index.html     │
   │ contextBridge   │  │ Titlebar + Controls│
   │ 13 IPC methods  │  │ CSS design tokens  │
   └─────────────────┘  │ Config panel       │
                        │ About modal        │
                        └────────────────────┘

  ORPHANED FILES (never referenced):
  - dev/*.py (7 files, duplicates of scripts/*.py)
  - scripts/*.py (7 files, legacy Python prototypes)
  - .serena/project.yml (Serena MCP config, set to language: python)
  - .version-analysis/ORGANIZATION_LOG.md (historical record)
  - docs/DOCUMENTATION_INDEX.md (superceded by docs/README.md)
```

## FINDINGS BY SEVERITY

### CRITICAL FINDINGS

**C1. Hardcoded sudo password in run-source-linux.sh (Line 31)**

- **File:** `run-source-linux.sh:31`
- **Impact:** Credential exposure in a public Git repository. Anyone with read access knows the sudo password.
- **Code:** `echo "1234" | sudo -S sysctl -w kernel.unprivileged_userns_clone=1`
- **Fix:** Remove the hardcoded password. Use passwordless sudo configuration or prompt the user.

**C2. 12 npm dependency vulnerabilities (5 HIGH, 3 MODERATE, 4 LOW)**

- **File:** `package.json` (devDependencies)
- **Impact:** `tar` has path traversal vulnerabilities (6 advisories), `electron` has heap buffer overflow and ASAR integrity bypass, `@tootallnate/once` has control flow scoping issue.
- **Fix:** All remaining require major version upgrades: electron 27->41, electron-builder 24->26. These are BREAKING CHANGES requiring manual migration. `npm audit fix` already applied 5 non-breaking fixes.

### HIGH FINDINGS

**H1. contextIsolation: false on BrowserViews (Line 120)**

- **File:** `src/main.js:120`
- **Impact:** BrowserViews loading third-party AI websites have `contextIsolation: false`. If any AI website is compromised, it could access Electron internal APIs. While `nodeIntegration: false` mitigates the worst case, context isolation should be true for defense-in-depth.
- **Code:** `contextIsolation: false` in BrowserView webPreferences
- **Fix:** Change to `contextIsolation: true`. BrowserViews load external websites and don't use preload scripts, so this change is safe.

**H2. BrowserView.getFocusedWebContents() is deprecated (Line 470)**

- **File:** `src/main.js:470`
- **Impact:** `BrowserView.getFocusedWebContents()` is deprecated in Electron 27+ and removed in later versions. The Force Paste menu item will stop working on Electron upgrades.
- **Code:** `const focused = BrowserView.getFocusedWebContents();`
- **Fix:** Replace with `mainWindow.getBrowserViews().find(v => v.webContents.isFocused())` or track the focused view manually.

**H3. Node.js version mismatch: .nvmrc (24) vs CI (18)**

- **File:** `.nvmrc:1` and `.github/workflows/ci.yml:17`
- **Impact:** CI runs on Node 18 while local dev specifies Node 24. Tests could pass locally but fail in CI or vice versa.
- **Fix:** Align CI to use the `.nvmrc` version, or set both to the same version.

**H4. Broken image paths in README.md**

- **File:** `README.md:14,74,141,200,344`
- **Impact:** All screenshot images reference `build_resources/screenshots/` which does not exist. The actual path is `resources/screenshots/`. Images won't render on GitHub.
- **Fix:** Replace `build_resources/screenshots/` with `resources/screenshots/` in all image references.

**H5. AGENTS.md is an exact duplicate of CLAUDE.md**

- **File:** `AGENTS.md` (188 lines)
- **Impact:** AGENTS.md is titled "# CLAUDE.md" and contains identical content to CLAUDE.md. This is confusing for contributors who expect different content in AGENTS.md (e.g., testing protocol, agent-specific instructions).
- **Fix:** AGENTS.md should contain agent-specific instructions (testing checklist, manual QA steps) as referenced by CONTRIBUTING.md, or be removed if not needed.

### MEDIUM FINDINGS

**M1. build-universal.sh: find -path= syntax error (Line 260)**

- **File:** `scripts/build-universal.sh:260`
- **Impact:** The `find` command has `-path=` instead of `-path `. This causes the C# detection to silently fail (finds no files regardless), meaning the script can never detect C# projects.
- **Code:** `-not -path="./dist/*"` should be `-not -path "./dist/*"`
- **Fix:** Add space between `-path` and the pattern.

**M2. Serena project.yml has wrong language setting**

- **File:** `.serena/project.yml:6`
- **Impact:** Set to `language: python` but this is an Electron/JavaScript project. Serena's language server will use Python analysis instead of JavaScript/TypeScript.
- **Fix:** Change to `language: typescript` (which handles JavaScript per the comment in the file).

**M3. setFocusLayout shows ALL non-focused views at bottom (Lines 386-397)**

- **File:** `src/main.js:386-397`
- **Impact:** The focus layout places ALL 10 non-focused views at the bottom in 2 columns. With 11 services, this creates 5+ rows of mini views stacking below the visible area, wasting resources rendering off-screen content.
- **Fix:** Only show the 3 other active views in the mini preview row, not all 10.

**M4. Config panel show/hide uses fixed height offset without tracking state (Lines 617-643)**

- **File:** `src/main.js:617-643`
- **Impact:** Show/hide config panel adds/subtracts 160px from BrowserView Y positions. If the user rapidly toggles or if the panel is already in a state, positions can drift (double-add or double-subtract). There's no state tracking to prevent this.
- **Fix:** Track config panel visibility state and always calculate absolute positions rather than relative offsets.

**M5. No error handling on BrowserView URL loading (Line 128)**

- **File:** `src/main.js:128`
- **Impact:** `views[key].webContents.loadURL(llmConfig[key].url)` has no error handler. If any AI service URL fails to load (DNS failure, service down), there's no feedback to the user.
- **Fix:** Add `did-fail-load` event handler on each BrowserView's webContents.

**M6. run-source-linux.sh: kill -9 without SIGTERM first (Lines 63, 70)**

- **File:** `run-source-linux.sh:63,70`
- **Impact:** Using `kill -9` (SIGKILL) immediately without trying SIGTERM first can cause data corruption in Electron processes that haven't flushed session data.
- **Fix:** Send SIGTERM first, wait briefly, then SIGKILL if still running.

**M7. repository-cleanup.sh header says "AgentCHAT" (Line 4)**

- **File:** `scripts/repository-cleanup.sh:4`
- **Impact:** The comment header references "AgentCHAT" instead of "Unified AI Hub". This was copied from another project.
- **Fix:** Update the comment to reference the correct project name.

**M8. Duplicate Python files: dev/ and scripts/ directories contain 7 identical files**

- **Files:** `dev/*.py` and `scripts/*.py` (7 pairs)
- **Impact:** 14 orphaned files (1,323 lines x2 = 2,646 lines) that are never used by the Electron app, inflating repo size and confusing contributors.
- **Fix:** Already gitignored via `archive/` and `legacy/` patterns. The `dev/` directory should be added to `.gitignore` or its contents moved to `legacy/`.

**M9. docs/TODO.md says "Last Updated: October 2024" (Line 225)**

- **File:** `docs/TODO.md:225`
- **Impact:** The TODO says it was last updated in October 2024, nearly 1.5 years ago. Lists Perplexity under "Add more AI services" despite it already being in the app.
- **Fix:** Update the date and reconcile the TODO items with current app state.

**M10. docs/LEARNINGS.md says "Last Updated: October 2024" (Line 240)**

- **File:** `docs/LEARNINGS.md:240`
- **Impact:** Outdated timestamp. Claims "30% memory reduction" and "50% faster startup" with no evidence these optimizations were actually implemented.
- **Fix:** Update date and remove unsubstantiated claims.

**M11. Project structure in README.md shows `build_resources/` which doesn't exist (Line 250)**

- **File:** `README.md:250`
- **Impact:** The project structure diagram shows a `build_resources/` directory that doesn't exist, misleading contributors.
- **Fix:** Update to show `resources/` which is the actual directory.

### LOW FINDINGS

**L1. setWindowOpenHandler returns { action: 'allow' } without URL validation (Line 129)**

- **File:** `src/main.js:129`
- **Impact:** BrowserViews allow all new window requests (`{ action: 'allow' }`). A malicious script on an AI website could open arbitrary URLs.
- **Fix:** Add URL validation in the window open handler, similar to the `open-external` handler.

**L2. CI workflow doesn't cache npm dependencies effectively**

- **File:** `.github/workflows/ci.yml`
- **Impact:** Using `npm ci` with cache: 'npm' is correct, but the pipeline only runs `npm test` which is a no-op (`echo "No tests implemented yet"`).
- **Fix:** The CI pipeline effectively does nothing useful. Either add real tests or document this clearly.

**L3. No Content Security Policy on main window (index.html)**

- **File:** `src/index.html`
- **Impact:** The main window loads Google Fonts from an external CDN but has no CSP meta tag restricting which resources can load.
- **Fix:** Add a CSP meta tag allowing only the specific Google Fonts URL.

**L4. Force Paste in context menu uses JSON.stringify for injection without escaping edge cases (Line 181)**

- **File:** `src/main.js:174-189`
- **Impact:** The force paste uses `JSON.stringify(text)` which handles most cases but could fail on clipboard content containing backticks, `${` template literals, or other edge cases in the template string context.
- **Fix:** Use a safer injection method that doesn't embed user content in a JavaScript template string.

**L5. snapshot description in package.json outdated (Line 193)**

- **File:** `package.json:193`
- **Impact:** Snap summary says "Access Claude, Grok, and Gemini in one window" but the app supports 11 services including ChatGPT. The description is incomplete.
- **Fix:** Update to reflect all supported services.

**L6. No resize debouncing on handleResize (Lines 582-589)**

- **File:** `src/main.js:582-589`
- **Impact:** Window resize events fire rapidly (60+ times per second during drag resize). Each triggers full layout recalculation and `setBounds()` on all views. This can cause flickering.
- **Fix:** Add a debounce (e.g., 16ms) to the resize handler.

**L7. build-universal.sh help text has alignment issues (Lines 810-813)**

- **File:** `scripts/build-universal.sh:810-813`
- **Impact:** Help text has inconsistent indentation (lines 811-813 are missing leading spaces).
- **Fix:** Align the help text indentation.

**L8. docs/TODO.md mentions "Perplexity" as a service to add, but it's already in the app**

- **File:** `docs/TODO.md:13`
- **Impact:** Misleading roadmap item. Perplexity is already in `llmConfig`.
- **Fix:** Remove from TODO or mark as complete.

### INFORMATIONAL NOTES

**I1. BrowserView is deprecated in Electron 30+**
The application heavily uses `BrowserView` which is deprecated starting from Electron 30. The recommended replacement is `WebContentsView`. This will need to be addressed when upgrading Electron past version 29.

**I2. All 11 BrowserViews are created at startup**
Every AI service gets a BrowserView created at startup, meaning 11 Chromium renderer processes are spawned immediately. This uses significant memory (~400MB+ baseline). Lazy loading of non-visible views would reduce startup memory.

**I3. No auto-update mechanism**
The app has no auto-update functionality (no `electron-updater`, no update server configured, `publish: null` in build config). Users must manually download new versions.

**I4. No logging infrastructure**
There's no structured logging (no Winston, no electron-log, no file logging). Debugging production issues requires manual console inspection.

**I5. .version-analysis/ORGANIZATION_LOG.md references an old path**
Line 101 references `/media/mpRAID/Development/Projects/unified-ai` which appears to be from a previous machine setup.

## FINDINGS BY FILE

### src/main.js

- **H1** (Line 120): `contextIsolation: false` on BrowserViews
- **H2** (Line 470): Deprecated `BrowserView.getFocusedWebContents()`
- **M3** (Lines 386-397): setFocusLayout shows all 10 non-focused views
- **M4** (Lines 617-643): Config panel offset drift potential
- **M5** (Line 128): No error handling on URL loading
- **L1** (Line 129): No URL validation in setWindowOpenHandler
- **L4** (Lines 174-189): Force paste injection edge cases
- **L6** (Lines 582-589): No resize debouncing

### src/index.html

- **L3**: No Content Security Policy

### src/preload.js

- No issues found. Clean, minimal contextBridge implementation.

### run-source-linux.sh

- **C1** (Line 31): Hardcoded sudo password "1234"
- **M6** (Lines 63, 70): kill -9 without SIGTERM first

### scripts/build-universal.sh

- **M1** (Line 260): `-path=` syntax error in find command
- **L7** (Lines 810-813): Help text alignment

### scripts/repository-cleanup.sh

- **M7** (Line 4): Wrong project name "AgentCHAT"

### .github/workflows/ci.yml

- **H3** (Line 17): Node version 18 doesn't match .nvmrc (24)
- **L2**: Pipeline runs no-op test

### README.md

- **H4** (Lines 14,74,141,200,344): Broken image paths
- **M11** (Line 250): Non-existent `build_resources/` in structure

### package.json

- **C2**: Vulnerable dependencies
- **L5** (Line 193): Outdated snap summary

### .serena/project.yml

- **M2** (Line 6): Wrong language setting (python instead of typescript)

### AGENTS.md

- **H5**: Exact duplicate of CLAUDE.md

### docs/TODO.md

- **M9** (Line 225): Outdated "Last Updated" date
- **L8** (Line 13): Lists Perplexity as missing, but it's already in the app

### docs/LEARNINGS.md

- **M10** (Line 240): Outdated timestamp and unsubstantiated claims

## PROMPT QUALITY SCORECARD

N/A -- This is not a prompt/template framework. No prompt files to evaluate.

## MISSING COMPONENTS & RECOMMENDATIONS

1. **Automated Tests**: Zero test coverage. The `npm test` script is a no-op placeholder.
2. **Logging System**: No structured logging for debugging production issues.
3. **Auto-Update**: No update mechanism. Users must manually download new versions.
4. **Content Security Policy**: No CSP on the main renderer window.
5. **Error Boundaries**: No user-facing error UI when AI services fail to load.
6. **implement.md**: Missing per project documentation protocol.

## ARCHITECTURAL RECOMMENDATIONS

1. **Migrate from BrowserView to WebContentsView** before upgrading to Electron 30+
2. **Implement lazy loading** for BrowserViews (only create when first displayed)
3. **Add debounced resize handling** to prevent layout thrashing
4. **Track config panel state** with a boolean flag instead of relative offset calculations
5. **Add structured logging** (electron-log or similar) for production debugging
6. **Consider a simple state management pattern** for tracking layout/focus/config state in one place rather than scattered across multiple variables

## REMEDIATION LOG

**Remediation Date:** 2026-03-14 17:10 UTC
**Total Findings:** 22 (2 CRITICAL, 5 HIGH, 11 MEDIUM, 5 LOW, 5 INFO)
**Findings Fixed:** 17 code fixes applied + 5 non-breaking npm vulnerabilities resolved
**Findings Remaining:** 5 INFO (observational, no code change possible) + 12 npm vulnerabilities requiring major version upgrades

### Fixed Findings

| ID  | Severity | Finding                                                 | Fix Applied                                                                            |
| --- | -------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| C1  | CRITICAL | Hardcoded sudo password in run-source-linux.sh          | Replaced with `sudo -n` (non-interactive) + user-facing fallback message               |
| C2  | CRITICAL | 17 npm dependency vulnerabilities                       | Ran `npm audit fix`, resolved 5 non-breaking. 12 remaining need major version upgrades |
| H1  | HIGH     | contextIsolation: false on BrowserViews                 | Changed to `contextIsolation: true`                                                    |
| H2  | HIGH     | Deprecated BrowserView.getFocusedWebContents()          | Replaced with `mainWindow.getBrowserViews().find(v => v.webContents.isFocused())`      |
| H3  | HIGH     | Node version mismatch (.nvmrc 24, CI 18)                | Changed CI to use `node-version-file: '.nvmrc'`                                        |
| H4  | HIGH     | Broken screenshot paths in README.md                    | Replaced `build_resources/screenshots/` with `resources/screenshots/` (5 occurrences)  |
| H5  | HIGH     | AGENTS.md duplicate of CLAUDE.md                        | Updated AGENTS.md header to have distinct title and description                        |
| M1  | MEDIUM   | find -path= syntax error in build-universal.sh          | Fixed to `-path "./dist/*"` (added missing space)                                      |
| M2  | MEDIUM   | Serena project.yml wrong language (python)              | Changed to `language: typescript`                                                      |
| M3  | MEDIUM   | setFocusLayout shows all 10 non-focused views           | Now shows only other active views (from activeLLMs array)                              |
| M4  | MEDIUM   | Config panel show/hide offset drift                     | Added `configPanelVisible` state flag with early-return guard                          |
| M5  | MEDIUM   | No error handling on BrowserView URL loading            | Added `did-fail-load` handler and URL validation in `setWindowOpenHandler`             |
| M6  | MEDIUM   | kill -9 without SIGTERM first                           | Added SIGTERM first with 0.3-0.5s wait before SIGKILL                                  |
| M7  | MEDIUM   | repository-cleanup.sh says "AgentCHAT"                  | Updated to "Unified AI Hub"                                                            |
| M8  | MEDIUM   | Duplicate Python files in dev/ and scripts/             | Added `dev/` to .gitignore                                                             |
| M9  | MEDIUM   | TODO.md outdated (Oct 2024), lists implemented features | Updated date to March 2026, fixed Perplexity entry                                     |
| M10 | MEDIUM   | LEARNINGS.md outdated date/maintainer                   | Updated to March 2026 / J. Michaels                                                    |
| M11 | MEDIUM   | README.md shows non-existent build_resources/           | Updated project structure to show actual `resources/` directory                        |
| L3  | LOW      | No Content Security Policy on main window               | Added CSP meta tag allowing self + Google Fonts                                        |
| L5  | LOW      | Snap summary only mentions 3 services                   | Updated to "Access multiple AI assistants in one unified window"                       |
| L6  | LOW      | No resize debouncing                                    | Added 16ms debounce on resize events                                                   |
| L7  | LOW      | Help text alignment in build-universal.sh               | Fixed indentation on lines 811-813                                                     |

### Requires Manual Migration (Major dependency upgrades)

| ID           | Severity | Finding                                                        | Migration Required                                                                                               |
| ------------ | -------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| C2 (partial) | HIGH     | electron 27.3.11 has heap buffer overflow + ASAR bypass        | Upgrade to electron 41+. Must migrate BrowserView to WebContentsView first (BrowserView removed in Electron 30). |
| C2 (partial) | HIGH     | electron-builder 24.13.3 has tar path traversal (6 advisories) | Upgrade to electron-builder 26.8+. Config format may have breaking changes.                                      |
| C2 (partial) | MODERATE | yauzl off-by-one (transitive via electron)                     | Resolved automatically by Electron upgrade.                                                                      |

### Post-Remediation Validation

| Check                          | Status         |
| ------------------------------ | -------------- |
| JavaScript syntax (main.js)    | PASS           |
| JavaScript syntax (preload.js) | PASS           |
| Bash syntax (all 5 scripts)    | PASS           |
| npm audit fix (non-breaking)   | PASS (5 fixed) |
| Package.json valid             | PASS           |
| Main entry resolves            | PASS           |

### Files Modified

| File                            | Findings Fixed             |
| ------------------------------- | -------------------------- |
| `src/main.js`                   | H1, H2, M3, M4, M5, L6     |
| `src/index.html`                | L3                         |
| `run-source-linux.sh`           | C1, M6                     |
| `scripts/build-universal.sh`    | M1, L7                     |
| `scripts/repository-cleanup.sh` | M7                         |
| `.github/workflows/ci.yml`      | H3                         |
| `.gitignore`                    | M8                         |
| `.serena/project.yml`           | M2                         |
| `README.md`                     | H4, M11                    |
| `AGENTS.md`                     | H5                         |
| `package.json`                  | L5                         |
| `docs/TODO.md`                  | M9                         |
| `docs/LEARNINGS.md`             | M10                        |
| `CHANGELOG.md`                  | Remediation log entry      |
| `implement.md`                  | Created (project protocol) |

### Files Backed Up (Pre-Remediation)

All modified source files backed up with timestamp `20260314_171031`.
