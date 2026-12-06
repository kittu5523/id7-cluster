# Changelog

## Kluster 0.4.0

- Three cockpit themes, from the Traycer boards D, E and F (layouts written by `tools/gen_kluster.js`):
  - **Glass Cockpit**: an airliner PFD: speed and rpm tapes (barber pole from the redline, magenta bug at the shift point) round a blue / brown horizon, a range tape, boost / oil / coolant dials, SHIFT / REV LIM / LOW FUEL / COLD ENG lights, a G-meter, outside temperature.
  - **Six Pack**: ten round instruments in panels: oil, coolant, speed, rpm, boost, a horizon, a lateral-g inclinometer, a G-meter, six annunciator lights and the gear with the ones either side.
  - **Fighter HUD**: green lines: pitch ladder and flight-path marker, speed and rpm scales, a range tape, g / boost / oil / coolant / gear / mode / outside temperature, SHIFT.
- The car has no heading, pitch or roll signal: the boards' heading tapes became a range tape and the compass a G-meter; the horizons move with the g-forces. DSC / LAUNCH (no signal) became LOW FUEL / COLD ENG.
- Engine: new widgets `gauge`, `horizon`, `tape`, `slip`, `annun` (shared/shaders.js, shared/hud.js header), text `litWhen`, tokens `{{gearPrev}}` / `{{gearNext}}`, virtual settings `usSpeed` / `usTemp` / `usPressure` for dials that print numbers in both unit systems.
- Checked on the bench (Windows, real GPU) with live demo data and with fixed values through the car's own signal paths (128 km/h, 7150 rpm, oil 136 C, coolant 118 C, 1.2 bar, 6 L fuel, 31 C outside, 0.45 g right turn under braking): every readout and light showed. Every new shader compiles (WebGL, GLSL ES 1.00) and is far under the known crash marks (`node tools/shader_budget.js --all`). Not yet on a car.

## Kluster 0.3.0

- Renamed the app to **Kluster** (id `kluster`).
- Only our own themes now: bimmer-lab's layouts and theme pictures are removed; the theme pickers offer Off and Neon. Neon is the default (and in Sport); Comfort and Eco Pro keep BMW's own cluster.

## Kittu Cluster 0.2.0

- New theme **Neon**: a 240-degree cyan-to-magenta rev ring round a big speed, the gear inside it, oil and water bars on the left, fuel and range on the right, the clock / range / outside temperature strip along the bottom. Checked on the bench (Windows); not yet on a car.

## Kittu Cluster 0.1.0

- Started from bimmer-lab's Cluster Themes 0.19.11 (https://github.com/bimmer-lab/apps, commit bfecc14), renamed to `kittu_cluster` so it can sit next to bimmer-lab's app on the car.
- Bench runs on Windows (named pipe instead of a socket file, `python` instead of `python3`).

bimmer-lab's own history is in their repository's CHANGELOG.md.
