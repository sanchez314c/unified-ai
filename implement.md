# Unified AI Hub - Implementation Notes

## Current State (v1.0.0)

Multi-platform Electron desktop app wrapping 11 AI web services in a single frameless window with flexible layout modes (horizontal, vertical, grid, 4-column, focus, maximize).

## Planned Features

See `docs/TODO.md` for the full roadmap.

### Next Priority

- Migrate from deprecated `BrowserView` to `WebContentsView` (required for Electron 30+)
- Upgrade Electron from 27.3.11 to latest (currently 41.x)
- Upgrade electron-builder from 24.13.3 to latest (currently 26.x)
- Implement lazy loading for BrowserViews (only create when first displayed)
- Add automated tests (Jest for unit, Playwright for E2E)

### Known Technical Debt

- All 11 BrowserViews created at startup (high memory baseline)
- No structured logging
- No auto-update mechanism
- No Content Security Policy on BrowserViews (only main window)

---

_Last Updated: 2026-03-14_
