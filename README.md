# Open İskenderun

A 3D model of İskenderun (Hatay, Türkiye) that runs in the browser: 45,095 buildings, every mapped street, and tools for questions a road map does not answer.

Made after [Open Cambridge](https://github.com/burhanazeem/open-cambridge), and it reuses some of its code (see Credits).

## What it does

- **Walk.** Drag to look, tap the ground to walk there, or use W A S D and the arrow keys. Stop and the turn buttons act the moment you press them.
- **Shady routes.** Pick two points and an hour. It compares the shortest walk with the shadiest one, using building and tree shadows.
- **10-minute walk.** See what is within ten minutes of any point, or colour the whole city by walking time to the nearest pharmacy, school, grocery and so on.
- **Since 2022.** Slide between satellite images from August 2022 and August 2026, see the city on 12 February 2023, six days after the first earthquakes, and see where the ground measurably changed.
- **Fix the map.** Count a building's floors and send a correction.

## Run it

There is no build step. Any static server works:

    python3 -m http.server 8000

For GitHub Pages: Settings → Pages → Deploy from a branch → `main`, `/ (root)`.

## How far to trust it

- **Outlines** are mapped. **Heights mostly are not**: 208 are recorded, 5,141 are measured from shadow length, and the other 39,745 are estimated from measured neighbours.
- Only 17 shadow heights could be checked against a recorded one. Half were within 1.9 m, and 10 were within one floor.
- Estimates tend to run low. Against the buildings with a recorded height, half were off by more than 3.4 m.
- Most outlines were last edited between February and May 2023. The model can show buildings that have since collapsed or been demolished. **It says nothing about whether a particular building survived.**
- Service listings are incomplete. A gap on the walking-time map can be a missing listing.
- Facades, balconies, rooms, vehicles, people and street furniture are illustration.

Do not use it for measurement, planning, damage assessment, safety or navigation.

## Correct a floor count

Click a building under **Fix the map**, set the floors you count, and send it. To fix it for everyone, add `building:levels` to the building on [OpenStreetMap](https://www.openstreetmap.org/).

## Layout

| Path | What it is |
|---|---|
| `index.html` | Page, styles, About text |
| `js/` | `core` data and geometry, `look` light and materials, `facade` buildings, `city` atlas, `street` street level, `walker` movement, `tools` routes and walking time, `main` interface |
| `data/` | Everything the page loads |
| `pipeline/` | Python scripts that made `data/`, in order |
| `vendor/open-cambridge/` | Files reused from Open Cambridge, with their licences |

The scripts in `pipeline/` were run step by step during development. They need the Maxar scene downloaded separately and are included to show the method, not as a one-command rebuild.

## Credits and licences

- **Code:** MIT, see `LICENSE`. `vendor/open-cambridge/` is by its own authors, also MIT, with its notices kept in that folder. [three.js](https://threejs.org) is loaded from jsDelivr (MIT).
- **Buildings, streets, land use, places:** [Overture Maps](https://overturemaps.org) release 2026-12-16, including © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and Microsoft building footprints. The derived files in `data/` (`buildings`, `roads`, `streets`, `names`, `extras`, `services`) are under the [ODbL](https://opendatacommons.org/licenses/odbl/).
- **12 February 2023 image (`data/aerial/`), roof colours and shadow heights:** [Maxar Open Data Program](https://www.maxar.com/open-data), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). **Non-commercial use only.**
- **2022 and 2026 images, change map:** contains modified Copernicus Sentinel data 2022 and 2026.
- **Trees:** Meta and World Resources Institute canopy height map (CC BY 4.0).
- **Ground cover:** © ESA WorldCover project 2021, contains modified Copernicus Sentinel data (CC BY 4.0).
- **Elevation:** [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/).
