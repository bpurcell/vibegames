# Between Centers

A static, client-side multi-axis lathe form study. Move the drive and tailstock center marks independently, choose round or square stock, change the cut profile, and combine up to six cuts. Local vendored Three.js renders the mesh; a module worker computes geometry without blocking controls. No backend, accounts, or uploaded study data.

## Use

Serve the repository over HTTP and open `/between-centers/`. Drag either end-face center marker or enter its X/Y coordinates. Equal offsets create a parallel axis; unequal offsets tilt it. All end diagrams share the same stock X/Y datum: the tail diagram is **not** mirrored as an outside-facing view. Select another cut to inspect its mounting axis, or disable cuts to compare results. The cross-section slider moves along the original blank length.

Export a binary STL in millimeters, a full-size SVG center layout with a calibration line, or editable study JSON. Print SVG at actual size and check its calibration line. STL is an approximate surface, not machining instructions.

## Geometry

The original blank spans z = 0 to L. For each cut, A = (ax, ay, 0), B = (bx, by, L), u = (B-A)/|B-A|. A point P has axial coordinate s = (P-A)·u and perpendicular radius rho = |P-A-su|. Inside the specified axial cutting band, retain points where rho <= R(s). Elsewhere retain the stock. Original end collars are also protected.

R interpolates the start, middle, and end radii with cosine easing. Cut spans are percentages of the distance between centers. Each cut is intersected with the existing stock, so subsequent cuts can only remove wood. This includes genuinely tilted swept surfaces rather than circles interpolated along the original blank axis. The ideal final intersection is independent of cut order; physical feasibility of that sequence is not assessed.

Marching tetrahedra extracts a triangle surface from the sampled field. Mesh detail, volume, and empty-section warnings are approximate; narrow features may fall below the grid spacing. The warning is not a structural analysis. Protected collars simplify the model and may not correspond to the tool path of an actual tilted setup.

No tool-tip geometry, tool access, chuck/drive grip, grain strength, vibration, catches, load, or RPM simulation. Slow spin is an illustrative rotation about the selected axis, not a speed recommendation.

## Verification

`node --test between-centers/model.test.mjs`

Nine checks cover axis tilt, perpendicular distance, offset material removal, protected collars, radius interpolation, monotonic cuts, analytic volume, disconnected stock, STL structure, and validation. Browser interaction and screenshot verification could not be performed in the build session because local browser access was disabled. `preview.svg` is an illustration generated from the mesh, not a browser screenshot.

## Reference

The linked Instagram reel could not be inspected. This is a general multi-axis model, not a claimed reproduction. Background: [American Association of Woodturners, Woodturning Fundamentals May 2016](https://www.woodturner.org/common/Uploaded%20files/WoodFunPub/WF0503-2016.pdf).

Three.js r170 is vendored from the repository's existing `wind-terrain/vendor/` copy, with its MIT license.
