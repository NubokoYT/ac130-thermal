AC130 Thermal Beta 5.2 | experimental Windows x64 source kit

For an existing working VISE 1.2.2 offline installation with the Luau plugin.
Keep your working installation if the version differs. This archive includes
the modified VISE source, Dear ImGui 1.91.6 and six overlay scripts.
No built Windows DLL is included.

BUILD
1. Extract to a short writable path such as C:\AC5. Use Visual Studio 2022 or 2026
   with Desktop development with C++, x64 MSVC tools and Windows SDK.
   Build Tools also works. Portable CMake 4.2.3 x64 is included.
   No separate CMake install or PATH edit is required.
   The portable folder comes from the PyPI cmake 4.2.3 win_amd64 wheel.
2. Run build.cmd. It builds the custom core and tests the HLSL with Windows
   D3DCompiler (ps_5_0). It leaves the game alone. See build.log on failure.
3. Only after Success, use build\result\vise_core.dll. The thermal.cso
   is a validation artifact. The runtime compiles its embedded shader.

TRY AND ROLL BACK
Close the game. Back up the existing vise_core.dll and AC130 scripts outside
the game directory. Replace the matching 1.2.2 core in its existing location.
Merge overlay\scripts into your working scripts directory, preserving lib.
Do not copy the source tree or the upstream scripts folder into the game.
In thermal mode press 4 to enable boxes. Immediately left of B5.2 look
for a short grey bar. Soft round ends and a narrower right tip indicate the shader. Square ends
suggest the stock renderer or an external HUD path. B5.2 alone only
identifies the scripts. If using frame generation with an external HUD,
try a comparison with frame generation off and the in-process overlay.
Test both polarities, fast pans and a crowded rooftop. Compare against 5.1.
To revert, exit, restore the original DLL and restore the backed-up
scripts or merge scripts from the included Beta 5.1 zip.

SCOPE
The shader shades projected body segments with rounded joins, soft edges
and symmetric thermal falloff. It uses the existing 5.1 pose and visibility
logic. It has no game mesh, depth buffer or material temperature access.
Tiny distant dots still use the previous treatment. No timing changes.
The in-process ImGui pixel shader reserves UV x around -132 and -128.
Tagged lines use sub-byte green and blue offsets. Untagged primitives
with normal UVs keep the standard texture path. External HUD rendering
does not use this shader.

TEST STATUS
Linux checks passed for Luau compilation and 6000 synthetic cases,
check.cpp against ImGui at 360 orientations, Windows-target CMake
generation and glslang HLSL to SPIR-V. No Windows build or game test yet.
Source changes in VISE-1.2.2/core include CMakeLists.txt, thermal.cmake,
thermal.hlsl, src/dx12_imgui_overlay.cpp, src/thermal.inl and
src/thermal_check.cpp. Upstream licenses are in the source directories.
