'use strict';
/**
 * gen_kluster.js - writes Kluster's cockpit layouts (Traycer boards D, E, F) into apps/kluster/hud/layouts/:
 *   glass.json    D  glass cockpit: speed / rpm tapes round a blue-brown horizon, engine dials, annunciators, G-meter
 *   sixpack.json  E  analog six-pack: ten instruments in panels
 *   fighter.json  F  fighter HUD: green lines, tapes, a pitch ladder
 * Edit this file and run it (node tools/gen_kluster.js), not the JSON.
 *
 * The car's limits it keeps to (shared/visible.js, docs/DEVELOPING.md): the hood hides the panel's top corners (y 273 at the
 * left edge, 240 at the right, near 0 in the middle), BMW's bottom strip starts at y 660 (left uncovered, its gear letter
 * and lights stay BMW's), and the middle top (x 760-1160, y < 110) sits under the driver camera on newer cars.
 * No heading signal exists on the car: the boards' heading tapes became a range tape, the compass a G-meter, and the DSC /
 * LAUNCH lights LOW FUEL / COLD ENG (decided with the owner, Dec 6 2026). Pitch and roll come from the g-forces.
 * Effects go first in each file (the engine packs the text that follows into few sheets); "conn" spreads the effect
 * layers over connections so none passes cluster-render's 8 layers per connection.
 */
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'apps', 'kluster', 'hud', 'layouts');
const FONT_H = {};   // cell heights of the baked fonts, so a text box is exactly one line tall
fs.readdirSync(path.join(__dirname, '..', 'apps', 'kluster', 'hud', 'fonts')).forEach((f) => {
    const j = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'apps', 'kluster', 'hud', 'fonts', f), 'utf8'));
    FONT_H[f.replace('.json', '')] = (j.metrics || j).cellHeight;
});

const R = Math.round;
/** A text widget, its box one line of the font tall. */
function text(id, x, y, w, str, font, color, align, extra) {
    if (!FONT_H[font]) throw new Error('no font ' + font);
    return Object.assign({ id, type: 'text', z: 5, x: R(x), y: R(y), w: R(w), h: FONT_H[font], text: str, font, color, align: align || 'center' }, extra || {});
}
/** Text centred on (cx, cy). */
function textAt(id, cx, cy, w, str, font, color, extra) {
    return text(id, cx - w / 2, cy - FONT_H[font] / 2, w, str, font, color, 'center', extra);
}
/** The printed numbers round a dial: labels[i] at its share of min..max, at radius rl from the centre (target px). */
function dialLabels(prefix, cx, cy, rl, start, sweep, min, max, labels, font, color, extra, w) {
    return labels.map((v, i) => {
        const a = (start + (v - min) / (max - min) * sweep) * Math.PI / 180;
        const s = String(v);
        return textAt(prefix + i, cx + Math.sin(a) * rl, cy - Math.cos(a) * rl, w || 64, s, font, color, extra);
    });
}

