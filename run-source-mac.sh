#!/bin/bash

# ════════════════════════════════════════════════════════════════════
# Unified AI Hub - macOS Source Launch Script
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

# ── Platform Check ──
if [ "$(uname)" != "Darwin" ]; then
    print_error "This script is for macOS only"
    exit 1
fi

print_status "🚀 Starting Unified AI Hub from source (macOS)..."

# ── Dependency Check ──
if ! command_exists node; then
    print_error "Node.js is not installed. Install with: brew install node"
    exit 1
fi

if ! command_exists npm; then
    print_error "npm is not installed. Install with: brew install node"
    exit 1
fi

# ── Cleanup Zombie Processes ──
print_status "Cleaning up zombie processes..."

# Kill existing electron processes
pkill -f "Electron.*Unified AI" 2>/dev/null && print_warning "Killed zombie Electron processes"
pkill -f "electron.*unified-ai" 2>/dev/null

# Check and kill processes on configured ports
for PORT in $DEV_SERVER_PORT $ELECTRON_DEBUG_PORT $ELECTRON_INSPECT_PORT; do
    PID=$(lsof -ti:$PORT 2>/dev/null)
    if [ -n "$PID" ]; then
        print_warning "Killing process on port $PORT (PID: $PID)"
        kill -9 $PID 2>/dev/null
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

# ── Environment Variables ──
export ELECTRON_DEBUG_PORT=$ELECTRON_DEBUG_PORT
export ELECTRON_INSPECT_PORT=$ELECTRON_INSPECT_PORT

# ── Launch Application ──
print_success "Launching Unified AI Hub..."
npm run dev

print_success "Application session ended"
