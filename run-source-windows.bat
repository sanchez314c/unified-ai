@echo off
setlocal enabledelayedexpansion

REM ════════════════════════════════════════════════════════════════════
REM Unified AI Hub - Windows Source Launch Script
REM Auto-generated port configuration: 2026-02-08
REM ════════════════════════════════════════════════════════════════════

REM ── Port Configuration ──
set DEV_SERVER_PORT=55364
set ELECTRON_DEBUG_PORT=56935
set ELECTRON_INSPECT_PORT=61193

REM ── Color Codes ──
set RED=[91m
set GREEN=[92m
set BLUE=[94m
set YELLOW=[93m
set NC=[0m

echo %BLUE%[%TIME%]%NC% Starting Unified AI Hub from source (Windows)...

REM ── Dependency Check ──
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo %RED%[%TIME%] X%NC% Node.js is not installed
    echo %RED%Download from: https://nodejs.org/%NC%
    pause
    exit /b 1
)

where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo %RED%[%TIME%] X%NC% npm is not installed
    pause
    exit /b 1
)

REM ── Cleanup Zombie Processes ──
echo %BLUE%[%TIME%]%NC% Cleaning up zombie processes...

REM Kill existing electron processes
taskkill /F /IM electron.exe >nul 2>nul
if !ERRORLEVEL! EQU 0 (
    echo %YELLOW%[%TIME%] !%NC% Killed zombie Electron processes
)

REM Kill processes on configured ports
for %%P in (%DEV_SERVER_PORT% %ELECTRON_DEBUG_PORT% %ELECTRON_INSPECT_PORT%) do (
    for /f "tokens=5" %%a in ('netstat -aon ^| findstr :%%P 2^>nul') do (
        taskkill /F /PID %%a >nul 2>nul
        if !ERRORLEVEL! EQU 0 (
            echo %YELLOW%[%TIME%] !%NC% Killed process on port %%P
        )
    )
)

timeout /t 1 /nobreak >nul

REM ── Install Dependencies ──
if not exist "node_modules" (
    echo %BLUE%[%TIME%]%NC% Installing dependencies...
    call npm install
    if !ERRORLEVEL! NEQ 0 (
        echo %RED%[%TIME%] X%NC% Failed to install dependencies
        pause
        exit /b 1
    )
)

REM ── Environment Variables ──
set ELECTRON_DEBUG_PORT=%ELECTRON_DEBUG_PORT%
set ELECTRON_INSPECT_PORT=%ELECTRON_INSPECT_PORT%

REM ── Launch Application ──
echo %GREEN%[%TIME%] OK%NC% Launching Unified AI Hub...
call npm run dev

echo.
echo %GREEN%[%TIME%] OK%NC% Application session ended
pause
