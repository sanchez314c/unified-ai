# Installation Guide

## System Requirements

### Minimum

- **OS**: macOS 10.15+, Windows 10+ (64-bit), or Linux with GTK3
- **CPU**: Intel/AMD x64 or Apple Silicon (ARM64)
- **RAM**: 4GB minimum, 8GB recommended
- **Disk**: 500MB available
- **Network**: Internet connection required (AI services are web-based)

### For Running from Source

- **Node.js** 14+ and npm
- **Git**

## Method 1: Run from Source (Recommended for Development)

```bash
# Clone the repository
git clone https://github.com/sanchez314c/unified-ai.git
cd unified-ai

# Install dependencies
npm install

# Run the application
npm start
```

### Platform-specific launch scripts

These scripts handle sandbox fixes, zombie process cleanup, and port management:

**Linux:**

```bash
./run-source-linux.sh
```

This script applies the `kernel.unprivileged_userns_clone=1` fix for Electron sandbox issues, kills zombie processes on configured ports, and launches with the `--no-sandbox` flag.

**macOS:**

```bash
./run-source-mac.sh
```

## Method 2: Pre-built Binaries

Download from [GitHub Releases](https://github.com/sanchez314c/unified-ai/releases).

### macOS

1. Download the `.dmg` file
2. Open the DMG
3. Drag Unified AI Hub to Applications
4. Launch from Applications (right-click > Open on first launch if macOS blocks it)

### Windows

1. Download the `.exe` installer (NSIS) or `.zip`
2. Run the installer, follow prompts
3. Launch from Start Menu or Desktop shortcut

### Linux

**AppImage (universal):**

```bash
chmod +x unified-ai-hub-*.AppImage
./unified-ai-hub-*.AppImage
```

**Debian/Ubuntu:**

```bash
sudo dpkg -i unified-ai-hub-*.deb
sudo apt-get install -f   # fix dependencies if needed
```

**Fedora/RHEL:**

```bash
sudo rpm -i unified-ai-hub-*.rpm
```

**Snap:**

```bash
sudo snap install unified-ai-hub
```

## Method 3: Build from Source

```bash
git clone https://github.com/sanchez314c/unified-ai.git
cd unified-ai
npm install
npm run dist:current    # Build for your current platform
```

Build output goes to `dist/`. See [BUILD_COMPILE.md](BUILD_COMPILE.md) for platform-specific build commands.

## Post-Install Setup

1. Launch the app. It opens in horizontal 3-column layout by default.
2. Each panel shows an AI service login page. Log into each one you want to use.
3. Click "SELECT MODELS" in the titlebar to choose which 4 AI services fill the layout positions.
4. Try different layouts with the buttons or Cmd/Ctrl+1 through Cmd/Ctrl+4.

Sessions persist across restarts. You won't need to log in again unless the AI service expires the session.

## Verification

After installation, confirm:

- [ ] App launches without a white flash
- [ ] AI services load their login/chat pages
- [ ] Layout switching works (try all 4 button modes)
- [ ] Window controls (minimize, maximize, close) function
- [ ] Force paste works (Cmd/Ctrl+Shift+V)

## Linux Dependencies

If the app crashes on Linux with library errors, install:

```bash
# Ubuntu/Debian
sudo apt-get install libgtk-3-0 libnotify4 libnss3 libxss1 libxtst6 xdg-utils libatspi2.0-0 libuuid1 libsecret-1-0

# Fedora
sudo dnf install gtk3 libnotify nss libXScrnSaver libXtst xdg-utils at-spi2-core libuuid libsecret
```

## Uninstall

### macOS

```bash
rm -rf "/Applications/Unified AI Hub.app"
rm -rf ~/Library/Application\ Support/unified-ai-wrapper/
```

### Windows

Use "Add or Remove Programs" to uninstall.

### Linux

```bash
# DEB
sudo apt-get remove unified-ai-wrapper

# RPM
sudo rpm -e unified-ai-wrapper

# AppImage
rm unified-ai-hub-*.AppImage

# Session data
rm -rf ~/.config/unified-ai-wrapper/
```

## Next Steps

- [QUICK_START.md](QUICK_START.md) -- Minimal steps to get running
- [DEVELOPMENT.md](DEVELOPMENT.md) -- Set up a dev environment
- [FAQ.md](FAQ.md) -- Common questions
