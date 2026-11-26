@echo off
title Smart Parking Slot Finder - WTMP Project #27
color 0b

echo ======================================================================
echo          SMART PARKING SLOT FINDER (SmartPark 360)
echo               WTMP Course Project #27 Evaluation
echo ======================================================================
echo.

:: 1. Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    color 0c
    echo [ERROR] Node.js is not found on your system!
    echo Please download and install Node.js from https://nodejs.org/
    echo.
    pause
    exit /b
)

:: 2. Check if node_modules exists, if not install
if not exist "node_modules\" (
    echo [INFO] First time setup detected. Installing dependencies...
    call npm install
    if %errorlevel% neq 0 (
        color 0c
        echo [ERROR] Failed to install npm dependencies.
        pause
        exit /b
    )
    echo [OK] Dependencies installed successfully.
    echo.
)

:: 3. Seed database with demo parking data
echo [INFO] Initializing / Seeding demo database...
call npm run seed
echo.

:: 4. Start the application and launch browser
echo ======================================================================
echo  Server is starting on: http://localhost:5000
echo.
echo  Demo Accounts:
echo    Administrator: admin@smartparking.com / admin123
echo    Driver User:   user@example.com / user123
echo ======================================================================
echo.

:: Open browser after 2 seconds
start "" "http://localhost:5000"

:: Start Node.js server
node server.js

pause
