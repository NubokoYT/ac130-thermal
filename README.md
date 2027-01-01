# AC-130 Thermal

**Beta 8.9** · GTA VI story mode · Luau and DirectX 12 · Experimental

AC-130 Thermal adds pose-based heat silhouettes, vehicle heat effects and visibility diagnostics to [ViceMods’ AC-130 Gunship](https://vicemods.net/mods/ac-130-gunship). NubokoYT directed and playtested this independent modification. [Creator credits and terms](CREDITS.md) · [Build history](ARCHIVE.md) · [Changes](CHANGELOG.md)

Beta 8.9 adds thermal visibility checks for jet ski riders and exposed boat passengers. Boxes follow horizontal movement, while stationary people can still appear in thermal view. The fifth zoom level magnifies the level 4 view by 2.5×.

## Build a local overlay

Use a working offline installation with the original AC-130 Gunship 1.2.0 and VISE Luau plugin. The historical game target is 1.0.2.1. Keep the original mod, its dependencies and THIRD-PARTY.txt installed. The optional renderer targets VISE 1.2.2.

You need Python 3.9+ and the exact **AC130-Thermal-Beta1.zip** as a local input. Keep that ZIP outside this repository. The stock mod alone cannot substitute for that development snapshot. Three original-derived files are stored as line edits against Beta 1. The remaining modules are in [src/lib](src/lib).

```powershell
python build.py ..\AC130-Thermal-Beta1.zip
```

The builder verifies input and output hashes and writes seven files to a new `out/scripts` directory. It refuses to overwrite an existing directory. For an older build, run from main in a clone with tags.

```powershell
python build.py ..\AC130-Thermal-Beta1.zip --tag beta-5.8-z5m --out out/5.8/scripts
```

1. Close the game and back up your full scripts directory and existing core DLL outside the game folder.
2. Merge the contents of the generated scripts directory into the working scripts folder. Preserve the lib directory and all other original files.
3. Launch offline and check the controls below. To roll back, close the game and restore the entire backup, including the DLL if changed.

## Controls and checks

Hold both bumpers and tap a face button to change a visual setting. All three start enabled and save independently. On PlayStation, LB and RB correspond to L1 and R1.

| Xbox | PlayStation | Action |
|---|---|---|
| LB + RB + Down | L1 + R1 + Down | Enter or leave flight |
| LB + RB + A | L1 + R1 + Cross | Clean recording, hiding counters and REC |
| LB + RB + B | L1 + R1 + Circle | Thermal grain and edge shading |
| LB + RB + X | L1 + R1 + Square | WHOT/BHOT labels and altitude in feet |
| LB + Left / Right | L1 + Left / Right | HUD scale |
| LB + Down / Up | L1 + Down / Up | HUD brightness |
| LB + A / B | L1 + Cross / Circle | Cycle line thickness / color |
| A | Cross | Toggle lock |
| R3 / L3 | R3 / L3 | Toggle movement boxes / help |
| Up / Down | Up / Down | Raise / lower altitude |
| Left / Right | Left / Right | Decrease / increase orbit radius |
| X / Y | Square / Triangle | Cycle camera / weapon |
| LT / LB + LT | L2 / L1 + L2 | Zoom in / out |

Keyboard defaults include F3 for flight, T for camera, 4 for boxes, 5 for help, 6 for lock and Page Up / Down for overlay timing. Right-click to zoom in or hold Shift while right-clicking to zoom out.

Test both thermal polarities with an exposed rider and a passenger behind solid cover. Compare parked cars with moving traffic and check that switching away from the 105 mm leaves its projectile in flight. Geometry, streaming and missing vehicle data can affect results. Watercraft support has been simulated offline and awaits in-game confirmation.

## Renderer and tests

[renderer](renderer) preserves the custom Windows source changes, shader, build command and checks. This is a partial source overlay. Use a separate copy of the matching Beta 5.2 Full kit for the VISE tree, ImGui and portable CMake. Follow its [historical instructions](renderer/README-FIRST.txt) for the renderer only. Keep the current Luau output for 8.9. External HUD paths may bypass the shader.

After building the latest scripts, run with Node.js 20+ and npm.

```sh
npm ci --ignore-scripts
npm test
```

The suite compiles all seven files and exercises mocked visibility with delayed results at 30 and 60 updates per second, passenger filtering, rider detection, vehicle shading, box rotation, zoom, mouse response and HUD drawing. It depends on source markers in this beta. A passing run cannot establish Windows renderer compatibility or in-game frame times.

## Archive policy

History was reconstructed from 36 saved ZIPs. Tags identify snapshots and packaging variants. Commit timestamps reflect import time. The manifest hashes refer to the original ZIPs. Generated overlays, original archives, dependencies, game files and binaries stay local. Keep generated game scripts private. See [credits](CREDITS.md) before sharing.
