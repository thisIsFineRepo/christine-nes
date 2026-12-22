// Writes every runtime PNG from the painters. The manifest (assets/manifest.json) is hand-edited and
// never overwritten here; tools/validate.mjs checks that these files satisfy its frame contracts.
// Usage: node tools/build-assets.mjs [--only id,id]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pix, sheet } from './lib/pix.mjs';
import { STATES, REBUILD, DRIVE_ROWS } from './paint/states.mjs';
import { paintSide } from './paint/car-side.mjs';
import { renderChristine, renderChristineLights, renderVan } from './paint/car-drive.mjs';
import { paintFront, paintTitleWord, paintTitleBackdrop } from './paint/title.mjs';
import { CAST, paintCastSheet } from './paint/humans.mjs';
import { paintPortrait } from './paint/portraits.mjs';
import { paintGarage } from './paint/garage.mjs';
import { paintRoute } from './paint/road.mjs';
import { paintField, paintChristineFar } from './paint/chapter3.mjs';
import { paintLot, paintCabin, paintSeat, paintGlow, paintPeople } from './paint/chapter4.mjs';
import { paintAlley, paintAlleyFg } from './paint/chapter6.mjs';
import { paintStationSet, paintOfficePov, paintBayPov } from './paint/station.mjs';
import { paintDen } from './paint/chapter7.mjs';
import { paintArena, paintLoader } from './paint/chapter8.mjs';
import { paintYard, paintCube, paintCubeClose } from './paint/epilogue.mjs';
import { openHood } from './paint/hood.mjs';
import { paintBeigeFury, paintFactory, paintSchool, paintLeBayYard, paintSedan, paintCh1Props, paintForSale } from './paint/chapter1.mjs';
import { paintProps, paintExterior, paintStation, paintRoadAhead } from './paint/chapter2.mjs';
import { paintBurningSide, paintBurningFront, renderBurningDrive, renderScorchedDrive, BURN_FRAMES } from './paint/burning.mjs';
import { paintFont, paintSparks, paintSmoke, paintGlints, paintRain, paintFrame, paintDash } from './paint/fx-ui.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const A = p => path.join(ROOT, 'assets', p);
const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const want = id => !only.length || only.includes(id);
const t0 = Date.now();
const done = [];
const out = (id, file, img) => { if (!want(id)) return; img.save(A(file)); done.push(`${id.padEnd(18)} ${file} ${img.w}x${img.h}`); };

// --- Christine, garage scale ---
const GARAGE_ORDER = ['neglected', 'restoring', 'pristine', 'light', 'damaged', 'mangled'];
out('christine_garage', 'vehicles/christine-garage.png', sheet([...GARAGE_ORDER.map(k => paintSide(STATES[k])), paintSide(STATES.restoring2), new Pix(128, 64)], 8));
out('christine_regeneration', 'vehicles/christine-rebuild.png', sheet(REBUILD.map(s => paintSide(s)), 8));
out('christine_garage_lights', 'vehicles/christine-garage-lights.png', sheet([paintSide(STATES.pristine, { lightsLayer: true }), paintSide(STATES.damaged, { lightsLayer: true }), paintSide(STATES.mangled, { lightsLayer: true })], 3));

// --- Christine, road scale: 16 headings x 10 condition rows ---
if (want('christine_drive') || want('christine_lights')) {
  const frames = [], lights = [];
  for (const [, s] of DRIVE_ROWS) for (let h = 0; h < 16; h++) frames.push(s === 'burning' ? renderScorchedDrive(h) : renderChristine(s, h));
  for (let h = 0; h < 16; h++) lights.push(renderChristineLights(STATES.pristine, h));
  for (let h = 0; h < 16; h++) lights.push(renderChristineLights(STATES.mangled, h));
  out('christine_drive', 'vehicles/christine-drive.png', sheet(frames, 16));
  out('christine_lights', 'vehicles/christine-lights.png', sheet(lights, 16));
}
out('dairy_van', 'vehicles/dairy-van.png', sheet([...Array(16)].map((_, h) => renderVan(h)), 16));

// --- Title ---
out('christine_front', 'vehicles/christine-front.png', sheet([paintFront(), paintFront({ lit: true })], 2));
out('title_word', 'ui/christine-title.png', paintTitleWord());
out('title_backdrop', 'backgrounds/title.png', paintTitleBackdrop());

// --- Cast ---
for (const [k, id, file] of [['arnieEarly', 'arnie_early', 'arnie-early'], ['arnieLate', 'arnie_transformed', 'arnie-transformed'], ['darnell', 'darnell', 'darnell']]) {
  out(id, `characters/${file}.png`, paintCastSheet(CAST[k]));
  out(`${id}_portrait`, `portraits/${file}.png`, paintPortrait(k));
}
for (const [k, id, file] of [['dennis', 'dennis', 'dennis'], ['lebay', 'lebay', 'lebay'], ['worker', 'worker_1957', 'worker-1957']]) out(id, `characters/${file}.png`, paintCastSheet(CAST[k]));
// portraits
out('dennis_portrait', 'portraits/dennis.png', paintPortrait('dennis'));
out('lebay_portrait', 'portraits/lebay.png', paintPortrait('lebay'));
out('leigh_portrait', 'portraits/leigh.png', paintPortrait('leigh'));

