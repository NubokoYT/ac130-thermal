# Development milestones

The [archive](ARCHIVE.md) lists tagged builds.

| Beta | Milestone |
|---|---|
| 1–3.6 | Thermal experiments, tracking, visibility and occupant handling |
| 4.0–4.9 | Falloff texture experiment in 4.0 and subsequent silhouette iterations |
| 5–5.2 | Custom DX12 renderer, shader validation, Windows build fix, full and incremental packaging |
| 5.3–5.5 | Separate vehicle heat module and overlay timing adjustments |
| 5.6 | 30 ms sync baseline, fifth zoom experiment (Z5), mouse scaling (Z5M) |
| 5.7–5.8 | Vehicle outlines, visibility filtering and limb contrast |
| 5.9 | Wheel shading adjustments. Testing exposed a missing rider. |
| 5.9.1-Z5M | Rider checks take priority over closed-cabin filtering. Added BIKE diagnostics. |
| 6.x | Compared native camera and lighting experiments |
| 7.0–7.4 | Added Sensor mode, soft silhouettes, a 150-person limit and retries for missing samples |
| 7.5–7.7 | Refined thermal shading, restored four zoom levels and removed the extra mouse boost |
| 7.8 | Allowed three batches of pending checks while retaining the 14-start ceiling per update. Added EXP diagnostics, removed motion echoes and stabilized grain and exposure. |
| 8.0–8.6.3 | Five zoom levels, controller flight controls, cabin checks, thermal tone tuning and tracer effects. |
| 8.7 | Adjustable HUD size, brightness, thickness and color. |
| 8.8 | Mixed-fire tracer handling, revised bumper commands, instrument labels, clean recording and sensor texture preview. |
| 8.9 | Watercraft passenger visibility, movement-only boxes and saved visual settings enabled by default. |

The 7.8 simulation kept 150 of 150 unobstructed figures visible after warmup with results delayed by three updates at both 30 and 60 updates per second. The prior build dropped to 112 at 30 updates per second. In-game results can vary with scene and load.

NubokoYT reported smooth performance during testing. The 5.9.1 screenshots show BIKE 1/1 with a visible rider in both polarities at zoom 5. Other traffic, distances and camera angles remain useful test cases.
