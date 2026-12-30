@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
echo Checking tools and building Beta 5.2. Progress goes to build.log. Please wait.
call :compile > build.log 2>&1
if errorlevel 1 goto failed
echo Success. See build\result\vise_core.dll and overlay\scripts.
echo No game files changed.
pause
exit /b 0
:failed
type build.log
echo Build failed. Keep your current installation. See build.log.
pause
exit /b 1

:compile
set "CM=%CD%\portable\bin\cmake.exe"
if not exist "%CM%" goto incomplete
if not exist "portable\share\cmake-4.2\Modules\CMake.cmake" goto incomplete
if not exist "VISE-1.2.2\core\thermal.hlsl" goto incomplete
if not exist "imgui\imgui.cpp" goto incomplete
"%CM%" --version
if errorlevel 1 exit /b 1
set "VSWHERE=%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe"
set "GEN=Visual Studio 17 2022"
if not exist "%VSWHERE%" goto configure
"%VSWHERE%" -products * -version "[17.0,18.0)" -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath >build-vs.txt
for %%F in (build-vs.txt) do if %%~zF GTR 0 goto configure
set "GEN=Visual Studio 18 2026"
"%VSWHERE%" -products * -version "[18.0,19.0)" -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath >build-vs.txt
for %%F in (build-vs.txt) do if %%~zF GTR 0 goto configure
goto needtools
:configure
echo Configuring %GEN%
"%CM%" -S VISE-1.2.2 -B build -G "%GEN%" -A x64 -DVISE_BUILD_ADAPTERS=ON -DVISE_BUILD_MENU_PLUGIN=OFF -DVISE_ENABLE_IMGUI_OVERLAY=ON "-DFETCHCONTENT_SOURCE_DIR_VISE_IMGUI=%CD%\imgui" -DCMAKE_COMPILE_WARNING_AS_ERROR=OFF
if errorlevel 1 goto needtools
"%CM%" --build build --config Release --target thermal_package --parallel 4
if errorlevel 1 exit /b 1
if not exist "build\result\vise_core.dll" exit /b 1
exit /b 0
:needtools
echo Check Visual Studio Installer. Use Visual Studio or Build Tools 2022 or 2026.
echo Select Desktop development with C++ including x64 MSVC tools and a Windows SDK.
echo For configuration errors see details above. Retry from a freshly extracted folder.
exit /b 1
:incomplete
echo Missing package files. Extract the complete ZIP to a short folder such as C:\AC5.
exit /b 1
