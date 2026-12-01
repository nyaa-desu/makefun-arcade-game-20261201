// Harbour Lights — boot and the one loop: input is read every frame, the
// world advances in fixed 1/60 s steps, and the renderer paints what is
// there. Screens: title, play, upgrade (between waves), paused, game over.
// ?seed=N fixes the pattern. ?shot=title|play|climax|end stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot. ?selftest=1 runs 600 steps headlessly and reports the
// state in document.title, so a headless run can prove the game plays.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HIT, EVENT_LAMP_LOST, EVENT_OVER, EVENT_WAVE_CLEAR } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_UPGRADE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const selftest = params.get('selftest') === '1';
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
canvas.width = FIELD.width;
canvas.height = FIELD.height;
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, world.lamps());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runSelfTest() {
  // 10 simulated seconds of real play: steer at the lowest foe, fire always.
  for (let i = 0; i < 600; i += 1) {
    const s = world.state;
    let target = null;
    for (const foe of s.foes) {
      if (!target || foe.y > target.y) target = foe;
    }
    const centre = s.player.x + s.player.width / 2;
    const dx = target ? target.x - centre : 0;
    world.step(STEP, { x: dx > 14 ? 1 : dx < -14 ? -1 : 0, y: 0 }, true, null, false);
    if (s.over) break;
    if (s.choosing) {
      world.takeUpgrade(0);
      world.nextWave();
    }
  }
  const s = world.state;
  document.title = JSON.stringify({
    score: s.score,
    wave: s.wave,
    lives: s.lives,
    lamps: s.lamps,
    foesSunk: s.foesSunk,
    shotsFired: s.shotsFired,
    shotsHit: s.shotsHit,
    foesOnScreen: s.foes.length,
    boltsOnScreen: s.bolts.length,
    over: s.over,
    choosing: s.choosing,
  });
  window.__shotReady = true;
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. ${world.state.lives} lives, ${world.state.lamps} lamps.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    audio.gameOver();
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Game over. Score ${world.state.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (screen === SCREEN_UPGRADE) {
      const pick = input.takeUpgradePick();
      if (pick >= 1 && pick <= 3) {
        if (world.takeUpgrade(pick - 1)) {
          world.nextWave();
          screen = SCREEN_PLAY;
        }
      } else if (actions & ACTION_CONFIRM) {
        if (world.takeUpgrade(0)) {
          world.nextWave();
          screen = SCREEN_PLAY;
        }
      }
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // Attract mode: the bay lives behind the title, nothing can be lost.
      world.step(STEP, { x: 0, y: 0 }, false, null, true);
      return;
    }
    const events = world.step(STEP, input.direction(), input.firing(), input.mouseX(), false);
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_HIT) {
      audio.lampLost();
      announce(world.state.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.state.lives} lives left.`);
    } else if (events & EVENT_LAMP_LOST) {
      audio.lampLost();
      announce(`A lamp went dark. ${world.state.lamps} lamps left.`);
    } else if (events & EVENT_WAVE_CLEAR) {
      audio.waveClear();
      if (world.state.choosing) {
        screen = SCREEN_UPGRADE;
        announce(`Wave ${world.state.wave} cleared. Pick a refit.`);
      } else {
        announce(`Wave ${world.state.wave} cleared. On to the next!`);
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_UPGRADE) {
      handleActions();
      accumulator = 0;
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, world.lamps());
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'm' || event.key === 'M') audio.toggleMute();
  });

  announce('Harbour Lights. Press Space or click to set sail.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else if (selftest) runSelfTest();
else runGame();
