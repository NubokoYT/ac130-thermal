# AC-130 Thermal

**Beta 7.8** · GTA VI story mode · Luau and DirectX 12 · Experimental

AC-130 Thermal adds pose-based heat silhouettes, vehicle heat effects and visibility diagnostics to [ViceMods’ AC-130 Gunship](https://vicemods.net/mods/ac-130-gunship). NubokoYT directed and playtested this independent modification. [Creator credits and terms](CREDITS.md) · [Build history](ARCHIVE.md) · [Changes](CHANGELOG.md)

Beta 7.8 keeps four zoom levels and tracks up to 150 people. The sensor uses stationary grain and adjusts exposure with daylight and zoom. Crowd size no longer changes exposure.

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

| Input | Action |
|---|---|
| N | Switch between Sensor and Classic |
| K | Switch between soft and original silhouettes |
| J | Compare black-hot treatments |
| F3 | Enter or leave the gunship using the default binding |
| T | Cycle camera modes, including white-hot and black-hot |
| Right mouse / Shift + right mouse | Zoom in / out |
| 4 | Toggle boxes and diagnostics |
| 5 | Toggle the controls panel |
| Page Up / Page Down | Adjust overlay synchronization |

At zoom 4/4, compare the same rider in both polarities. BIKE shows displayed riders over detected riders. A reading of 0/0 means no riders were counted. Check crowded rooftops, cars with occupants, rapid camera pans and zoom changes. EXP counts expired clear results. ERR counts failed checks. Record EXP, ERR, BIKE, zoom and sync with any issue. Heat is an approximation based on projected poses and vehicle components. Occlusion, camera motion and missing game data can affect alignment.

## Renderer and tests

[renderer](renderer) preserves the custom Windows source changes, shader, build command and checks. This is a partial source overlay. Use a separate copy of the matching Beta 5.2 Full kit for the VISE tree, ImGui and portable CMake. Follow its [historical instructions](renderer/README-FIRST.txt) for the renderer only. Keep the current Luau output for 7.8. External HUD paths may bypass the shader.

After building the latest scripts, run with Node.js 20+ and npm.

```sh
npm ci --ignore-scripts
npm test
```

The suite compiles all seven files and exercises mocked visibility with delayed results at 30 and 60 updates per second, passenger filtering, rider detection, vehicle shading, box rotation, zoom, mouse response and HUD drawing. It depends on source markers in this beta. A passing run cannot establish Windows renderer compatibility or in-game frame times.

## Archive policy

History was reconstructed from 36 saved ZIPs. Tags identify snapshots and packaging variants. Commit timestamps reflect import time. The manifest hashes refer to the original ZIPs. Generated overlays, original archives, dependencies, game files and binaries stay local. Keep the repository private. See [credits](CREDITS.md) before sharing.
