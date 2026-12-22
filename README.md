# CHRISTINE: Phase 2 vertical slice (Chapter 2, Darnell's Auto Wrecking)

A fictional 1990 NES-style adaptation of John Carpenter's 1983 film *Christine*. It is a **private, noncommercial fan project**. It has no license, no publisher approval and no affiliation with the film's rights holders. It is built to the brief in `../Christine-NES-Development-Kit/`.

The adaptation keeps the film's character names and recognizable looks, the red-and-white 1958 Plymouth Fury, Rockbridge, California in 1978, and Darnell's garage. Code in this folder generates all the artwork, level layouts, music, sound and dialogue new. It uses no film frames, film audio, film dialogue, existing game art, existing game levels or real songs.

- **The car:** Christine, a 1958 Plymouth Fury hardtop.
  - Fury-red body with a white roof and a silver side insert that widens across the rear quarter into the fin.
  - Tall pointed tailfins, quad headlights under hooded brows, and a full-width horizontal chrome grille with the gold V.
  - Heavy wraparound bumpers with bullet guards, whitewalls with dog-dish caps, a fender antenna, and long, low hardtop proportions.
- **Cast:**
  - Arnie Cunningham, shown in an early look (taped glasses, zip jacket) and a transformed look (swept-back hair, black leather).
  - Will Darnell (gray suit, cigar).
  - Dennis Guilder and Leigh Cabot appear as portraits in Phase 1.
- **Garage:** Darnell's Do-It-Yourself Garage. It is a corrugated night interior with the cream-and-green "DARNELL'S / DO IT YOURSELF GARAGE" board, rental bays, a RULES board, a pegboard and the office.
- **Regeneration:** hold SELECT and Christine heals in 8 aligned frames:
  1. Mangled.
  2. The bumper straightens.
  3. The hood and fender rise.
  4. The side panels smooth.
  5. The glass returns.
  6. The panels and chrome realign.
  7. The lights and sheen return.
  8. Pristine.

  Strain lines and sparkles run over the metal while it moves. Each frame plays a steel-groan sound that rises toward a chrome ping. Frame 1 and frame 8 match the garage's mangled and pristine frames pixel for pixel.

Status: **Phase 1 approved 2026-12-21. Phase 2 (Chapter 2) built, awaiting approval.** No other chapter has been started.

## Run it

```bash
node serve.mjs 5859       # http://localhost:5859  (zero dependencies, Node 18+; default port 5858)
```

| URL | What |
|---|---|
| `/` | title, then the menu (garage / drive / inspector); left idle, it rolls through the cast cards |
| `/#garage` | Darnell's Do-It-Yourself Garage |
| `/#drive` | Rockbridge at night |
| `/inspector.html` | art inspector |

```bash
node tools/build-assets.mjs            # repaint all 27 PNGs (or --only=christine_drive,garage_background)
node tools/validate.mjs                # contracts, frames, palette, anchors, endpoints, data
node tools/test-sim.mjs                # 17 headless input/vehicle/collision/condition tests
node tools/contact-sheet.mjs           # captures/sheet-*.png
```

## Controls (NES pad mapping)

| Pad | Keyboard | Gamepad |
|---|---|---|
| D-pad | arrows / WASD | stick / d-pad |
| A (gas, confirm) | X | A / south |
| B (brake/reverse, back) | Z | B / east |
| SELECT (hold: regenerate) | Shift / C | Back |
| START | Enter / Space | Start |

These keys only work in dev builds:
- **Everywhere:** F toggles the CRT effect and F9 hot-reloads art from disk.
- **Garage:** 1–6 set the car state, V wrecks her, T toggles Arnie's look, R recharges, H toggles help.
- **Drive:** M switches between classic and direct steering, V adds damage, R recharges, and Backspace returns to the last checkpoint.

Regeneration runs only when the car is nearly stopped, and it spends charge shown on the car's own AM radio dial. Taking a hit or moving the car interrupts it.

## Chapter 2: Darnell's Auto Wrecking (Phase 2)

Title menu → `CHAPTER 2 - DARNELL'S` (or `CONTINUE CHAPTER 2`; progress saves at each beat). Open `#chapter2` to resume directly.

