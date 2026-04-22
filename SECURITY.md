# Security Policy

## Supported Versions

| Version | Supported |
| ------- | --------- |
| 1.0.x   | Yes       |
| < 1.0   | No        |

## Architecture Security

Unified AI Hub is an Electron wrapper that loads third-party AI websites in isolated BrowserViews. It does not use API keys, does not store credentials, and does not transmit data to any server. All authentication happens directly between the user and the AI service websites.

### Security measures in the codebase

- **Context isolation** enabled on the main window (`contextIsolation: true`)
- **Node integration** disabled in all renderer processes (`nodeIntegration: false`)
- **Web security** enforced on all BrowserViews (`webSecurity: true`, `allowRunningInsecureContent: false`)
- **Session partitions** isolate each AI service (`persist:<service-key>`) to prevent cross-service data leakage
- **IPC validation** -- the `open-external` handler validates URLs against `^(https?|mailto):` before calling `shell.openExternal()`
- **No experimental features** -- `experimentalFeatures` is not enabled (it breaks contextBridge on Linux)
- **Preload bridge** -- renderer can only call methods explicitly exposed via `contextBridge`

### What this app does NOT do

- Does not store or manage API keys
- Does not proxy network requests
- Does not collect telemetry or usage data
- Does not access the filesystem (beyond Electron's standard session storage)
- Does not run a local server

## Reporting a Vulnerability

If you find a security issue:

1. **Do not** open a public GitHub issue
2. Email: <software@jasonpaulmichaels.co>
3. Include a description of the vulnerability and steps to reproduce
4. Allow reasonable time for a fix before public disclosure

## Responsible Disclosure

- Give reasonable time to fix the issue before publishing details
- Don't access or modify other users' data
- Don't perform DoS attacks or degrade availability
