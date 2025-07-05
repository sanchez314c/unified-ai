# Unified AI Hub — Documentation

This directory contains all technical and project documentation for Unified AI Hub.

---

## Getting Started

| File                               | Description                                                            |
| ---------------------------------- | ---------------------------------------------------------------------- |
| [QUICK_START.md](QUICK_START.md)   | Fastest path from zero to running — clone, install, launch             |
| [INSTALLATION.md](INSTALLATION.md) | Full installation guide: binaries, package managers, build from source |

## Development

| File                                 | Description                                                                 |
| ------------------------------------ | --------------------------------------------------------------------------- |
| [DEVELOPMENT.md](DEVELOPMENT.md)     | Dev environment setup, project structure, code conventions                  |
| [BUILD_COMPILE.md](BUILD_COMPILE.md) | Build commands for all platforms, electron-builder config, output locations |
| [ARCHITECTURE.md](ARCHITECTURE.md)   | Multi-process architecture, BrowserView system, data flow                   |
| [API.md](API.md)                     | All IPC channels, `window.electronAPI` methods, session partitions          |
| [WORKFLOW.md](WORKFLOW.md)           | Git branching, commit conventions, CI/CD, release process                   |

## Technical Reference

| File                           | Description                                                                         |
| ------------------------------ | ----------------------------------------------------------------------------------- |
| [TECHSTACK.md](TECHSTACK.md)   | Tech stack breakdown: Electron 27.3.11, electron-builder 24.13.3, zero runtime deps |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Distribution targets, GitHub Releases, app store submission, code signing           |

## Support

| File                                     | Description                                                                 |
| ---------------------------------------- | --------------------------------------------------------------------------- |
| [FAQ.md](FAQ.md)                         | Answers to common questions about usage, sessions, layouts, and privacy     |
| [TROUBLESHOOTING.md](TROUBLESHOOTING.md) | Common errors, platform-specific fixes, network debugging, reset procedures |

## Project

| File                         | Description                                                                                     |
| ---------------------------- | ----------------------------------------------------------------------------------------------- |
| [PRD.md](PRD.md)             | Product requirements: goals, user stories, feature scope, success metrics                       |
| [TODO.md](TODO.md)           | Planned features, known technical debt, platform roadmap                                        |
| [LEARNINGS.md](LEARNINGS.md) | Development insights: BrowserView vs WebView, context isolation gotchas, Linux transparency fix |

---

## Root-Level Docs

| File                                           | Description                                       |
| ---------------------------------------------- | ------------------------------------------------- |
| [../README.md](../README.md)                   | Project overview, screenshots, quick start        |
| [../CHANGELOG.md](../CHANGELOG.md)             | Full version history                              |
| [../CONTRIBUTING.md](../CONTRIBUTING.md)       | How to contribute                                 |
| [../AGENTS.md](../AGENTS.md)                   | AI agent entry points and testing protocol        |
| [../CLAUDE.md](../CLAUDE.md)                   | AI assistant context for working on this codebase |
| [../SECURITY.md](../SECURITY.md)               | Vulnerability reporting policy                    |
| [../CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md) | Community standards                               |
| [../VERSION_MAP.md](../VERSION_MAP.md)         | Version history and archive locations             |
| [../LICENSE](../LICENSE)                       | MIT License                                       |

---

## Navigation by Role

**New user**: QUICK_START.md → FAQ.md → TROUBLESHOOTING.md

**Developer**: DEVELOPMENT.md → ARCHITECTURE.md → API.md → BUILD_COMPILE.md

**Contributor**: ../CONTRIBUTING.md → WORKFLOW.md → ../AGENTS.md