| Beat | Where | What happens |
|---|---|---|
| card | card scene | Chapter card with Arnie's early portrait |
| arrive | `exterior` | Dusk at Darnell's yard: the neglected Fury limps in, backfiring; Darnell, Arnie and Dennis talk |
| garage_intro / find_parts | garage | Darnell's rules; find the grille bar and the lamp pod, fit each one (car: neglected → restoring → restoring_2) |
| possession_garage | garage | The radio turns itself on. **Christine takes the pad**: she walks Arnie to her and advances the dialogue herself |
| overnight / morning | card + garage | "THAT NIGHT...": the shop goes dark and she finishes herself. Morning: pristine, hubcap nobody bought; Arnie's look has changed (mid portrait) |
| drive_tutorial | drive | Gas, steer, brake/reverse prompts, then follow the road |
| possession_drive | drive | At Rockbridge High she seizes the wheel and drives herself, with one blink of darkness, timed to the supplied 10 s cue. She does not burn: Arnie is never in the burning car (see Chapter 6) |
| drive_free / end | drive + card | Control returns; drive to the city limits; end card |

**Possession (the meta layer).** `Input.lock(script)` swaps the pad the game reads for Christine's scripted buttons. The player's real presses are still read (`input.raw`) and drawn on an on-screen NES pad, pale and crossed out, while hers flash red. Nothing in the game is told it is being possessed: the garage walk and the drive autopilot go through the same Input → scene/Vehicle path as the player. The drive autopilot is `src/sim/autopilot.js`, which follows the level's road polyline. Holding ENTER for 0.8 s skips the premonition; nothing else lets you take control back.

**The burning Fury** (`tools/paint/fire.mjs`, `tools/paint/burning.mjs`). Fire is simulated, not hand-placed. Heat sources are stamped on the car's real panels and rise column by column, each column with its own reach so the fire separates into tongues. Periodic turbulence is subtracted from that heat. The result is banded into 5 fire colours with ordered dither at the band edges, so the 8-frame loops are seamless. Smoke is a slower second heat field, and embers are looping particles. `scorch()` repaints the body fire-lit while keeping her red. Three views share the system:
- `christine_burning_side` (128×96 ×8): the station shot.
- `christine_burning_front` (192×144 ×8): the head-on hero shot.
- `christine_flames` (64×96, 16 headings × 8 frames): the in-engine overhead fire layer over the scorched drive row 10 (`cond.burning`).

In engine the fire casts a flickering light pool into the night lighting and sheds embers and smoke. The fire now lives in the Chapter 6 set piece (below). Its shots add raster heat-shimmer (scanline re-copy) and steps the car toward the camera in fixed sizes, the way NES cutscenes did, rather than scaling it smoothly.

**Audio.** `assets/audio/possession.wav` is the 10 s chiptune cue the user supplied (manifest `audio.possession`). It starts on the music bus at the seizure. The timeline in `assets/data/chapter2.json` puts the cut-to-black on its silent gap at 4.5–5.0 s and the release at 10.0 s.

New art: Darnell's exterior at dusk, the night service station, the head-on night road, a part-pickup sheet, `arnie_mid_portrait` (tape gone, hair pushed back) and garage frame 6 `restoring_2`. All are painted from code like the Phase 1 art.

## What Phase 1 contains

- **Display:** 256×240 framebuffer with integer scaling only and an optional CRT effect. Simulation runs at a fixed 60 Hz.
- **Title:**
  - The Fury comes out of a black garage under one hanging bulb and its quad lamps ignite.
  - The chrome-to-red CHRISTINE word drops in, followed by "ROCKBRIDGE, CALIFORNIA 1978", then PRESS START and a menu.
  - Left idle, the title shows cast portrait cards.
  - Music is an original pulse/triangle drone, "Night Shift".
- **Garage:**
  - The Fury is shown at full size in side profile.
  - You walk Arnie around and interact with the car, Darnell, the radio, the calendar and the door. Dialogue appears with portraits; every line is newly written.
  - During regeneration the world dims, a letterbox appears, each frame is labeled, and a red glow pools under the car. Warm strain sparks fly and the steel groans.
  - When she is whole, Arnie switches to his transformed look and Darnell's lines change.
  - The radio plays "Rockbridge Radio", an original doo-wop-era ballad.
