@echo off
REM ===================================================================
REM  Japanese Study Hub - Windows launcher
REM  Installs dependencies (if needed) and starts the Vite dev server
REM  on test.gigxmatch.com:5173 (binds to 0.0.0.0:5173).
REM ===================================================================

setlocal ENABLEDELAYEDEXPANSION

REM Move to the directory this .bat lives in, so it works no matter
REM where the user double-clicks it from.
cd /d "%~dp0"

echo.
echo ==========================================================
echo   Japanese Study Hub
echo   Starting on http://test.gigxmatch.com:5173
echo ==========================================================
echo.

REM --- Check Node.js ------------------------------------------------
where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js was not found in PATH.
    echo         Please install Node.js 18+ from https://nodejs.org
    echo.
    pause
    exit /b 1
)

for /f "tokens=*" %%v in ('node -v') do set NODE_VERSION=%%v
echo [info] Using Node !NODE_VERSION!

REM --- Check npm ----------------------------------------------------
where npm >nul 2>nul
if errorlevel 1 (
    echo [ERROR] npm was not found in PATH. Reinstall Node.js.
    pause
    exit /b 1
)

REM --- Enter the app folder ----------------------------------------
if not exist "app\package.json" (
    echo [ERROR] app\package.json not found.
    echo         Run this script from the repository root.
    pause
    exit /b 1
)

pushd app

REM --- Install dependencies if node_modules is missing --------------
if not exist "node_modules" (
    echo [info] Installing dependencies ^(first run^) ...
    call npm install
    if errorlevel 1 (
        echo [ERROR] npm install failed.
        popd
        pause
        exit /b 1
    )
) else (
    echo [info] Dependencies already installed, skipping npm install.
    echo        ^(Delete app\node_modules to force a reinstall.^)
)

REM --- Parse optional mode flag (dev | build | preview) -------------
set MODE=%1
if "%MODE%"=="" set MODE=dev

echo.
if /I "%MODE%"=="build" (
    echo [info] Running production build ...
    call npm run build
    echo.
    echo [done] Build output is in app\dist
    popd
    pause
    exit /b 0
)

if /I "%MODE%"=="preview" (
    echo [info] Building and starting preview server on 0.0.0.0:5173 ...
    call npm run build
    if errorlevel 1 (
        popd
        pause
        exit /b 1
    )
    call npm run preview -- --host 0.0.0.0 --port 5173
    popd
    exit /b 0
)

echo [info] Starting Vite dev server on 0.0.0.0:5173 ...
echo        Open: http://test.gigxmatch.com:5173
echo        (or: http://localhost:5173 on this machine)
echo        Press Ctrl+C to stop.
echo.

call npm run dev -- --host 0.0.0.0 --port 5173

popd
endlocal
