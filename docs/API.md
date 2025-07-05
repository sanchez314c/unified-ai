# API Reference

Unified AI Hub uses Electron's IPC (Inter-Process Communication) system. The renderer process communicates with the main process through the `window.electronAPI` object, which is exposed via `contextBridge` in `src/preload.js`.

There are no HTTP endpoints, REST APIs, or external servers. All communication is internal IPC.

## IPC Channels

### Layout Control

| Channel             | Direction        | Type   | Payload                                                           | Description                                                     |
| ------------------- | ---------------- | ------ | ----------------------------------------------------------------- | --------------------------------------------------------------- |
| `change-layout`     | renderer to main | `send` | `string`: `'horizontal'`, `'vertical'`, `'grid'`, `'four-column'` | Switch the active layout mode                                   |
| `maximize-view`     | renderer to main | `send` | `string`: LLM key (e.g. `'claude'`)                               | Maximize a single AI view to fill the window                    |
| `restore-layout`    | renderer to main | `send` | none                                                              | Restore from maximize to the previous layout                    |
| `set-active-llm`    | renderer to main | `send` | `{position: number, llmKey: string}`                              | Change which AI service appears in a layout position (0-3)      |
| `show-config-panel` | renderer to main | `send` | none                                                              | Shift all BrowserViews down 160px to make room for config panel |
| `hide-config-panel` | renderer to main | `send` | none                                                              | Shift BrowserViews back up 160px                                |

### Layout Queries

| Channel              | Direction        | Type     | Returns                                      | Description                                |
| -------------------- | ---------------- | -------- | -------------------------------------------- | ------------------------------------------ |
| `get-active-llms`    | renderer to main | `invoke` | `string[]` -- array of 4 LLM keys            | Get the currently active LLM configuration |
| `get-available-llms` | renderer to main | `invoke` | `{key: string, name: string, url: string}[]` | Get all 11 available AI services           |

### Window Management

| Channel           | Direction        | Type     | Returns | Description                |
| ----------------- | ---------------- | -------- | ------- | -------------------------- |
| `minimize-window` | renderer to main | `invoke` | `void`  | Minimize the main window   |
| `maximize-window` | renderer to main | `invoke` | `void`  | Toggle maximize/unmaximize |
| `close-window`    | renderer to main | `invoke` | `void`  | Close the main window      |

### Application Info

| Channel         | Direction        | Type     | Returns                                                | Description                                                                               |
| --------------- | ---------------- | -------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `get-app-info`  | renderer to main | `invoke` | `{name: string, version: string, description: string}` | Get app metadata from package.json                                                        |
| `open-external` | renderer to main | `invoke` | `void`                                                 | Open a URL in the system browser. Only allows `http:`, `https:`, and `mailto:` protocols. |

## Renderer API Surface

The preload script (`src/preload.js`) exposes these methods on `window.electronAPI`:

```javascript
window.electronAPI = {
  // Layout
  changeLayout(layout)              // send 'change-layout'
  maximizeView(viewKey)             // send 'maximize-view'
  restoreLayout()                   // send 'restore-layout'
  setActiveLLM(position, llmKey)    // send 'set-active-llm'
  getActiveLLMs()                   // invoke 'get-active-llms' -> string[]
  getAvailableLLMs()                // invoke 'get-available-llms' -> {key, name, url}[]
  showConfigPanel()                 // send 'show-config-panel'
  hideConfigPanel()                 // send 'hide-config-panel'

  // Window
  minimizeWindow()                  // invoke 'minimize-window'
  maximizeWindow()                  // invoke 'maximize-window'
  closeWindow()                     // invoke 'close-window'

  // About
  getAppInfo()                      // invoke 'get-app-info' -> {name, version, description}
  openExternal(url)                 // invoke 'open-external'
}
```

## LLM Configuration Object

Defined at the top of `src/main.js`. Each entry maps a key to a URL and display name:

```javascript
const llmConfig = {
  claude: { url: "https://claude.ai/", name: "Claude" },
  grok: { url: "https://grok.x.ai/", name: "Grok" },
  gemini: { url: "https://gemini.google.com/", name: "Gemini" },
  chatgpt: { url: "https://chatgpt.com/", name: "ChatGPT" },
  meta: { url: "https://meta.ai/", name: "Meta AI" },
  openrouter: { url: "https://openrouter.ai/", name: "OpenRouter" },
  together: { url: "https://together.ai/", name: "Together AI" },
  perplexity: { url: "https://perplexity.ai/", name: "Perplexity" },
  mistral: { url: "https://mistral.ai/", name: "Mistral" },
  deepseek: { url: "https://deepseek.com/", name: "DeepSeek" },
  moonshot: { url: "https://moonshot.ai/", name: "Moonshot AI" },
};
```

## Session Partitions

Each AI service gets a persistent Electron partition. Sessions survive app restarts.

```
persist:claude     persist:grok       persist:gemini     persist:chatgpt
persist:meta       persist:openrouter persist:together   persist:perplexity
persist:mistral    persist:deepseek   persist:moonshot
```

## Layout Coordinate Constants

Defined in `src/main.js`, used by all layout functions to position BrowserViews:

```javascript
BODY_PAD = 16; // Transparent frame gap at window edges
CTRL_BAR_H = 48; // Control bar / titlebar height
VIEW_TOP = 64; // BODY_PAD + CTRL_BAR_H -- where views start (Y axis)
VIEW_PAD = 8; // Side float gap for BrowserViews
VIEW_BOTTOM_PAD = 0; // Flush bottom (no gap)
```

Hidden views are positioned at `{x: -9999, y: -9999, width: 0, height: 0}` rather than destroyed, preserving their session state.

## Layout Functions

All defined in `src/main.js`:

| Function                 | Views Shown       | Description                                       |
| ------------------------ | ----------------- | ------------------------------------------------- |
| `setHorizontalLayout()`  | 3 (positions 0-2) | Three equal-width columns                         |
| `setVerticalLayout()`    | 3 (positions 0-2) | Three stacked rows                                |
| `setGridLayout()`        | 4 (positions 0-3) | 2x2 grid                                          |
| `setFourColumnLayout()`  | 4 (positions 0-3) | Four equal-width columns                          |
| `setFocusLayout(key)`    | All visible       | One large view, others as mini previews at bottom |
| `setMaximizeLayout(key)` | 1                 | Single view fills the window, others hidden       |

## Security

- All IPC goes through `contextBridge` -- the renderer never accesses `ipcRenderer` directly
- `open-external` validates URLs against an allowlist regex: `/^(https?|mailto):/i`
- BrowserView webPreferences set `webSecurity: true` and `allowRunningInsecureContent: false`
- The main window sets `nodeIntegration: false` and `contextIsolation: true`
