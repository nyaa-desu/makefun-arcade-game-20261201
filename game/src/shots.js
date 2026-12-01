// Harbour Lights — the screenshot scenes behind ?shot=title|play|climax|end.
// Each one plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot (chase the lowest foe,
// fire constantly, sidestep a foe about to ram), so the frame is what a
// real game looks like and the same seed always gives the same frame.
import { FIELD, STEP, UPGRADES } from './config.js';
import { EVENT_OVER, EVENT_WAVE_CLEAR } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_UPGRADE } from './render.js';

const TITLE_SECONDS = 6;
const PLAY_SECONDS = 42;
const CLIMAX_LIMIT_SECONDS = 900;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** The pilot's current target: it sticks to one foe until that foe is sunk
 * or slips past the skiff, instead of flitting to every new spawn — a
 * steady aim is what actually sinks foes. Reset for every staged scene. */
let pilotTarget = null;

/** Steer toward the most dangerous thing in the sky: the lowest shootable
 * foe, with Dousers (they spit ink at the lamps) and Snuffers (they dive at
 * lamps) weighted up, and a falling ink blob over a lamp chased first. */
function autopilot(state) {
  const p = state.player;
  const centre = p.x + p.width / 2;
  // A foe about to ram the skiff: step aside first, whatever else is on.
  // (A foe chewing a lamp is no ram threat — it is the target, not the danger.)
  for (const foe of state.foes) {
    if (foe.attachedLamp !== undefined) continue;
    if (foe.y > p.y - 260 && foe.y < p.y + 40 && Math.abs(foe.x - centre) < 110) {
      return { x: foe.x > centre ? -1 : 1, y: 0 };
    }
  }
  // An ink blob falling on a lamp: get under it and shoot it down.
  for (const ink of state.inks) {
    if (ink.y > 300 && ink.y < p.y - 60) return { x: ink.x > centre + 14 ? 1 : ink.x < centre - 14 ? -1 : 0, y: 0 };
  }
  // A foe chewing a lamp overrides everything: the one with the least time
  // left is the target, whatever the pilot was shooting at.
  let urgent = null;
  for (const foe of state.foes) {
    if (foe.attachedLamp !== undefined && (!urgent || foe.attachTimer < urgent.attachTimer)) urgent = foe;
  }
  if (urgent) pilotTarget = urgent;
  // Keep the target while it is alive and still above the skiff: a foe
  // below the skiff cannot be shot, so it is never a target — except one
  // chewing a lamp, which the pilot dives down to shoot off.
  if (pilotTarget && (!state.foes.includes(pilotTarget) || (pilotTarget.attachedLamp === undefined && pilotTarget.y > p.y - 10))) pilotTarget = null;
  if (!pilotTarget) {
    // How low is the lowest foe? While nothing is near the lamps, mop up:
    // shoot the nearest foe in x (dousers first — they stall the wave).
    // Once a foe drops low, switch to defence: the lowest foe first.
    let lowestY = -Infinity;
    for (const foe of state.foes) {
      if (foe.y > lowestY) lowestY = foe.y;
    }
    let best = -Infinity;
    for (const foe of state.foes) {
      if (foe.attachedLamp === undefined && foe.y > p.y - 10) continue;
      let score;
      if (lowestY < 350) {
        score = -Math.abs(foe.x - centre) + (foe.kind === 'douser' ? 400 : 0) + (foe.kind === 'murk' ? 800 : 0);
      } else {
        score = foe.y + (foe.kind === 'douser' ? 220 : 0) + (foe.kind === 'snuffer' ? 60 : 0) + (foe.kind === 'murk' ? 400 : 0);
      }
      if (score > best) {
        best = score;
        pilotTarget = foe;
      }
    }
  }
  if (!pilotTarget) {
    // Nothing shootable: drift under the lowest foe to be ready for it.
    let low = null;
    for (const foe of state.foes) {
      if (!low || foe.y > low.y) low = foe;
    }
    if (!low) return { x: 0, y: 0 };
    const dx = low.x - centre;
    return { x: dx > 14 ? 1 : dx < -14 ? -1 : 0, y: 0 };
  }
  const dx = pilotTarget.x - centre;
  // A foe chewing a lamp sits below the bolt's muzzle: dive low enough to
  // put the bolts underneath it, then shoot it off.
  const dy = pilotTarget.attachedLamp !== undefined && p.y < 665 ? 1 : 0;
  return { x: dx > 10 ? 1 : dx < -10 ? -1 : 0, y: dy };
}

/** A hurried player: never fires, never moves — the dark tide wins. */
function idlePilot() {
  return { x: 0, y: 0 };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Any other name stages the title.
 */
export function stageShot(name, world) {
  pilotTarget = null;
  world.reset();
  if (name === 'title') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
      world.step(STEP, { x: 0, y: 0 }, false, null, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      const events = world.step(STEP, autopilot(world.state), true, null, false);
      if (events & EVENT_OVER) break;
      if (world.state.choosing) {
        world.takeUpgrade(0);
        world.nextWave();
      }
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'climax') {
    // Play well until wave 8, where Old Murk rises, then catch the frame
    // at its busiest: the Fog King on screen, combo high, foes everywhere.
    // If the pilot falls short, replay with the loadout a real run carries
    // into the late waves — the frame must be the climax, not the fall.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      world.reset();
      if (attempt > 0) {
        const s = world.state;
        for (const id of ['twin', 'wide', 'swift']) {
          const u = UPGRADES.find((x) => x.id === id);
          if (u && !s.upgradesOwned.includes(id)) {
            u.apply(s);
            s.upgradesOwned.push(id);
            s.upgradesTaken += 1;
          }
        }
        s.lives = Math.max(s.lives, 3);
        s.lamps = 5;
      }
      let ended = false;
      let wave8Steps = 0;
      for (let i = 0; i < CLIMAX_LIMIT_SECONDS / STEP; i += 1) {
        const events = world.step(STEP, autopilot(world.state), true, null, false);
        if (events & EVENT_OVER) {
          ended = true;
          break;
        }
        if (world.state.choosing) {
          world.takeUpgrade(0);
          world.nextWave();
        }
        const s = world.state;
        if (s.wave === 8) wave8Steps += 1;
        else wave8Steps = 0;
        const murk = s.foes.find((f) => f.kind === 'murk');
        // Four seconds into wave 8 the Fog King is on screen with his escort
        // around him and the combo running: the climactic frame. (The pilot
        // kills escorts about as fast as they spawn, so three foes on screen
        // is already a busy wave-8 frame; a wounded Murk counts too.)
        if (s.wave === 8 && murk && murk.y > 40 && wave8Steps > 240 && s.combo >= 2 && (s.foes.length >= 3 || murk.hp < 60)) {
          return { screen: SCREEN_PLAY, best: s.score };
        }
        // Fallback: late wave 7, busy and high-combo, if wave 8 never comes.
        if (s.wave === 7 && s.foes.length >= 7 && s.combo >= 5) {
          return { screen: SCREEN_PLAY, best: s.score };
        }
      }
      if (!ended) break;
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // end: play well for a while, then go idle — the dark tide wins, but the
  // final score is a real one with a real breakdown behind it.
  for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world.state), true, null, false);
    if (events & EVENT_OVER) break;
    if (world.state.choosing) {
      world.takeUpgrade(0);
      world.nextWave();
    }
  }
  for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
    const events = world.step(STEP, idlePilot(), false, null, false);
    if (events & EVENT_OVER) break;
  }
  return { screen: SCREEN_OVER, best: world.state.score };
}