/* ------------------------------------------------------------------ D: glass cockpit ------------------------------------------------------------------ */
function glass() {
    const W = [];
    const top = 96, bot = 548;                       // the tapes' and horizon's span
    const boxes = [
        { x: 560, y: 22, w: 820, h: 40, border: 2, radius: 3 },              // the top bar
        { x: 255, y: 300, w: 112, h: 52, border: 2 },                        // boost readout
        { x: 150, y: 552, w: 72, h: 40, border: 2 },                         // oil readout
        { x: 354, y: 552, w: 72, h: 40, border: 2 },                         // coolant readout
        { x: 896, y: 553, w: 128, h: 40, border: 2 },                        // range readout
    ];
    W.push({ id: 'frame', type: 'boxes', class: 'content', z: 0, x: 0, y: 0, w: 1920, h: 660, color: 'bg', fill: 'bg', line: 'dim', boxes });
    // middle: horizon between the speed and rpm tapes, the range tape under it
    W.push({ id: 'att', type: 'horizon', class: 'content', z: 2, x: 682, y: top, w: 556, h: bot - top, style: 'glass', radius: 16,
        ppd: 6, lineW: 2, symScale: 1, sky: 'sky', ground: 'ground', line: 'fg', sym: 'yellow', rollK: 35, pitchK: 12, conn: 1 });
    W.push({ id: 'spd_tape', type: 'tape', class: 'content', z: 2, x: 548, y: top, w: 124, h: bot - top, signal: 'speed', unit: 'speed',
        upp: 0.25, minor: 5, major: 10, step: 20, min: 0, max: 400, maxUs: 250, side: 1, numOff: 28, font: 'scale', glyphH: 24,
        box: [92, 50], bg: 'tape', color: 'fg', conn: 1 });
    W.push({ id: 'rpm_tape', type: 'tape', class: 'content', z: 2, x: 1248, y: top, w: 132, h: bot - top, signal: 'rpm',
        upp: 10, minor: 250, major: 500, step: 500, min: 0, max: 9000, side: -1, numOff: 28, font: 'scale', glyphH: 24, res: 10,
        box: [112, 50], barber: true, bug: 'shift', bg: 'tape', color: 'fg', bugColor: 'magenta', conn: 1 });
    W.push({ id: 'rng_tape', type: 'tape', class: 'content', z: 2, x: 682, y: 597, w: 556, h: 58, signal: 'range', unit: 'dist',
        upp: 0.2, minor: 5, major: 10, step: 20, min: 0, max: 2000, orient: 'h', side: 1, numOff: 26, font: 'scale', glyphH: 22,
        bg: 'tape', color: 'fg', conn: 1 });
    // left: the engine dials (filled sector, as the board)
    const eng = (id, cx, cy, r, sig, unit, min, max, minUs, maxUs, bands) => ({ id, type: 'gauge', class: 'content', z: 2,
        x: cx - r - 4, y: cy - r - 4, w: 2 * r + 8, h: 2 * r + 8, signal: sig, unit, min, max, minUs, maxUs, style: 'sector',
        start: 240, sweep: 220, majors: 4, minors: 1, line: 'fg', fill: 'gfill', needle: 'fg', bands, conn: 2 });
    const warn = [[0.80, 0.84, 'yellow', 0.84, 1.0], [0.90, 0.94, 'hot', 0.84, 1.0]];
    W.push(eng('boost', 240, 305, 122, 'boost', 'pressure', -1, 2, -15, 30, warn));
    W.push(eng('oil', 145, 548, 80, 'oil', 'temp', 40, 150, 100, 300, warn));
    W.push(eng('clt', 349, 548, 80, 'coolant', 'temp', 40, 130, 100, 270, warn));
    // right: annunciators and the G-meter
    // two by two below the hood line (the board's row of three ran under it, and LOW FUEL / COLD ENG need the width)
    const lights = [
        { x: 1470, y: 192, w: 196, h: 38, when: 'shift', tone: 'amber', label: 'SHIFT' },
        { x: 1676, y: 192, w: 196, h: 38, when: 'revlim', tone: 'red', label: 'REV LIM' },
        { x: 1470, y: 236, w: 196, h: 38, when: 'lowfuel', tone: 'amber', label: 'LOW FUEL' },
        { x: 1676, y: 236, w: 196, h: 38, when: 'cold', tone: 'amber', label: 'COLD ENG' },
    ];
    W.push({ id: 'annun', type: 'annun', class: 'content', z: 2, x: 1470, y: 192, w: 402, h: 82, lights: lights.map((l) => ({ x: l.x, y: l.y, w: l.w, h: l.h, when: l.when, tone: l.tone })),
        off: 'well', frame: 'line', radius: 4, border: 2, conn: 2 });
    W.push({ id: 'gload', type: 'gmeter', class: 'content', z: 2, x: 1560, y: 306, w: 250, h: 250, line: 'dim', dot: 'magenta', envColor: 'cyan', conn: 2 });
    // text
    W.push(text('bar_mode', 580, 24, 190, '{{mode}}', 'unit', 'green'));
    W.push(text('bar_gear', 775, 24, 190, 'GEAR {{gearnum}}', 'unit', 'green'));
    W.push(text('bar_clock', 970, 24, 190, '{{time}}', 'unit', 'fg'));
    W.push(text('bar_shift', 1165, 24, 200, 'SHIFT {{shiftAt}}', 'unit', 'magenta'));
    W.push(text('spd_unit', 548, 66, 124, '{{u:speed}}', 'head', 'dim'));
    W.push(text('spd_val', 562, 322 - FONT_H.small / 2 + 2, 92, '{{speed}}', 'small', 'fg'));
    W.push(text('shift_val', 1248, 66, 132, '{{shiftAt}}', 'head', 'magenta'));
    W.push(text('rpm_val', 1258, 322 - FONT_H.small / 2 + 2, 112, '{{rpm}}', 'small', 'fg'));
    W.push(text('rpm_lbl', 1248, 556, 132, 'RPM', 'head', 'dim'));
    W.push(text('rng_lbl', 682, 560, 200, 'RANGE', 'head', 'dim', 'left'));
    W.push(text('rng_val', 896, 555, 128, '{{range}} {{u:distLc}}', 'r_label', 'fg'));
    W.push(text('eng_title', 180, 140, 120, 'ENGINE', 'head', 'dim'));
    W.push(text('boost_val', 255, 307, 112, '{{boost}}', 'small', 'fg', 'center', { fit: ['unit'] }));
    W.push(text('boost_lbl', 140, 432, 200, 'BOOST {{u:boost}}', 'head', 'dim'));
    W.push(text('oil_val', 150, 555, 72, '{{oil}}', 'r_label', 'fg'));
    W.push(text('clt_val', 354, 555, 72, '{{coolant}}', 'r_label', 'fg'));
    W.push(text('oil_lbl', 85, 628, 120, 'OIL {{u:temp}}', 'head', 'dim'));
    W.push(text('clt_lbl', 289, 628, 120, 'CLT {{u:temp}}', 'head', 'dim'));
    lights.forEach((l, i) => W.push(textAt('annun_l' + i, l.x + l.w / 2, l.y + l.h / 2, l.w - 6, l.label, 'head', 'dim', { litWhen: l.when, litColor: 'ink' })));
    W.push(text('g_title', 1480, 282, 200, 'G LOAD', 'head', 'dim', 'left'));
    W.push(text('g_vals', 1480, 566, 400, 'LAT {{gSide}}  LON {{gFwd}}', 'r_label', 'fg', 'left'));
    W.push(text('oat_lbl', 1480, 606, 80, 'OAT', 'r_label', 'dim', 'left'));
    W.push(text('oat_val', 1560, 606, 200, '{{ambientN}}{{u:temp}}', 'r_label', 'cyan', 'left'));
    return {
        schemaVersion: 2, name: 'Glass Cockpit', packWaste: 3, theme: 'glass',
        _about: 'Glass cockpit (Traycer board D), written by tools/gen_kluster.js: speed and rpm tapes (barber pole from the redline, magenta bug at the shift point) round a horizon moved by the g-forces, a range tape under it in place of the heading tape (no heading signal), boost / oil / coolant dials, SHIFT / REV LIM / LOW FUEL / COLD ENG lights, a G-meter, outside temperature.',
        widgets: W,
    };
}

