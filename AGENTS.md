# Vibe Games project guide

Use this file as the working map for this repository. Read `README.md` for the public-facing project overview and publishing, privacy, and reuse cautions. Read a project's own README and tests before editing that project. Keep changes within the requested project unless the user asks for a shared or homepage change.

## Project identity and deployment

- Local Codex project: **Vibegames**, repository `bpurcell/vibegames`, checkout `/Users/benningtonpurcell/Documents/GitHub/vibegames`.
- This is a public static GitHub Pages repository. GitHub Pages publishes the root of `main` at `https://random.bennpurcell.com/`.
- Deploying a project directory makes its `index.html` available at `https://random.bennpurcell.com/<directory>/`. A Pages build follows a push and can take a short time to finish.
- Preserve the root `CNAME` unless the user asks to change the domain.
- The user has asked in prior project chats to commit and push completed work. Follow that preference for finished repository work, stage only files belonging to the task, and verify the Pages build and public URL when publishing.

## How the site is assembled

- Most applications are static, independent directories. A typical app keeps `index.html`, its JavaScript, CSS, data, tests, and a local README together. Root-level `.html` files are standalone experiments and older entry points.
- `index.html` is the project directory and has manually authored cards. A project can exist and be deployed without appearing there.
- `shared/nav.js` contains the single registry for the shared in-page menu. Add an entry there when a requested page should appear in that menu. The homepage card list is maintained separately in root `index.html`.
- `shared/site.css` contains the shared navigation and visual-style system. `shared/arcade.css` supports the arcade-style pages. Avoid pulling these into a standalone page unless the user wants the shared site treatment.
- Shared paths from a project directory normally begin with `../shared/`. `shared/nav.js` resolves menu links from its own script URL, so it can be used from a subdirectory.
- Some homepage cards point to separately hosted services. Their source is outside this repository and should not be assumed to deploy with it.
- `songs/` is intentionally omitted from the homepage and shared navigation. Its committed arrangements and printbook are public assets, and reuse permissions have not been verified. See `README.md` and `songs/README.md` before changing or republishing song material.

## Project directory map

### Workshop and printable design tools

| Directory | Purpose and implementation notes |
| --- | --- |
| `between-centers/` | Multi-axis lathe modeler. ES modules, model tests, printable output and STL export. Start with its README and model tests. |
| `clock-workshop/` | Weight-driven clock model and troubleshooting controls. ES modules and physics tests. |
| `lathe-tree/` | Parametric lathe tree sizing and printable templates. ES modules and model tests. |
| `moose-template/` | Moose bandsaw carving page. Front and side silhouettes, lumber presets, custom dimensions, tiled print sheets, SVG downloads, and an illustrated SVG preview. Published at `/moose-template/`. It currently has no homepage card and no shared-menu entry. |
| `pottery-template/` | Parametric slab pottery forms, shrinkage controls, 3D preview, and tiled patterns. ES modules with geometry and form tests. |
| `identity-studio/` | Larger standalone camera and identity-reference app using Vite, TypeScript, npm scripts, and browser tests. Consult its package scripts and README before building. |

### Games and interactive play

| Directory or file | Purpose and implementation notes |
| --- | --- |
| `ridgeline/` | Endless hill-climb driving game, vector rendering, vehicle upgrades, physics tests. |
| `little-leaps/` | Kid-friendly platformer with keyboard and touch controls. |
| `jezzball/`, `jezzball.html` | Current JezzBall implementation and standalone entry point. `archive/2026-10-11/` preserves an older version. |
| `flappybirds/`, `flappybirds.html` | Current Flappy Birds implementation and standalone entry point. `archive/2026-10-11/` preserves an older version. |
| `vibooding/`, `vibooding.html` | Snood-style matching game with generated vector faces. |
| `minesweeper.html` | Standalone ASCII Minesweeper. |
| `mazecar/` | Maze-driving experiment. |
| `spookyforest/`, `spookyforest2/` | Two separate forest game experiments. |
| `headbop/` | Rhythm and motion experiment. |

### Drawing, music, and creative experiments

| Directory or file | Purpose and implementation notes |
| --- | --- |
| `komorebi/` | Generative ink landscape and editable tree experiments. |
| `komorebi-formula/` | Seeded, formula-driven editable trees. Math tests are included. |
| `gourds/` | Procedural gourd drawing and rendering. |
| `chatgourdspt/` | 3D gourd generator. Contains source files and a `dist/` output; read its README and build script before editing generated files. |
| `songs/` | Local-first songbook, playlist filtering, chord viewer, and auto-scroll. Intentionally unlinked from site navigation. |
| `instruments/` | Browser instrument cabinet. |
| `theremin/` | Browser theremin experiment. |
| `gesturesynth/` | Gesture-driven synthesizer. |

