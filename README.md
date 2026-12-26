# Open İskenderun

A 3D model of İskenderun (Hatay, Türkiye) that runs in the browser: 45,095 buildings, every mapped street, and tools for questions a road map does not answer.

Made after [Open Cambridge](https://github.com/burhanazeem/open-cambridge), and it reuses some of its code (see Credits).

## What it does

- **Walk.** Drag to look. Hold the stick, the arrows or W A S D to move, and let go to stop. Switch between walking, running and cycling with the button beside the stick or the R key. Tap the round map to open a big one, choose a place and go there. Or tap the ground to walk there; any touch stops you.
- **Stories.** 57 sourced stories pinned where they happened, 24 of them legends and gossip, marked as such, the origins of about 60 street names, 287 earthquakes since 1915 and the city in numbers. They also appear as you walk past. Settings can hide all stories, or only the legends and gossip.
- **Check a home.** Pick a building to see hours of sun on each side, from which floor the sea is visible, and how far things are on foot.
- **Shady routes.** Pick two points and an hour. It compares the shortest walk with the shadiest one, using building and tree shadows.
- **10-minute walk.** See what is within ten minutes of any point, or colour the whole city by walking time to the nearest pharmacy, school, grocery and so on.
- **Since 2022.** Slide between satellite images from August 2022 and August 2026, see the city on 12 February 2023, six days after the first earthquakes, see where the ground measurably changed, and play ten years of new building.
- **Three languages.** English, Turkish and Arabic, with a mirrored layout for Arabic. It starts in the browser's language and remembers the visitor's choice.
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
- **Stories and street names** were gathered by an AI, mostly from search summaries of the linked sources rather than the full texts. Check a source before quoting it.
- **Check a home** depends on the same heights, so treat its sun hours and sea views as estimates.
- Service listings are incomplete. A gap on the walking-time map can be a missing listing.
- Facades, balconies, rooms, vehicles, people and street furniture are illustration.

Do not use it for measurement, planning, damage assessment, safety or navigation.

## Correct a floor count

Click a building under **Fix the map**, set the floors you count, and send it. To fix it for everyone, add `building:levels` to the building on [OpenStreetMap](https://www.openstreetmap.org/).

## Correct a translation

Every text is one line in `data/words.json`: `[English, Turkish, Arabic]`. Change the line and reload. If you change an English text in the code or in `stories.json` or `origins.json`, change it there too, because the English text is the key. The translations were made by an AI and have not been checked by a native speaker. Street and place names stay as they are on the signs.

## Layout

| Path | What it is |
|---|---|
| `index.html` | Page, styles, About text |
| `js/` | `core` data and geometry, `look` light and materials, `facade` buildings, `city` atlas, `street` street level, `walker` movement, `tools` routes and walking time, `home` sun and sea view, `i18n` languages, `main` interface |
| `data/` | Everything the page loads |
| `pipeline/` | Python scripts that made `data/`, in order |
| `vendor/open-cambridge/` | Files reused from Open Cambridge, with their licences |

The scripts in `pipeline/` were run step by step during development. They need the Maxar scene downloaded separately and are included to show the method, not as a one-command rebuild.

## Credits and licences

- **Code:** MIT, see `LICENSE`. `vendor/open-cambridge/` is by its own authors, also MIT, with its notices kept in that folder. [three.js](https://threejs.org) is loaded from jsDelivr (MIT).
- **Buildings, streets, land use, places:** [Overture Maps](https://overturemaps.org) release 2026-12-16, including © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and Microsoft building footprints. The derived files in `data/` (`buildings`, `roads`, `streets`, `names`, `extras`, `services`) are under the [ODbL](https://opendatacommons.org/licenses/odbl/).
- **12 February 2023 image (`data/aerial/`), roof colours and shadow heights:** [Maxar Open Data Program](https://www.maxar.com/open-data), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). **Non-commercial use only.**
- **2022 and 2026 images, change map:** contains modified Copernicus Sentinel data 2022 and 2026.
- **New building 2016–2026:** [WSF Tracker](https://source.coop/mindearth/wsf), DLR and MindEarth (CC BY 4.0).
- **Earthquakes:** [USGS ComCat](https://doi.org/10.5066/F7MS3QZH) (public domain). Fifteen early events come from the ISC-GEM catalogue.
- **Trees:** Meta and World Resources Institute canopy height map (CC BY 4.0).
- **Ground cover:** © ESA WorldCover project 2021, contains modified Copernicus Sentinel data (CC BY 4.0).
- **Elevation:** [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/).

## Seafront

Building heights by the water follow a rule given by a local: at most two floors between the coast road and the sea, at most five in the first row across the road (`pipeline/12_seafront_heights.py`, run after step 7). Recorded heights are kept. The lamps, benches, palms, shrubs and grass along the seafront paths are illustration, not a survey.