/* ------------------------------------------------------------------ E: analog six-pack ------------------------------------------------------------------ */
function sixpack() {
    const W = [];
    const P = {
        oil: [40, 230, 290, 208], clt: [40, 447, 290, 208],
        spd: [380, 54, 340, 294], lat: [380, 357, 340, 298],
        att: [790, 54, 340, 294], gld: [790, 357, 340, 298],
        rpm: [1200, 54, 340, 294], bst: [1200, 357, 340, 298],
        ann: [1590, 200, 290, 228], gear: [1590, 437, 290, 218],
    };
    const ctr = (p) => [p[0] + p[2] / 2, p[1] + p[3] / 2];
    const boxes = Object.keys(P).map((k) => ({ x: P[k][0], y: P[k][1], w: P[k][2], h: P[k][3], border: 2, radius: 12 }));
    boxes.push({ x: 1665, y: 505, w: 140, h: 98, border: 3, radius: 6 });                 // the gear window
    W.push({ id: 'panels', type: 'boxes', class: 'content', z: 0, x: 0, y: 0, w: 1920, h: 660, color: 'bg', fill: 'panel', line: 'line', boxes });
    const dial = (id, p, r, sig, unit, min, max, minUs, maxUs, majors, minors, bands, extra) => {
        const c = ctr(p);
        return Object.assign({ id, type: 'gauge', class: 'content', z: 2, x: R(c[0] - r - 6), y: R(c[1] - r - 6), w: 2 * r + 12, h: 2 * r + 12,
            signal: sig, unit, min, max, minUs, maxUs, style: 'needle', start: 220, sweep: 280, majors, minors,
            face: 'face', ring: 'line', line: 'fg', needle: 'fg', bands, conn: 1 }, extra || {});
    };
    const G = 'green', Y = 'yellow';
    // One connection per region of the panel, and each instrument's text at its own z, so every text sheet covers only its
    // own instrument (one panel-wide sheet cost 10 MiB of cluster-render's 16): 0 the right column, 1 the left two columns (the lateral-g text on 2:
    // 1 is full), 2 the middle, 3 rpm and boost.
    W.push(dial('oil', P.oil, 94, 'oil', 'temp', 50, 150, 100, 300, 4, 5, [[0.2, 0.6, G, 0.9, 0.98], [0.62, 0.85, Y, 0.9, 0.98], [0.86, 1, 'hot', 0.9, 0.98]]));
    W.push(dial('clt', P.clt, 94, 'coolant', 'temp', 50, 130, 120, 270, 4, 5, [[0.3, 0.7, G, 0.9, 0.98], [0.72, 0.88, Y, 0.9, 0.98], [0.88, 1, 'hot', 0.9, 0.98]]));
    W.push(dial('spd', P.spd, 136, 'speed', 'speed', 0, 260, 0, 160, 13, 2, [[0.15, 0.6, G, 0.9, 0.97], [0.6, 0.77, Y, 0.9, 0.97], [0.92, 0.935, 'hot', 0.8, 0.97]]));
    W.push(dial('rpm', P.rpm, 136, 'rpm', null, 0, 8000, 0, 8000, 8, 5, [[0.12, 0.7, G, 0.9, 0.97]], { redline: true, conn: 3 }));
    W.push(dial('bst', P.bst, 136, 'boost', 'pressure', -1, 2, -10, 30, 6, 2, [[0.33, 0.8, G, 0.9, 0.97], [0.83, 1, Y, 0.9, 0.97]], { conn: 3 }));
    const ac = ctr(P.att);
    W.push({ id: 'att', type: 'horizon', class: 'content', z: 2, x: R(ac[0] - 140), y: R(ac[1] - 140), w: 280, h: 280, style: 'round',
        ppd: 5, lineW: 2, symScale: 1, sky: 'sky', ground: 'ground', line: 'fg', sym: 'orange', rollK: 35, pitchK: 12, conn: 2 });
    W.push({ id: 'slip', type: 'slip', class: 'content', z: 2, x: 400, y: 440, w: 300, h: 140, center: [150, -80], r: 200, half: 22,
        tube: 'track', ball: 'fg', line: 'fg', max: 0.6, conn: 1 });
    const gc = ctr(P.gld);
    W.push({ id: 'gload', type: 'gmeter', class: 'content', z: 2, x: R(gc[0] - 128), y: R(gc[1] - 128), w: 256, h: 256, line: 'dim', dot: 'orange', envColor: 'green', conn: 2 });
    const lights = [
        ['SHIFT', 'shift', 'amber'], ['REV LIM', 'revlim', 'red'],
        ['LOW FUEL', 'lowfuel', 'amber'], ['COLD ENG', 'cold', 'amber'],
        ['OIL HOT', 'oilhot', 'red'], ['CLT HOT', 'clthot', 'red'],
    ].map((l, i) => ({ x: 1605 + (i % 2) * 135, y: 236 + Math.floor(i / 2) * 54, w: 125, h: 46, label: l[0], when: l[1], tone: l[2] }));
    W.push({ id: 'annun', type: 'annun', class: 'content', z: 2, x: 1605, y: 236, w: 260, h: 154, lights: lights.map((l) => ({ x: l.x, y: l.y, w: l.w, h: l.h, when: l.when, tone: l.tone })),
        off: 'well', frame: 'line', radius: 4, border: 2, conn: 0 });
    // Dial numbers come in two sets where the unit can change: metric shown with "!us...", US with "us...". The small
    // oil / coolant dials print only the bottom, middle and top mark (their titles sit above the hub).
    const OC = { conn: 1, z: 5 }, SP = { conn: 1, z: 6 }, LG = { conn: 2, z: 6 }, GL = { conn: 2, z: 5 }, RP = { conn: 3, z: 5 }, BS = { conn: 3, z: 6 },
        AN = { conn: 0, z: 5 }, GR = { conn: 0, z: 6 };
    const lab = (pfx, p, r, min, max, vals, font, ex) => { const c = ctr(p); return dialLabels(pfx, c[0], c[1], r, 220, 280, min, max, vals, font, 'fg', ex); };
    const tg = (g, toggle) => Object.assign({ toggle }, g);
    W.push(...lab('oil_n', P.oil, 66, 50, 150, [50, 100, 150], 'b_label', tg(OC, '!usTemp')));
    W.push(...lab('oil_u', P.oil, 66, 100, 300, [100, 200, 300], 'b_label', tg(OC, 'usTemp')));
    W.push(...lab('clt_n', P.clt, 66, 50, 130, [50, 90, 130], 'b_label', tg(OC, '!usTemp')));
    W.push(...lab('clt_u', P.clt, 66, 120, 270, [120, 195, 270], 'b_label', tg(OC, 'usTemp')));
    W.push(...lab('spd_n', P.spd, 98, 0, 260, [0, 40, 80, 120, 160, 200, 240], 'r_label', tg(SP, '!usSpeed')));
    W.push(...lab('spd_u', P.spd, 98, 0, 160, [0, 20, 40, 60, 80, 100, 120, 140, 160], 'r_label', tg(SP, 'usSpeed')));
    W.push(...lab('rpm_n', P.rpm, 98, 0, 8, [0, 1, 2, 3, 4, 5, 6, 7, 8], 'r_label', RP));
    W.push(...lab('bst_n', P.bst, 98, -1, 2, ['-1', '-0.5', '0', '0.5', '1', '1.5', '2'].map(Number), 'r_label', tg(BS, '!usPressure')));
    W.push(...lab('bst_u', P.bst, 98, -10, 30, [-10, 0, 10, 20, 30], 'r_label', tg(BS, 'usPressure')));
    const lbl = (id, p, dy, s, font, color, g) => { const c = ctr(p); return textAt(id, c[0], c[1] + dy, 180, s, font, color, g); };
    W.push(lbl('oil_t', P.oil, -34, 'OIL {{u:temp}}', 'm_label', 'dim', OC));
    W.push(lbl('clt_t', P.clt, -34, 'CLT {{u:temp}}', 'm_label', 'dim', OC));
    W.push(lbl('spd_t', P.spd, 52, '{{u:speed}}', 'head', 'dim', SP));
    W.push(lbl('rpm_t', P.rpm, -44, 'RPM x1000', 'r_label', 'dim', RP));
    W.push(textAt('rpm_val', 1370, 282, 112, '{{rpm}}', 'r_label', 'fg', RP));
    W.push(lbl('bst_t', P.bst, -52, 'BOOST', 'head', 'dim', BS));
    W.push(lbl('bst_unit', P.bst, -28, '{{u:boost}}', 'head', 'dim', BS));
    W.push(textAt('lat_t', 550, 392, 160, 'LAT G', 'head', 'dim', LG));
    W.push(textAt('lat_l', 452, 470, 40, 'L', 'unit', 'fg', LG));
    W.push(textAt('lat_r', 648, 470, 40, 'R', 'unit', 'fg', LG));
    W.push(textAt('lat_v', 550, 612, 200, '{{gSide}} g', 'r_label', 'fg', LG));
    W.push(textAt('g_t', 960, 368, 200, 'G LOAD', 'b_label', 'dim', GL));
    W.push(textAt('g_v', 960, 645, 300, 'LAT {{gSide}}  LON {{gFwd}}', 'b_label', 'fg', GL));
    W.push(textAt('ann_t', 1735, 218, 260, 'ANNUNCIATOR', 'b_label', 'dim', AN));
    lights.forEach((l, i) => W.push(textAt('annun_l' + i, l.x + l.w / 2, l.y + l.h / 2, l.w - 6, l.label, 'head', 'dim', Object.assign({ litWhen: l.when, litColor: 'ink' }, AN))));
    W.push(textAt('oat', 1735, 408, 260, 'OAT {{ambientN}}{{u:temp}}', 'm_label', 'fg', AN));
    W.push(textAt('gear_t', 1735, 459, 200, 'GEAR', 'head', 'dim', GR));
    W.push(textAt('gear_p', 1735, 488, 100, '{{gearPrev}}', 'm_mid', 'dim', GR));
    W.push(textAt('gear_c', 1735, 554, 130, '{{gearnum}}', 'n_gear', 'fg', Object.assign({ hotWhen: 'now' }, GR)));
    W.push(textAt('gear_n', 1735, 620, 100, '{{gearNext}}', 'm_mid', 'dim', GR));
    return {
        schemaVersion: 2, name: 'Six Pack', packWaste: 3, theme: 'sixpack',
        _about: 'Analog six-pack (Traycer board E), written by tools/gen_kluster.js: oil, coolant, speed, rpm and boost dials, a round horizon moved by the g-forces, a lateral-g inclinometer, a G-meter in place of the compass (no heading signal), six annunciator lights and the gear with the ones either side. Panels moved below the hood line; BMW\'s bottom strip left uncovered.',
        widgets: W,
    };
}

