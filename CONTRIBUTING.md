# Contributing to Unified AI Hub

Contributions are welcome. This guide covers setup, conventions, and the PR process.

## Development Setup

```bash
# Clone the repository
git clone https://github.com/sanchez314c/unified-ai.git
cd unified-ai

# Install dependencies (only electron and electron-builder)
npm install

# Run from source
npm start

# Or use the platform script (Linux)
./run-source-linux.sh
```

No build step is needed for development. The app runs directly from `src/main.js`, `src/preload.js`, and `src/index.html`.

## Code Conventions

### JavaScript

- 2-space indentation
- `const` and `let` only (no `var`)
- camelCase for variables and functions (`activeLLMs`, `setGridLayout`)
- UPPER_SNAKE_CASE for constants (`BODY_PAD`, `VIEW_TOP`, `CTRL_BAR_H`)
- No semicolon omission
- ES6+ syntax (arrow functions, template literals, destructuring)

### CSS

- CSS custom properties for all design tokens (defined in `:root` in `src/index.html`)
- No external CSS files, all styles are inline in `index.html`
- Follow the existing Dark Neo Glass token naming: `--bg-*`, `--text-*`, `--accent-*`, `--border-*`, etc.

### Project Structure

- All source code lives in `src/` (3 files total)
- No bundler, no TypeScript, no framework
- IPC channels are the public API between renderer and main process
- All IPC goes through `contextBridge` in `preload.js`

## Making Changes

1. Create a feature branch:

   ```bash
   git checkout -b feature/your-feature-name
   ```

2. Make your changes in `src/`

3. Test manually using the checklist in [AGENTS.md](AGENTS.md):
   - App launches without white flash
   - All 4 layout modes switch correctly
   - AI services load in BrowserViews
   - Window controls work (minimize, maximize, close)
   - Config panel opens/closes without overlap
   - Context menus show in AI views
   - Force paste works
   - Window resize re-tiles views correctly

4. Commit with conventional commit format:

   ```text
   feat: add new layout mode
   fix: resolve view overlap on resize
   docs: update API reference
   refactor: simplify layout calculation
   chore: update electron version
   ```

5. Push and open a PR against `main`

## Adding a New AI Service

Edit `src/main.js`, add to the `llmConfig` object:

```javascript
const llmConfig = {
  // existing services...
  newservice: { url: "https://newservice.com/", name: "New Service" },
};
```

That's all. The UI reads from `llmConfig` dynamically via the `get-available-llms` IPC channel. No HTML changes needed.

## Pull Request Process

- Fill out the PR template (`.github/PULL_REQUEST_TEMPLATE.md`)
- Include what you changed and why
- Run through the testing checklist
- Update `CHANGELOG.md` if the change affects behavior

## Reporting Issues

When reporting bugs, include:

- Operating system and version
- How you installed (npm start from source, AppImage, DMG, etc.)
- Steps to reproduce
- Expected vs actual behavior
- Console output or error messages if available

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

## Code of Conduct

This project follows the [Contributor Covenant v2.1](CODE_OF_CONDUCT.md). Be respectful and constructive.