- **Drive:**
  - Overhead night streets of Rockbridge in 16 headings.
  - Steering, throttle and brake/reverse with grip and drag.
  - Surfaces include asphalt with rain puddles, gutter, curb and sidewalk, and wet lawns.
  - Camera look-ahead, a headlight cone, amber and mercury street lamps, and drizzle.
  - One oncoming dairy box van (a fictional livery).
  - Impacts produce sparks, glass, shake, sound and damage to individual panels.
  - Checkpoints run from Darnell's gate past Rockbridge High to the city limits, and you can regenerate at the roadside.
- **HUD:** a small red Fury dash showing MPH, the AM radio dial as the regeneration charge, and lamps for each panel's condition.

## Architecture

```
src/sim/        pure simulation, never reads pixels
  vehicle.js      bicycle-ish model: accel/brake/reverse, grip, drag, surface factors
  world.js        road query, surfaces, solids, OBB/circle collision, van AI, checkpoints
  geometry.js     SAT: OBB vs OBB / circle, impact panel from contact normal
  condition.js    damage 0..1, panel damage, charge, regeneration state, emits events
src/engine/     input (pad, gamepad, remap), assets (manifest, hot reload), gfx, audio
src/scenes/     title, garage, drive
src/ui/         dialogue, hud
assets/manifest.json   every runtime texture, its frame contract, origin, collider, layers
assets/data/           handling.json, dialogue.json   (tuning and text live outside code)
assets/levels/rockbridge-night.json
tools/          PNG codec, palette, painters, build, validate, tests, contact sheets
```

Asset ids and paths follow the kit's `asset-manifest.json` where it names them:
- `christine_drive`, `christine_garage` (with `state_frames`), `christine_regeneration` and `christine_flames`.
- `arnie_early`, `arnie_transformed` and `darnell` sheets under `characters/`.
- `*_portrait` images under `portraits/`.
- `garage_background` at `backgrounds/darnells-garage.png`.
- `title_word` at `ui/christine-title.png`.

Condition drives art; art never drives the simulation. Collision uses manifest colliders and level geometry, never pixels.

## Asset pipeline

1. The painters in `tools/paint/` write indexed, palette-limited pixel art to `assets/**.png`. The palette builds on the art bible's suggested colors: Fury red #B52832, red shadow #6D1425, red light #E35042 and warm ivory #EEE7D4.
2. `assets/manifest.json` is edited by hand and is authoritative. The build never rewrites it.
3. To replace any piece of art, save a PNG with the same frame contract over the file and press F9 in the game. To preview without saving, drop it into the inspector.
4. `tools/validate.mjs` checks:
   - Every contract, and that no required frame is empty.
   - Alpha and each asset's color budget.
   - Heading centroid drift and headlamp direction.
   - That the rebuild endpoints match pixel for pixel.
   - The ground line.
   - That the data files parse and every font glyph is mapped.

## Captures (`captures/`)

| File | Shows |
|---|---|
| `01-title-{1x,3x}.png`, `01b-title-cast-card-3x.png` | title reveal; cast card in the attract roll |
| `02-garage-mangled-{1x,3x,4x}.png` | Christine mangled at Darnell's, early Arnie, Darnell |
| `02b-garage-dialogue-arnie-3x.png` | dialogue box with portrait |
| `03-garage-regenerating-3x.png` | regeneration mid-sequence |
| `04-garage-pristine-arnie-transformed-{1x,3x,4x}.png` | whole again; Arnie has changed |
| `05-drive-rockbridge-{1x,3x}.png` | night drive with rain, lamps, dash |
| `06-drive-roadside-heal-3x.png`, `07-drive-healed-3x.png` | regeneration at the roadside |
| `sheet-regeneration-3x.png` | all 8 regeneration frames |
| `sheet-garage-states-3x.png` | neglected / restoring / pristine / light / damaged / mangled |
| `sheet-drive-8dir-3x.png` | 8 headings × condition rows |
| `sheet-cast-4x.png` | portraits of Arnie (early, transformed), Darnell, Dennis and Leigh; sprites of Arnie and Darnell |