/* ------------------------------------------------------------------ F: fighter HUD ------------------------------------------------------------------ */
function fighter() {
    const W = [];
    const boxes = [
        { x: 900, y: 16, w: 120, h: 42, border: 2 },          // range readout
        { x: 440, y: 342, w: 104, h: 50, border: 2 },         // speed readout
        { x: 1376, y: 342, w: 124, h: 50, border: 2 },        // rpm readout
    ];
    W.push({ id: 'frame', type: 'boxes', class: 'content', z: 0, x: 0, y: 0, w: 1920, h: 660, color: 'bg', fill: 'well', line: 'fg', boxes });
    W.push({ id: 'att', type: 'horizon', class: 'content', z: 2, x: 600, y: 132, w: 720, h: 468, style: 'hud', ppd: 8, lineW: 2,
        symScale: 1.2, line: 'fg', sym: 'fg', rollK: 35, pitchK: 12, conn: 1 });
    W.push({ id: 'rng_tape', type: 'tape', class: 'content', z: 2, x: 700, y: 62, w: 520, h: 54, signal: 'range', unit: 'dist',
        upp: 0.2, minor: 5, major: 10, step: 20, min: 0, max: 2000, orient: 'h', side: 1, numOff: 26, font: 'scale', glyphH: 22,
        style: 'hud', color: 'fg', conn: 1 });
    W.push({ id: 'spd_tape', type: 'tape', class: 'content', z: 2, x: 550, y: 150, w: 40, h: 434, signal: 'speed', unit: 'speed',
        upp: 0.4, minor: 5, major: 10, step: 0, min: 0, max: 400, maxUs: 250, side: -1, style: 'hud', color: 'fg', conn: 1 });
    W.push({ id: 'rpm_tape', type: 'tape', class: 'content', z: 2, x: 1326, y: 150, w: 44, h: 434, signal: 'rpm',
        upp: 10, minor: 250, major: 1000, step: 0, min: 0, max: 9000, side: 1, style: 'hud', bug: 'shift', res: 10, color: 'fg', bugColor: 'fg', conn: 1 });
    W.push({ id: 'shift', type: 'annun', class: 'content', z: 2, x: 890, y: 606, w: 140, h: 46,
        lights: [{ x: 890, y: 606, w: 140, h: 46, when: 'shift', tone: 'amber' }], off: 'well', frame: 'fg', radius: 2, border: 2, conn: 1 });
    W.push(text('rng_val', 900, 18, 120, '{{range}}', 'unit', 'fg'));
    W.push(text('rng_u', 1026, 24, 80, '{{u:dist}}', 'head', 'dim', 'left'));
    W.push(text('spd_val', 440, 349, 104, '{{speed}}', 'unit', 'fg'));
    W.push(text('spd_u', 440, 398, 104, '{{u:speed}}', 'head', 'fg'));
    W.push(text('rpm_val', 1376, 349, 124, '{{rpm}}', 'unit', 'fg'));
    W.push(text('rpm_u', 1376, 398, 124, 'RPM', 'head', 'fg'));
    W.push(text('sft', 1376, 300, 124, 'SFT {{shiftAt}}', 'head', 'dim', 'left'));
    W.push(text('l1', 300, 488, 260, 'G {{gSide}}', 'unit', 'fg', 'left'));
    W.push(text('l2', 300, 530, 260, 'BST {{boost}}', 'unit', 'fg', 'left'));
    W.push(text('l3', 300, 572, 260, 'OIL {{oil}}', 'unit', 'fg', 'left'));
    W.push(text('l4', 300, 614, 260, 'CLT {{coolant}}', 'unit', 'fg', 'left'));
    W.push(text('r1', 1460, 488, 300, 'GEAR {{gearnum}}', 'unit', 'fg', 'left'));
    W.push(text('r2', 1460, 530, 300, '{{mode}}', 'unit', 'fg', 'left'));
    W.push(text('r3', 1460, 572, 300, 'OAT {{ambientN}}', 'unit', 'fg', 'left'));
    W.push(text('r4', 1460, 614, 300, 'LON {{gFwd}}', 'unit', 'fg', 'left'));
    W.push(textAt('shift_t', 960, 629, 130, 'SHIFT', 'unit', 'dim', { litWhen: 'shift', litColor: 'ink' }));
    return {
        schemaVersion: 2, name: 'Fighter HUD', packWaste: 3, theme: 'fighter',
        _about: 'Fighter HUD (Traycer board F), written by tools/gen_kluster.js: green lines on black, a pitch ladder and flight-path marker moved by the g-forces, speed and rpm scales with readouts (the shift point as a caret), a range tape on top in place of the heading tape (no heading signal), g, boost, oil, coolant, gear, drive mode and outside temperature, SHIFT lit at the shift point.',
        widgets: W,
    };
}

const out = { glass: glass(), sixpack: sixpack(), fighter: fighter() };
Object.keys(out).forEach((k) => {
    // the engine refuses a layout with two widgets of one id; catch it here instead of on the car
    const seen = new Set();
    out[k].widgets.forEach((w) => { if (seen.has(w.id)) throw new Error(k + ': two widgets are called "' + w.id + '"'); seen.add(w.id); });
    fs.writeFileSync(path.join(OUT, k + '.json'), JSON.stringify(out[k], null, 2) + '\n');
    console.log(k + '.json: ' + out[k].widgets.length + ' widgets');
});
