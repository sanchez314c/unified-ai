#!/bin/bash

# ════════════════════════════════════════════════════════════════════
# Unified AI Hub - Linux Source Launch Script
# Auto-generated port configuration: 2026-02-08
# ════════════════════════════════════════════════════════════════════

# ── Port Configuration ──
DEV_SERVER_PORT=55364
ELECTRON_DEBUG_PORT=56935
ELECTRON_INSPECT_PORT=61193

# ── Color Codes ──
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

print_status() { echo -e "${BLUE}[$(date +'%H:%M:%S')]${NC} $1"; }
print_success() { echo -e "${GREEN}[$(date +'%H:%M:%S')] ✔${NC} $1"; }
print_error() { echo -e "${RED}[$(date +'%H:%M:%S')] ✗${NC} $1"; }
print_warning() { echo -e "${YELLOW}[$(date +'%H:%M:%S')] ⚠${NC} $1"; }

command_exists() { command -v "$1" >/dev/null 2>&1; }

# ── Linux Sandbox Fix ──
fix_linux_sandbox() {
    print_status "Applying Linux sandbox fix..."
    if [ "$(sysctl -n kernel.unprivileged_userns_clone 2>/dev/null)" != "1" ]; then
        if sudo -n sysctl -w kernel.unprivileged_userns_clone=1 >/dev/null 2>&1; then
            print_success "Sandbox fix applied"
        else
            print_warning "Could not apply sandbox fix (sudo requires password), using --no-sandbox flag"
            print_warning "Run: sudo sysctl -w kernel.unprivileged_userns_clone=1"
        fi
    fi
}

# ── Platform Check ──
if [ "$(uname)" != "Linux" ]; then
    print_error "This script is for Linux only"
    exit 1
fi

print_status "🚀 Starting Unified AI Hub from source (Linux)..."

# ── Dependency Check ──
if ! command_exists node; then
    print_error "Node.js is not installed. Install with: sudo apt install nodejs"
    exit 1
fi

if ! command_exists npm; then
    print_error "npm is not installed. Install with: sudo apt install npm"
    exit 1
fi

# ── Cleanup Zombie Processes ──
print_status "Cleaning up zombie processes..."

# Kill existing electron processes (SIGTERM first, then SIGKILL)
pkill -f "electron.*unified-ai" 2>/dev/null && print_warning "Sent SIGTERM to zombie Electron processes"
sleep 0.5
pkill -9 -f "electron.*unified-ai" 2>/dev/null

# Check and kill processes on configured ports
for PORT in $DEV_SERVER_PORT $ELECTRON_DEBUG_PORT $ELECTRON_INSPECT_PORT; do
    PID=$(lsof -ti:$PORT 2>/dev/null)
    if [ -n "$PID" ]; then
        print_warning "Killing process on port $PORT (PID: $PID)"
        kill "$PID" 2>/dev/null
        sleep 0.3
        kill -9 "$PID" 2>/dev/null
    fi
done

sleep 1

# ── Install Dependencies ──
if [ ! -d "node_modules" ]; then
    print_status "Installing dependencies..."
    npm install || {
        print_error "Failed to install dependencies"
        exit 1
    }
fi

# ── Apply Linux Sandbox Fix ──
fix_linux_sandbox

# ── Environment Variables ──
export ELECTRON_FORCE_WINDOW_MENU_BAR=1
export ELECTRON_TRASH=gio
export ELECTRON_DEBUG_PORT=$ELECTRON_DEBUG_PORT
export ELECTRON_INSPECT_PORT=$ELECTRON_INSPECT_PORT

# ── Launch Application ──
print_success "Launching Unified AI Hub..."
npm run dev

print_success "Application session ended"