## Remaining art work (not started: needs approval of this proof first)

Every asset here was generated by code to prove the contracts, palette and readability. A human pixel artist should do a likeness and cleanup pass on the hero assets. The validator and inspector are there to keep each replacement on contract.

- **Car**
  - Hand-clean the 16 overhead headings; the diagonals still show voxel stair-stepping.
  - Hand pass on the dent and crush silhouettes.
  - A front 3/4 hero view.
  - A real flames pass for the burning-Fury state.
  - Per-frame hand timing for the regeneration strain lines.
- **Garage**
  - Foreground occluder layer.
  - Bay neighbors' cars.
  - Darnell's office interior.
  - LeBay's house and the neglected-Fury "as found" scene.
- **People**
  - A likeness pass on all five portraits, plus expression variants.
  - Arnie's change shown in stages.
  - Sprite sheets for Dennis, Leigh, Buddy Repperton, Detective Junkins and George LeBay.
- **World**
  - Turn the painted route map into a real tileset plus tilemap.
  - Rockbridge High lot, the gas station, a hillside road and more traffic.
  - Daylight and dusk palettes.
- **UI and audio**
  - Settings screen.
  - A title logo lockup review (the "R" glyph needs a hand fix).
  - A sound polish pass.
  - A full arrangement of the radio song and an original period rock-radio set.

## Phase 3 — Prologue and Chapter 1 (approved)

Start with **NEW GAME** on the title. **CONTINUE** resumes the chapter you were last in. **CHAPTER SELECT** jumps to the Prologue, Chapter 1 or Chapter 2. Open `#prologue` or `#chapter1` to go straight there.

- **Prologue — Detroit, 1957** (about 20 s; hold ENTER to skip). A line of Buckskin Beige Furies, then one red one. The line stops. Her radio switches itself on and her lamps light. Every car on the line stands with its hood up on the prop rod. An inspector steps up and leans in under hers; the rod slips with a creak, her radio cuts out and the hood hangs there for a long beat, then it slams down over his head and shoulders, and on contact the screen cuts white, then black. Nothing more is shown. After a beat of black, the title. (The night scene where a worker climbs in after the last shift was cut after playtesting.) If you don't press START, *she* does.
- **Chapter 1 — The Girl With Four Headlights.** Rockbridge High's lot, then Dennis's car to George LeBay's yard. Look her over (3 of 4 spots), then LeBay comes out of the house.
  - **The sale:** leave the cursor on WALK AWAY, or try to confirm it, and she takes the pad, moves the cursor to BUY HER and presses A. The dialogue remembers which of you chose.
  - **First workshop goal, GET HER RUNNING:** the gas can by the cottage, the jumper cables from Dennis's trunk. One part in hand at a time.
  - **The starter:** hold A to crank. It fails twice. On the third try your key is refused and she turns herself over.
  - The chapter flows straight into Chapter 2.
- New code: `src/scenes/stage.js` (data-driven walk-and-talk stage), `src/scenes/prologue.js`, `src/story/chapter1.js`, `assets/data/chapter1.json`. New art comes from `tools/paint/chapter1.mjs` and new cast in `tools/paint/humans.mjs` (Dennis, LeBay, a 1957 line worker).

## Phase 3 — Chapter 3 and the fire moved to Chapter 6 (approved)

