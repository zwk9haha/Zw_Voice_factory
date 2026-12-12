@echo off
setlocal
chcp 65001 >nul
title Zw Voice Factory

if /i "%~1"=="run" goto launch_ui
if /i "%~1"=="gui-run" goto launch_gui
if not "%~1"=="" goto direct
goto launch_ui

:direct
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start_factory.ps1" %*
exit /b %ERRORLEVEL%

:launch_ui
if not exist "%~dp0ZwVoiceFactoryLauncher.exe" (
    echo [ERROR] ZwVoiceFactoryLauncher.exe is missing. Build it with scripts\build_gui_launcher.ps1.
    exit /b 1
)
start "" "%~dp0ZwVoiceFactoryLauncher.exe"
exit /b %ERRORLEVEL%

:launch_gui
if "%~2"=="" (
    echo [ERROR] Missing GUI owner PID.
    exit /b 2
)
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start_factory.ps1" run -GuiOwnerPid %~2 -NoBrowser
exit /b %ERRORLEVEL%
