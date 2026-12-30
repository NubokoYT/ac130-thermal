@echo off
setlocal
cd /d "%~dp0"
cmake -S VISE-1.2.2 -B build -G "Visual Studio 17 2022" -A x64 -DVISE_BUILD_ADAPTERS=ON -DVISE_BUILD_MENU_PLUGIN=OFF -DVISE_ENABLE_IMGUI_OVERLAY=ON "-DFETCHCONTENT_SOURCE_DIR_VISE_IMGUI=%CD%\imgui" -DCMAKE_COMPILE_WARNING_AS_ERROR=OFF > build.log 2>&1
if errorlevel 1 goto failed
cmake --build build --config Release --target thermal_package --parallel 4 >> build.log 2>&1
if errorlevel 1 goto failed
echo Success. See build\result\vise_core.dll and overlay\scripts. No game files changed.
pause
exit /b 0
:failed
type build.log
echo Build failed. Keep your current installation. See build.log.
pause
exit /b 1