### Data, science, planning, and reference pages

| Directory or file | Purpose and implementation notes |
| --- | --- |
| `wind-terrain/` | Earth / relief globe, terrain and wind layers. Has a README and focused geospatial/atmosphere tests. |
| `solar-system/` | Solar system browser experiment. |
| `earth-speed.html` | Earth motion and speed visualization. |
| `tree-of-life.html` | Tree of life visualization. |
| `timeline.html`, `timeline-data.json` | Deep-time timeline and its data. `tools/sync-timeline.py` is a maintenance helper. |
| `weather-records.html` | US weather records reference. |
| `gardenplanner/` | Garden planning tool and plant data. |
| `animalterritory/` | Local animal territory and species explorer. |
| `churchcousins/`, `cousins-machine.html` | Cousins and family-history experiments. |
| `worldsignpost.html` | World signpost experiment. |
| `half-staff/` | Memorial flag tracker with source and core tests. The incident definition and sources are documented in its README. |
| `firescale/` | Wildfire scale visualization. |

### Shared, historical, and supporting material

- `shared/` — shared site styles, menu, and shared preview assets.
- `archive/` — dated historical copies, each with its own README where available. Preserve rather than overwrite archived originals.
- `tools/` — repository maintenance utilities.
- `files/` — retained files and older artifacts. Inspect before reuse.
- `output/` and `tmp/` may be local or temporary working material. Check Git status and inspect before including them in commits.
- Root documents and data include `README.md`, `CNAME`, `index.html`, `index2.html`, `timeline-data.json`, and several standalone experiment pages.

## Tests and local workflow

- There is no repository-wide build or test command. Serve the repository root so relative links and `fetch()` calls work:

  ```sh
  python3 -m http.server 8000 --bind 127.0.0.1
  ```

- Then open `http://127.0.0.1:8000/` or the project subdirectory.
- Run checks documented by the touched project. Known examples include `node --test between-centers/model.test.mjs`, `node --test pottery-template/*.test.mjs`, `node --test ridgeline/physics.test.mjs`, `node --test wind-terrain/geo.test.mjs wind-terrain/atmosphere.test.mjs`, and the app-specific tests in `jezzball/`, `flappybirds/`, `half-staff/`, `komorebi-formula/`, and `vibooding/`.
- At minimum, syntax-check changed plain JavaScript with `node --check` and run `git diff --check`. For UI work, check a desktop and narrow viewport and exercise the core controls. Printable output should be inspected at actual-size settings and checked against its calibration mark.
- Prefer relative links and assets so the same page works under the local server and GitHub Pages.

## Chat history reference

Other conversations in the local **Vibegames** Codex project are accessible from the Codex app tools. To review them, list history from the local Codex source, filter for project ID `406ab029-15e0-4819-b2dc-10d970bffb6b` or this repository path, then read the relevant thread. Thread summaries help locate work, but inspect the repository for the current implementation. These titles are exact source titles.

| Chat title | Main area or context |
| --- | --- |
| `Create Moose Bandsaw Templates` | Current carving template and this project map. |
| `Build a Parametric Pottery Template` | Slab templates and follow-up workshop-tool work, including the between-centers lathe modeler and other small webapps. |
| `Build a Hill Climb–style game` | `ridgeline/`. |
| `Rebuild Vibooding as a Snood game` | `vibooding/` and its push to `main`. |
| `Fix gourd rendering artifacts` | Gourd rendering, arcade rebuild/archive work, and homepage previews. |
| `Create a pine tree sizing template` | `lathe-tree/`, printable scale, and later publication. |
| `Add sortable ultimate guitar songs` | `songs/`, songbook UI, and repository README/public-content review. |
| `Migrate Ultimate Guitar songs` | Songbook source material and ChordPro migration. Treat all lyrics and arrangements as public, rights-sensitive assets. |
| `Create ChatGourdsPT 3D Gourd App` | `chatgourdspt/` and related creative app work. |
| `Add 3D Elevation Wind View` | `wind-terrain/`, including elevation layers and wind controls. |
| `Apply solar system menu patch` | Later timeline, Little Leaps, For Every Life, and other site follow-ups recorded in that thread. |

The ChatGPT project named **Vibe coding** is separate from this local Codex project. Its conversations are not automatically part of this repository's project history. If a future task needs those chats, check the accessible ChatGPT project/thread records separately and only bring in conversations clearly relevant to this repository.

## Public-safety and reuse notes

- This repository is public. Never commit credentials, private exports, or content meant only for authenticated users.
- There is no repository-wide license granting reuse rights. Follow bundled notices and do not imply the whole repository is open source.
- Consult `README.md` for the specific songbook rights caution. Treat third-party data and remote service behavior as project-specific and review each project's documentation.
