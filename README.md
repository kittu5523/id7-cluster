<h1 align="center">id7-cluster</h1>

<p align="center">Custom instrument-cluster themes for BMW <b>iDrive 7</b> head units (MGU), installed through the community MGU Store.</p>

> **iDrive 7 only.** Whole-cluster themes draw on cluster-render's 1920x720 `panel` target, which does not exist on iDrive 8. This source declares `"mguHmi": ["ID7"]`.

## Kluster

Redraws the whole instrument cluster in one of our own themes. Pick the theme on the center screen, or let it follow the SPORT / COMFORT / ECO PRO buttons. [Read more](apps/kluster/README.md)

**Neon**: a cyan-to-magenta rev ring round a big speed, with oil, water and fuel bars.
<p align="center"><img src="docs/images/cluster-neon.png" width="900" alt="Neon theme (bench)"></p>

**Glass Cockpit**: an airliner PFD: speed and rpm tapes round a horizon, engine dials, caution lights, a G-meter.
<p align="center"><img src="docs/images/cluster-glass.png" width="900" alt="Glass Cockpit theme (bench)"></p>

**Six Pack**: ten round analog instruments in panels.
<p align="center"><img src="docs/images/cluster-sixpack.png" width="900" alt="Six Pack theme (bench)"></p>

**Fighter HUD**: green lines on black, pitch ladder and tapes.
<p align="center"><img src="docs/images/cluster-fighter.png" width="900" alt="Fighter HUD theme (bench)"></p>

The car sends no heading, pitch or roll, so the cockpit horizons move with the g-forces, and a range tape stands where an aircraft shows its heading.

## Install

1. Install **cluster-render** first, from the `robertnisipeanu/idrive-apps` Store source (0.5.1 or newer).
2. In the Store, go to **Settings, Add source**, enter **`kittu5523/id7-cluster`**, and install **Kluster**.
3. Open **Kluster** from the apps menu on the center screen and pick a theme.
4. The head unit's clock runs on UTC, so set **Settings, Time zone (clock)** to your zone once.
5. Use one cluster app at a time: if bimmer-lab's **Cluster Themes** (or another cluster app) is installed, set it to **Off (BMW's own cluster)**.

The Store builds the app on the car from this repo. No BMW code is in it.

## Use at your own risk

This is an unofficial hobby project. It is not made, approved or supported by BMW.

- Installing apps that don't come from BMW on your head unit is done at your own risk and may affect your warranty.
- The app only reads data from the car. It never writes to or changes any control unit.
- A theme draws over BMW's own cluster. Readouts are for information only: always follow BMW's own warnings. If anything looks wrong, pick **Off** and BMW's cluster comes back.
- Don't set up or change the app while driving.

## Developing

Preview a theme on a PC, no car needed:

```sh
node bench/server.js        # then open http://localhost:8078
```

Needs Node and Python on PATH. Layouts live in `apps/kluster/hud/layouts/`, colours in `shared/hud_themes.js`; see [docs/DEVELOPING.md](docs/DEVELOPING.md) for the widget types and limits.

## Credits

Built on [bimmer-lab/apps](https://github.com/bimmer-lab/apps) (Cluster Themes 0.19.11, MIT): the drawing engine, the center-screen page and the bench are theirs.

- [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps): the MGU App Kit (MIT).
- [robertnisipeanu/idrive-apps](https://github.com/robertnisipeanu/idrive-apps): cluster-render, and `cluster_render_client.js` (MPL-2.0).
- Barlow, Michroma and Orbitron typefaces (SIL Open Font License).

## Licence

MIT. Third-party parts are listed in [apps/kluster/NOTICE](apps/kluster/NOTICE).