// --- Prologue + Chapter 1 ---
out('factory_day', 'backgrounds/factory-1957.png', paintFactory());
out('factory_night', 'backgrounds/factory-1957-night.png', paintFactory({ night: true }));
out('fury_beige', 'vehicles/fury-1958-beige.png', paintBeigeFury());
// the line inspection: hoods up on every car; Christine's comes down (open, three slam frames, then 4: rod slipped, hanging)
out('fury_beige_open', 'vehicles/fury-1958-beige-open.png', paintBeigeFury(img => openHood(img, 50)));
out('christine_hood', 'vehicles/christine-hood.png', sheet([openHood(paintSide(STATES.pristine), 50), ...[30, 14, 4, 44].map(d => openHood(paintSide(STATES.pristine), d, { rod: false }))], 5));
out('rockbridge_high', 'backgrounds/rockbridge-high.png', paintSchool());
out('lebay_yard', 'backgrounds/lebay-yard.png', paintLeBayYard());
out('dennis_car', 'vehicles/dennis-car.png', paintSedan());
out('ch1_props', 'props/chapter1-items.png', paintCh1Props());
out('christine_for_sale', 'vehicles/christine-for-sale.png', paintForSale());

// --- Chapter 3 ---
for (const [k, id, file] of [['leigh', 'leigh', 'leigh'], ['dennisFootball', 'dennis_football', 'dennis-football'], ['opponent', 'opponent', 'opponent']]) out(id, `characters/${file}.png`, paintCastSheet(CAST[k]));
out('rockbridge_field', 'backgrounds/rockbridge-field.png', paintField());
// --- Epilogue ---
out('yard', 'backgrounds/salvage-yard.png', paintYard());
out('cube', 'vehicles/christine-cube.png', paintCube());
out('cube_close', 'backgrounds/christine-cube-close.png', paintCubeClose());
// --- Chapter 8 ---
out('arena', 'backgrounds/darnell-arena.png', paintArena());
out('loader', 'vehicles/loader.png', paintLoader());
// --- Chapter 7 ---
out('den', 'backgrounds/darnell-den.png', paintDen());
// --- Chapter 6 ---
out('alley', 'backgrounds/decatur-alley.png', paintAlley());
out('alley_fg', 'backgrounds/decatur-alley-fg.png', paintAlleyFg());
out('station', 'backgrounds/station-forecourt.png', paintStationSet());
out('station_pov_office', 'backgrounds/station-pov-office.png', paintOfficePov());
out('station_pov_bay', 'backgrounds/station-pov-bay.png', paintBayPov());
out('junkins', 'characters/junkins.png', paintCastSheet(CAST.junkins));
out('junkins_portrait', 'portraits/junkins.png', paintPortrait('junkins'));
// --- Chapter 4 ---
out('drivein_lot', 'backgrounds/drivein-lot.png', paintLot());
out('cabin', 'backgrounds/fury-cabin.png', paintCabin());
out('cabin_seat', 'backgrounds/fury-cabin-seat.png', paintSeat());
out('cabin_glow', 'effects/fury-cabin-glow.png', paintGlow());
out('cabin_people', 'characters/cabin-people.png', paintPeople());
out('patron', 'characters/patron.png', paintCastSheet(CAST.patron));
// --- Chapter 6 set piece ---
out('buddy', 'characters/buddy.png', paintCastSheet(CAST.buddy));
out('buddy_portrait', 'portraits/buddy.png', paintPortrait('buddy'));
out('moochie', 'characters/moochie.png', paintCastSheet(CAST.moochie));
out('richie', 'characters/richie.png', paintCastSheet(CAST.richie));
out('vandenberg', 'characters/vandenberg.png', paintCastSheet(CAST.vandenberg));
out('christine_far', 'vehicles/christine-far.png', paintChristineFar());

// --- Chapter 2 ---
out('ch2_props', 'props/chapter2-parts.png', paintProps());
out('darnells_exterior', 'backgrounds/darnells-exterior.png', paintExterior());
out('premonition_station', 'backgrounds/premonition-station.png', paintStation());
out('premonition_road', 'backgrounds/premonition-road.png', paintRoadAhead());
out('arnie_mid_portrait', 'portraits/arnie-mid.png', paintPortrait('arnieMid'));

// --- Environments ---
out('garage_background', 'backgrounds/darnells-garage.png', paintGarage());
if (want('road_night')) {
  const level = JSON.parse(fs.readFileSync(A('levels/rockbridge-night.json'), 'utf8'));
  out('road_night', level.image, paintRoute(level));
}

// --- FX + UI ---
out('font', 'ui/font.png', paintFont());
out('ui_frame', 'ui/frame.png', paintFrame());
out('ui_dash', 'ui/dash.png', paintDash());
out('fx_sparks', 'effects/sparks.png', paintSparks());
out('fx_smoke', 'effects/smoke.png', paintSmoke());
out('fx_glints', 'effects/chrome-glints.png', paintGlints());
// --- the burning Fury: one fire model, three views (garage side, head-on hero, 16 overhead headings) ---
out('christine_burning_side', 'vehicles/christine-burning-side.png', sheet([...Array(BURN_FRAMES)].map((_, f) => paintBurningSide(f)), BURN_FRAMES));
out('christine_burning_front', 'vehicles/christine-burning-front.png', sheet([...Array(BURN_FRAMES)].map((_, f) => paintBurningFront(f)), BURN_FRAMES));
if (want('christine_flames')) {
  const fr = []; for (let f = 0; f < BURN_FRAMES; f++) for (let h = 0; h < 16; h++) fr.push(renderBurningDrive(h, f));
  out('christine_flames', 'effects/christine-flames.png', sheet(fr, 16));
}
out('fx_rain', 'effects/rain.png', paintRain());

console.log(done.join('\n'));
console.log(`built ${done.length} assets in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