- **Chapter 3, "A New Arnie"** (`#chapter3`; Chapter 2's end card now leads into it).
  - **The lot:** the Chapter 1 school lot again, played as Dennis. The restored Fury rolls in pristine and the new Arnie steps out: no glasses, black leather.
  - **Leigh:** control passes to Arnie. Leigh's choice is SAY NOTHING / ASK HER OUT. Rest on SAY NOTHING (or confirm it) and *he says it anyway*; the possession has moved from the car into him.
  - **Friday:** a card choice, DRIVE ACROSS TOWN or GO STRAIGHT TO THE GAME. The optional route is the night map, dry, with the radio on by itself and Leigh's lines. Hit something and Arnie snaps "EASY WITH HER", and he isn't talking to Leigh.
  - **The game:** Dennis returns the kickoff on a scrolling field. Hold RIGHT to run, A to juke. Past the end zone her lamps flare from the lot, and the pad stops answering ("HE CAN'T LOOK AWAY"). The hit comes from behind as a white cut; nothing is shown.
- **The fire, where the film puts it: Chapter 6 set piece** (`#vengeance`, or CHAPTER SELECT → 6 - NIGHT VENGEANCE (PREVIEW)).
  - Arnie is three hundred miles away on Darnell's parts run: his alibi.
  - At the closed station, Buddy Repperton sees her whole again and empty. Her lamps flare, she rams the pumps, and after a white cut she rolls out burning.
  - You drive her burning across town ("NO ONE AT THE WHEEL"), then Buddy's view down the road as she comes for him; white. Implied, never shown.
- **Chapter 2's first drive no longer burns.** She still takes the wheel to the 10 s cue.
- New code:
  - `src/story/chapter3.js`, `src/scenes/football.js`, `src/scenes/vengeance.js`.
  - The drive scene takes an optional `g.driveDef` (route/burning/driverless).
  - Card choices; `tools/paint/chapter3.mjs`.
  - New cast in `tools/paint/humans.mjs`: Leigh, Buddy, Dennis in uniform, opposing players, plus Buddy's portrait.


## Phase 3 — Chapter 4, "Under the Drive-In Lights" (approved)

`#chapter4`, CHAPTER SELECT → 4, or onward from Chapter 3's end card. One rainy night, seen from both sides of the glass (`src/scenes/drivein.js`, art in `tools/paint/chapter4.mjs`).
- **Inside, from the back seat:** the Fury's real interior: body-colour dash, push-button drive, ribbon speedometer pod, ivory wheel, red-and-white bench, the drive-in speaker on the window. Arnie and Leigh talk; the reply is yours (SHE'S JUST A CAR / DON'T TALK ABOUT HER), and "just a car" gets an answer from the radio.
- **Leigh alone:** the dash lights come up green with the key in Arnie's pocket, and the radio won't turn off. She chokes. You play Leigh: LEFT/RIGHT picks a door, A pulls the lock knob (it slams back down), B pounds the glass. Then the pad goes too: "THE LOCKS ARE HERS".
- **Outside, as Arnie:** run back from the snack bar through the rain. The handle won't give. The only thing that works is asking her (UP: "LET HER GO"); the green drains from her glass and the lock pops. A man from the next row does the rest behind a card. Nothing is shown.
- **After:** the two of them in the rain. On the last line her lamps flick once across the lot onto Leigh.
- Her breath bar drains but never empties: there's no game over, the scene carries on.
- New sound: a rain bed (muffled to a roof drum inside the car), lock and unlock clunks, door handle, fist on glass, door shut, gasp, cough, heartbeat.
- Dialogue can now sit at the top of the screen for scenes whose action is on the ground line (`dialogue.top`).
- **Revision (after playtest):**
  - The screen plays an original black-and-white monster picture: a car on a night road, a couple under the moon, something rising behind a town, a scream. It has cuts, grain, scratches and projector flicker.
  - The projector beam runs from the booth to the screen, and rain catches in it.
  - The lot has rows of parked cars facing the screen, with couples in the glass. The backs of two cars show through her windshield, taillights lit.
  - While Leigh chokes, the glass fogs from the edges and the view closes in.
  - The back-of-head sprites have hair in falling strands, rim-lit by the screen.

## Phase 3 — Chapter 5, "The Resurrection" (approved)

`#chapter5`, CHAPTER SELECT → 5, or onward from Chapter 4's end card (`src/scenes/resurrection.js`).
- **The wrecking:** night at Darnell's. Buddy, Rich Cholony, Moochie and Vandenberg (new cast sprites) take sledgehammers and a tire iron to her, blow by blow. The damage model steps her from pristine to mangled, with sparks, shattering glass and their flashlights wandering over her.
  - You are her. You can't move (SELECT, the mend, is refused: "NOT YET"), but you can look: LEFT/RIGHT puts red brackets on a face, and holding the action button memorises it. A bar fills over his head and his full name flashes up. They keep at her until she has all four (REMEMBERED 4/4). The list is saved for Chapter 6.
  - After the last blow, one lamp they missed comes on by itself and throws a beam across the shop. "IT'S A CAR."
- **Morning:** Arnie finds her. Darnell wants the police; Arnie sends him home.
- **"Show me":** that night, alone, the radio comes on by itself. "OKAY. SHOW ME." Hold SELECT and she rebuilds through every stage of the regeneration sheet, each one named on screen, with letterbox, groans and glints. Let go and she stops where she is.
- Finishing unlocks regeneration for the campaign (`christine.regen`). The end card leads on to Night Vengeance.
- Dialogue sits at the top of the screen in this chapter so the car is never hidden.

## Phase 3 — Chapter 6, "Night Vengeance" (approved)

She goes down the list she made in Chapter 5 (HER LIST, top left, names struck through as she goes). Nobody is at the wheel and nothing is shown: every death is a white cut.
- **Moochie, the alley** (`src/scenes/hunt.js`, art `tools/paint/chapter6.mjs`). It is a 512-px scrolling night street: a bakery, a hardware store, then Decatur Wholesale and its covered loading dock, with CLEARANCE 4 FT on the slab.
  - You drive her: RIGHT goes, LEFT brakes, A flares the lamps. Moochie runs for the dock and she herds him there.
  - Hold RIGHT to force her in under the slab. Her roof shears off against it and the damage climbs with how deep she goes. White cut.
  - Hold LEFT to scrape back out, crushed to the doors.
  - Hold SELECT under the streetlamp and she rebuilds herself in the road, then drives away.
- **The station** (`src/scenes/station.js`, art `tools/paint/station.mjs`, tuning `forecourt` in `chapter6.json`). Revised after playtest into a hunt.
  - A 512-px forecourt: a service bay, the office with its plate window, pumps under the canopy. Buddy shouts "SPLIT UP": Vandenberg locks himself in the office, Richie pulls the bay door down, Buddy hides behind the pumps.
  - You drive her (LEFT/RIGHT). A red caret marks each way in; line up and press UP. Inside, the view cuts to the victim's side of the glass or the door: hold GAS to rev, her lamps grow, then she comes through. If you leave it for 7 s, she revs herself ("SHE DOESN'T NEED YOU"). White cut.
  - She backs out wrecked (glass in her grille) and can't go through again until she rebuilds (hold SELECT). Buddy comes out with a tire iron while she's hurt; flare the lamps (A) or drive at him and he runs back.
  - When both are struck, the station burns, and she rolls out on fire after Buddy: the chase and Buddy's road follow as before.
- **Junkins** (stage def in `src/story/chapter6.js`). Det. Rudolph Junkins (new sprite and portrait) waits by her in the Rockbridge High lot.
  - Talk to him, then show him the car. Not a dent.
  - When he's gone, her lamps come on.
- Saves go to `christine.ch6` {beat, killed}. Chapter 5's end card now leads here, and `#chapter6` starts it.
- The user's 10-second clip now also plays in Chapter 5's "show me", when the radio turns itself on.
- Road regeneration in story driving is locked until "show me" (`christine.regen`). The garage proof stays open.

## Phase 3 — Chapter 7, "The Last Ride" (approved)

- **The ride:** New Year's Eve, 1978. You drive Arnie, with Dennis beside him. Their lines trigger by distance.
  - Twice she takes the wheel. The pad shows SHE HAS THE WHEEL, and input is locked to the autopilot. This is the new `def.seize` in `drive.js`.
  - The first seize lets go after a stretch; the second holds her to the bend. Dialogue can still be read during a seize.
- **Darnell's den** (`src/scenes/den.js`, art `tools/paint/chapter7.mjs`). That night, you are Will Darnell. Her headlights sweep through his two windows across the floor, and the glass glows half a second before each sweep.
  - Walk in the dark, and duck (DOWN) behind the recliner, the TV or the desk when the light comes.
  - Caught in the open, she revs, holds the light on him, and he backs off. There is no fail state.
  - At the phone (A) the line plays her radio. Her lamps go out, it goes quiet, then the front wall: a white cut.
- **The morning** (stage, Darnell's Auto Wrecking, police tape). You are Dennis.
  - Junkins asks you to explain; you can TELL HIM or SAY NOTHING, saved as `told`.
  - The tracks lead into bay twenty, where her radio is playing. Then Leigh comes: she called LeBay.
- **LeBay's yard** (stage). LeBay tells Roland's history (implied, never shown). Dennis looks where she sat for twenty years, and talks to Leigh.
  - The plan: Darnell's, and the bulldozer. The end card points to Chapter 8.
- Saves go to `christine.ch7` {beat, told}. Chapter 6's end card leads here, and `#chapter7` starts it.

## Controls and dialogue placement (browser pass)

- **Keyboard:**
  - Arrows/WASD move and steer.
  - SPACE or ENTER is the action button.
  - X backs out.
  - Hold R to regenerate.
  - ESC pauses.
  - When driving, UP is gas and DOWN is brake (A/B still work).
  - Gamepads keep the NES layout.
- Every on-screen prompt names the button you're actually using: "SPACE: TALK" on a keyboard, "A: TALK" on a gamepad. The prompts are written with tokens (`{A}`, `{B}`, `{SELECT}`, `{START}`, `{GAS}`, `{BRAKE}`) that `gfx.text` resolves through `K()` in `src/engine/input.js`.
- Remaps persist under `christine.keys.v2`. Developer keys moved off R: charge refill is F.
- The title menu has a CONTROLS page.
- Speech boxes sit at the top in side-view scenes (stage, garage, exterior, vengeance, resurrection) so the people and the car stay visible. The overhead drive and the cabin keep them at the bottom.

## Phase 3 — Chapter 8, "Darnell's - Final Showdown" (approved)
Start: chapter select, `#chapter8`, or the end card of Chapter 7. Scene: `src/scenes/showdown.js`; tuning: `assets/data/chapter8.json`; art: `tools/paint/chapter8.mjs` (`arena` 512x240, `loader` 5 frames).
- **The garage after hours.** Dennis goes out through the wicket door to start the crawler loader in the lot; Leigh climbs to the office.
- **Arnie.** Her lamps come on in bay 20 with Arnie at the wheel. She hits the office wall; a white cut. He doesn't get up (implied, never shown).
- **Leigh's crossing (you are Leigh).** Reach the door switch on the far wall and hold {A}. She charges the length of the floor: drop into the grease pit (DOWN) or go back up the stairs (UP). Her tell is the same in every attack: lamps flare and flicker, the engine climbs, the horn.
- **The loader (you are Dennis).** LEFT/RIGHT drive, {A} slams the bucket. Drop it as she arrives and she crumples; miss and she rams the loader (six rams stall it; hold {A} to restart). Hurt enough, she backs off and rebuilds herself stage by stage: drive in and slam her before the bar fills. Each rebuild is faster; she must attack between attempts. After her first rebuild, a double horn means a double charge.
- **Finish.** Hold {A} to drive the bucket over her; she flattens. Her lamps flicker once, a few notes of radio, nothing.
- Title screen now shows only the car (no cast roll); left alone, her lamps blink every 7 s.
- **Revision (after playtest):** pinning her against the wall and mashing the bucket no longer works.
  - If the loader crowds her, she flares, honks, and throws it back across the floor ("TOO CLOSE! SHE'LL THROW YOU!").
  - The bucket needs a beat to lift again after every drop (`slam_recover`).
  - Interrupting a rebuild makes her shove you off before she attacks again.
  - The right way still works: wait for the charge and drop the bucket as she arrives.

## Score (revision 2): Carpenter-style synth
The old doo-wop radio tune and the chip title theme are gone. `src/engine/audio.js` now plays an original synth score in the manner of early-80s horror soundtracks. Everything is generated: no samples.
- **Voices:** a pulsing octave bass through a resonant filter that breathes over the bars, string-machine pads (detuned saws), a syncopated bell ostinato (3-3-2), and synth-brass lead with late vibrato.
- **Drums and space:** a drum machine and a generated plate reverb.
- **"Night Drive"** (`DRIVE`, A minor, 116 bpm) is the main cue: the garage, the road, her radio. It plays everywhere the old radio tune did.
- **"Bay Twenty"** (`TITLE`, E phrygian, 92 bpm) is the title.
- Stopping a cue fades its reverb and echo sends too, so scene cuts are clean.

## Main theme "Bay Twenty" (revision 1, replaced)
The title music (`THEME` in `src/engine/audio.js`) replaces the old "Night Shift" drone. It's an original piece in E minor at 100 bpm.
- Four bars of pulse alone, then an A section (i–VI–iv–V) and a B section, looping.
- A lonely lead with delayed vibrato and a tape echo; soft triangle pads; an echoed arpeggio in the B section; an accented eighth-note bass; a light kit (kick, brushed snare, hats).

## Phase 3 — Epilogue (approved)
Start: chapter select, `#epilogue`, or Chapter 8's end card. Scene: `src/scenes/epilogue.js`; data: `assets/data/epilogue.json`; art: `tools/paint/epilogue.mjs` (`yard`, `cube` 2 frames, `cube_close` 3 frames); credits theme "Salvage" (`ROLL` in `src/engine/audio.js`).
- **The yard at dawn.** What's left of her sits in the baler; Junkins won't touch it. Hold {A} at the control box: the ram drives in and she folds, stage by stage, into a block (glass, creaks, groans, sparks).
- **Goodbye.** Leigh, Dennis and Junkins say their last lines and walk off. A radio starts somewhere in the yard, through static. "Don't look back."
- **The last image.** The block, close: the grille flexes twice, then one of her lamps glows from inside the metal. Black.
- **Credits.** Original theme; based on the novel and the 1983 film; the characters as played by the film's cast; fan-project notice. Hold {A} to speed up, START to skip. After THE END, two pairs of lamps blink once in the dark. Finishing hides CONTINUE on the title.

## Phones and tablets
On a touch screen the game uses standard mobile-game controls (`src/ui/touch.js`, which also lays out the page):
- **Thumbstick (left):** put your thumb down anywhere on the left side and the stick appears under it. It's large, with a dead zone of a third of its ring. Straight directions get 60° and diagonals 30°, a held direction keeps an extra 10° so it doesn't flicker, and the base follows a thumb that slides well past the rim. Chevrons light up for the direction held.
- **No zooming:** a quick second tap or a pinch never zooms the page (iPhone Safari ignores `user-scalable=no`, so touch.js blocks double-tap and pinch itself). If a page is already zoomed, even one Safari restored after a refresh, it snaps back to normal size on load.
- **Buttons (right):** glass-style buttons, a big red A, with B beside it and SELECT (hold to regenerate) above. A thumb on the gap between B and A presses both, and sliding between them works.
- **Corners:** a pause button (START) and, where the browser supports it (Android), full screen.
- Tapping the picture is A, so dialogue can be tapped through.
- **Portrait:** the picture across the top, the controls below it. **Landscape:** the picture as tall as the screen, with the controls over the sides.
- The picture snaps to whole device pixels when that costs little size, and the layout keeps clear of the notch and the home bar.
- Stick and buttons work together (multi-touch). Leaving the page releases everything.
- Prompts name the touch buttons ({GAS} reads A), and CONTROLS on the title shows the touch layout.
- Sound starts on the first tap's release, which is what phones count as a gesture. iPhones play it through the silent switch where Safari allows that.
- On iPhone, Share → Add to Home Screen opens it full screen with its own icon (`manifest.webmanifest`, `icon-*.png`).

## Hosting
Live at https://thisisfinerepo.github.io/christine-nes/ (GitHub Pages from `main`). Before every push run `node tools/stamp.mjs`: it versions each module (import map in `index.html`) and the assets (`window.BUILD`), so a browser never mixes cached old code with new. Touch devices get an on-screen controller (`src/ui/touch.js`); a click or tap on the picture is A.
