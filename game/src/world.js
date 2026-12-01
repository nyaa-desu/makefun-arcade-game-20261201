// Harbour Lights — the world: one rule (shoot the dark, guard the lamps),
// escalating waves, and a score that pays for risk. The player steers Mira
// Sol's skiff Firefly along the pier; foes fall from the fog above. A foe
// that reaches the pier snuffs a lamp. All lamps dark, or all lives gone,
// ends the run — and the end screen always names the cause.
import { FIELD, FOES, KEEPER, UPGRADES, WAVES } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE_CLEAR = 4;
export const EVENT_LAMP_LOST = 8;

export const KIND_BOLT = 'bolt';
export const KIND_INK = 'ink';

const PIER_Y = FIELD.height - 96;
const LAMP_X = [140, 380, 640, 900, 1140];
const LOG_MAX = 6;

function lampPositions(lamps) {
  return LAMP_X.map((x, i) => ({ x, lit: i < lamps }));
}

export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      score: 0,
      bestCombo: 0,
      combo: 0,
      comboTimer: 0,
      lives: KEEPER.startLives,
      lamps: KEEPER.startLamps,
      wave: 1,
      waveLabel: WAVES[0].label,
      foesLeft: 0,
      foesTotal: 0,
      foesSunk: 0,
      nearMisses: 0,
      pointBlanks: 0,
      shotsFired: 0,
      shotsHit: 0,
      upgradesTaken: 0,
      upgradesOwned: [],
      feats: new Set(),
      player: {
        x: FIELD.width / 2 - KEEPER.width / 2,
        y: PIER_Y - 64,
        width: KEEPER.width,
        height: KEEPER.height,
        speed: KEEPER.speed,
        fireCooldown: 0,
      },
      shots: 1,
      boltDamage: 1,
      boltWidth: 6,
      fireRate: KEEPER.fireRate,
      nearMissBonus: 50,
      foes: [],
      bolts: [],
      inks: [],
      particles: [],
      floaters: [],
      spawnQueue: [],
      spawnTimer: 0,
      waveActive: false,
      waveClearTimer: 0,
      upgradeChoices: [],
      choosing: false,
      deathCause: '',
      over: false,
      time: 0,
      log: [],
    };
  }

  function log(message) {
    state.log.unshift(message);
    if (state.log.length > LOG_MAX) state.log.pop();
  }

  function lampAt(x) {
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < LAMP_X.length; i += 1) {
      if (i >= state.lamps) continue;
      const d = Math.abs(LAMP_X[i] - x);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    return best;
  }

  function addFloater(x, y, text, colour) {
    state.floaters.push({ x, y, text, colour, life: 1.1 });
  }

  function burst(x, y, colour, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y,
        vx: random.range(-160, 160),
        vy: random.range(-220, 40),
        life: random.range(0.3, 0.8),
        maxLife: 0.8,
        colour,
        size: random.range(2, 5),
      });
    }
  }

  function award(points, x, y, label) {
    const mult = Math.max(1, state.combo);
    const gained = points * mult;
    state.score += gained;
    addFloater(x, y, `+${gained}${label ? ` ${label}` : ''}`, '#ffe9a8');
    return gained;
  }

  function checkFeats() {
    const add = (name) => { if (!state.feats.has(name)) { state.feats.add(name); log(`Feat earned — ${name}!`); } };
    if (state.foesSunk >= 10) add('Ten sunk');
    if (state.foesSunk >= 50) add('Fifty sunk');
    if (state.foesSunk >= 100) add('Hundred sunk');
    if (state.bestCombo >= 4) add('Combo x4');
    if (state.bestCombo >= 8) add('Combo x8');
    if (state.nearMisses >= 5) add('Five near misses');
    if (state.pointBlanks >= 1) add('Point-blank hero');
    if (state.score >= 1000) add('1,000 points');
    if (state.score >= 5000) add('5,000 points');
    if (state.score >= 10000) add('10,000 points');
    if (state.score >= 25000) add('25,000 points');
    if (state.upgradesTaken >= 3) add('Three upgrades');
    if (state.upgradesTaken >= 6) add('All six upgrades');
  }

  function startWave(index) {
    const wave = WAVES[index - 1];
    state.wave = index;
    state.waveLabel = wave.label;
    state.spawnQueue = [];
    for (const [kind, count] of Object.entries(wave.foes)) {
      for (let i = 0; i < count; i += 1) state.spawnQueue.push(kind);
    }
    // Shuffle the queue so the pattern reads but never repeats identically.
    for (let i = state.spawnQueue.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random.next() * (i + 1));
      [state.spawnQueue[i], state.spawnQueue[j]] = [state.spawnQueue[j], state.spawnQueue[i]];
    }
    state.foesTotal = state.spawnQueue.length;
    state.foesLeft = state.spawnQueue.length;
    state.spawnTimer = 0.6;
    state.waveActive = true;
    log(`Wave ${index}/8 — ${wave.label}.`);
  }

  function spawnFoe(kind) {
    const def = FOES[kind];
    const speedScale = WAVES[state.wave - 1].speed;
    const foe = {
      kind,
      x: random.range(60, FIELD.width - 60),
      y: -40,
      vx: 0,
      vy: def.speed * speedScale,
      hp: def.hp,
      radius: def.radius,
      phase: random.range(0, Math.PI * 2),
      spitTimer: random.range(1.5, 3),
      flashed: 0,
      nearMissed: false,
    };
    if (kind === 'squawker') foe.vx = random.range(-90, 90);
    if (kind === 'murk') {
      foe.x = FIELD.width / 2;
      foe.y = -120;
      foe.vy = def.speed;
    }
    state.foes.push(foe);
  }

  function offerUpgrades() {
    const pool = UPGRADES.filter((u) => !state.upgradesOwned.includes(u.id));
    const picks = [];
    while (picks.length < 3 && pool.length > 0) {
      picks.push(pool.splice(Math.floor(random.next() * pool.length), 1)[0]);
    }
    state.upgradeChoices = picks;
    state.choosing = picks.length > 0;
    if (state.choosing) log('Mira: "Pick a refit — the fog waits for no one."');
  }

  function takeUpgrade(index) {
    const choice = state.upgradeChoices[index];
    if (!choice) return false;
    choice.apply(state);
    state.upgradesOwned.push(choice.id);
    state.upgradesTaken += 1;
    log(`Refit fitted — ${choice.name}.`);
    state.choosing = false;
    state.upgradeChoices = [];
    checkFeats();
    return true;
  }

  function loseLamp(foe, lampIndex) {
    state.lamps -= 1;
    log(`${FOES[foe.kind].name} snuffed Lamp ${lampIndex + 1}!`);
    addFloater(foe.x, PIER_Y - 30, 'LAMP OUT!', '#ff3b30');
    burst(foe.x, PIER_Y - 20, '#ffb347', 14);
    if (state.lamps <= 0) {
      state.deathCause = `The last lamp went dark — a ${FOES[foe.kind].name} snuffed it.`;
      state.over = true;
    }
    return EVENT_LAMP_LOST;
  }

  function hitPlayer(foe) {
    state.lives -= 1;
    state.combo = 0;
    log(`${FOES[foe.kind].name} rammed the Firefly!`);
    addFloater(state.player.x + 32, state.player.y - 10, 'HULL HIT!', '#ff3b30');
    burst(state.player.x + 32, state.player.y, '#ffd166', 18);
    if (state.lives <= 0) {
      state.deathCause = `The Firefly went down — rammed by a ${FOES[foe.kind].name}.`;
      state.over = true;
    }
    return EVENT_HIT;
  }

  function sinkFoe(foe, index) {
    const def = FOES[foe.kind];
    state.foes.splice(index, 1);
    state.foesSunk += 1;
    state.foesLeft -= 1;
    // The combo caps at x8: past that the multiplier stops growing, so the
    // score stays honest and the log never reads "+150 x73".
    state.combo = Math.min(state.combo + 1, 8);
    state.comboTimer = 3;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    award(def.score, foe.x, foe.y, state.combo >= 3 ? `COMBO x${state.combo}` : '');
    burst(foe.x, foe.y, def.eye, 16);
    log(`${def.name} sunk! (+${def.score} x${Math.max(1, state.combo)})`);
    if (foe.kind === 'murk') {
      state.feats.add('Old Murk driven off');
      log('Old Murk dissolves into the dawn. Lantern Bay is safe!');
    }
    checkFeats();
  }

  function fireBolt() {
    const p = state.player;
    const n = state.shots;
    for (let i = 0; i < n; i += 1) {
      const offset = n === 1 ? 0 : (i - (n - 1) / 2) * 22;
      state.bolts.push({
        x: p.x + p.width / 2 + offset,
        y: p.y - 6,
        vx: 0,
        vy: -KEEPER.boltSpeed,
        width: state.boltWidth,
        damage: state.boltDamage,
      });
    }
    state.shotsFired += n;
    p.fireCooldown = state.fireRate;
  }

  // `mouseX` steers the skiff toward the pointer when set; `attractMode` runs
  // the bay behind the title screen, where nothing can be lost or end.
  function step(dt, move, firing, mouseX, attractMode) {
    if (state.over) return EVENT_OVER;
    state.time += dt;
    const p = state.player;

    // Steering: keys, or the mouse pulling the skiff toward the pointer.
    const speed = p.speed * dt;
    if (mouseX !== null && mouseX !== undefined) {
      const centre = p.x + p.width / 2;
      const diff = mouseX - centre;
      p.x += Math.max(-speed, Math.min(speed, diff));
    } else {
      p.x += move.x * speed;
      p.y += move.y * speed * 0.55;
    }
    p.x = Math.max(8, Math.min(FIELD.width - p.width - 8, p.x));
    p.y = Math.max(PIER_Y - 190, Math.min(PIER_Y - 8, p.y));

    p.fireCooldown -= dt;
    if (firing && p.fireCooldown <= 0) fireBolt();

    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    if (state.choosing) return 0;

    // Spawning.
    if (state.waveActive) {
      state.spawnTimer -= dt;
      if (state.spawnQueue.length > 0 && state.spawnTimer <= 0) {
        spawnFoe(state.spawnQueue.shift());
        state.spawnTimer = WAVES[state.wave - 1].interval;
      }
    }

    // Foes move: each kind by its behaviour. A foe clinging to a lamp
    // (attachedLamp set) stays put and chews: 0.9 s to shoot it off before
    // the lamp goes out — the last chance the game always gives you.
    let events = 0;
    for (let i = state.foes.length - 1; i >= 0; i -= 1) {
      const foe = state.foes[i];
      const def = FOES[foe.kind];
      foe.phase += dt;
      if (foe.flashed > 0) foe.flashed -= dt;
      if (foe.attachedLamp !== undefined) {
        foe.attachTimer -= dt;
        foe.flashed = 0.08;
        if (foe.attachTimer <= 0) {
          state.foes.splice(i, 1);
          state.foesLeft -= 1;
          events |= loseLamp(foe, foe.attachedLamp);
          if (state.over) return EVENT_OVER | events;
        }
        continue;
      }
      if (foe.kind === 'squawker') {
        foe.x += (foe.vx + Math.sin(foe.phase * 3) * 140) * dt;
        foe.y += foe.vy * dt;
      } else if (foe.kind === 'clinger') {
        foe.x += Math.sin(foe.phase * 2) * 40 * dt;
        foe.y += foe.vy * dt;
      } else if (foe.kind === 'snuffer') {
        const target = lampAt(foe.x);
        const lampX = target >= 0 ? LAMP_X[target] : FIELD.width / 2;
        foe.x += Math.max(-90, Math.min(90, (lampX - foe.x) * 0.8)) * dt;
        foe.y += foe.vy * dt;
      } else if (foe.kind === 'douser') {
        foe.y += foe.vy * 0.4 * dt;
        foe.x += Math.sin(foe.phase) * 60 * dt;
        foe.spitTimer -= dt;
        if (foe.spitTimer <= 0 && foe.y > 60 && foe.y < 420) {
          foe.spitTimer = random.range(2.2, 3.4);
          state.inks.push({ x: foe.x, y: foe.y + 20, vy: 260, radius: 10 });
          log('Douser spits ink at the lamps!');
        }
      } else if (foe.kind === 'wrecker') {
        foe.y = Math.min(foe.y + foe.vy * dt, PIER_Y - 24);
        foe.x += Math.sin(foe.phase * 0.7) * 50 * dt;
      } else {
        foe.y += foe.vy * dt;
      }

      // Near miss: a foe slipping past the skiff pays for the risk.
      if (!foe.nearMissed && foe.y > p.y + p.height + 6 && Math.abs(foe.x - (p.x + p.width / 2)) < 70) {
        foe.nearMissed = true;
        state.nearMisses += 1;
        state.combo = Math.min(state.combo + 1, 8);
        state.comboTimer = 3;
        state.bestCombo = Math.max(state.bestCombo, state.combo);
        state.score += state.nearMissBonus;
        addFloater(p.x + 32, p.y - 24, `CLOSE! +${state.nearMissBonus}`, '#4de8e0');
        log('Near miss — the crowd gasps!');
        checkFeats();
      }

      // Reached the pier: only a foe that actually lands on a lit lamp
      // threatens it — one that wrecks on the boards between two posts dies
      // harmlessly, and the log says so. A foe on a lamp clings there for
      // 0.9 s before the lamp goes out: shoot it off in time and the lamp
      // stands. Old Murk, the Fog King, swallows a lamp at once.
      if (foe.y >= PIER_Y - 10) {
        if (attractMode) {
          state.foes.splice(i, 1);
          state.foesLeft -= 1;
          continue;
        }
        const near = lampAt(foe.x);
        if (near < 0 || Math.abs(LAMP_X[near] - foe.x) > 70) {
          state.foes.splice(i, 1);
          state.foesLeft -= 1;
          log(`${FOES[foe.kind].name} wrecked on the boards.`);
          burst(foe.x, PIER_Y - 10, '#8a6d4b', 8);
          continue;
        }
        if (foe.kind === 'murk') {
          state.foes.splice(i, 1);
          state.foesLeft -= 1;
          events |= loseLamp(foe, near);
          if (state.over) return EVENT_OVER | events;
          continue;
        }
        foe.attachedLamp = near;
        foe.attachTimer = 0.9;
        foe.x = LAMP_X[near];
        foe.y = PIER_Y - 58;
        foe.vy = 0;
        log(`${FOES[foe.kind].name} is on Lamp ${near + 1} — shoot it off!`);
        continue;
      }

      // Rammed the skiff (never in attract mode, never a foe chewing a lamp).
      const px = p.x + p.width / 2;
      const py = p.y + p.height / 2;
      if (!attractMode && foe.attachedLamp === undefined && Math.abs(foe.x - px) < foe.radius + 26 && Math.abs(foe.y - py) < foe.radius + 12) {
        state.foes.splice(i, 1);
        state.foesLeft -= 1;
        events |= hitPlayer(foe);
        if (state.over) return EVENT_OVER | events;
      }
    }

    // Bolts fly and hit. A bolt is a seeking light: it bends gently toward
    // the nearest foe above it, so a well-aimed shot lands even as the dark
    // drifts — positioning still matters, but the bolts are not wasted.
    for (let i = state.bolts.length - 1; i >= 0; i -= 1) {
      const bolt = state.bolts[i];
      let nearest = null;
      let nearestDist = 170;
      for (const foe of state.foes) {
        if (foe.y > bolt.y + 20) continue;
        const d = Math.abs(foe.x - bolt.x);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = foe;
        }
      }
      if (nearest) {
        const dir = nearest.x > bolt.x ? 1 : -1;
        bolt.vx = Math.max(-240, Math.min(240, bolt.vx + dir * 900 * dt));
      } else {
        bolt.vx *= Math.max(0, 1 - 2 * dt);
      }
      bolt.x += bolt.vx * dt;
      bolt.y += bolt.vy * dt;
      if (bolt.y < -20) {
        state.bolts.splice(i, 1);
        // A miss costs nothing by itself: the combo only dies when its
        // timer runs out or the Firefly takes a hit. Missing into the sky
        // should not punish a player who is aiming at the next foe.
        continue;
      }
      let consumed = false;
      for (let j = state.foes.length - 1; j >= 0; j -= 1) {
        const foe = state.foes[j];
        const def = FOES[foe.kind];
        if (Math.abs(bolt.x - foe.x) < foe.radius + bolt.width / 2 && Math.abs(bolt.y - foe.y) < foe.radius + 10) {
          state.shotsHit += 1;
          // Point blank: a foe shot at arm's length pays double.
          if (foe.y > PIER_Y - 260) {
            state.pointBlanks += 1;
            state.score += def.score;
            addFloater(foe.x, foe.y - 30, 'POINT BLANK! x2', '#ff5d8f');
            log('Point blank! Double pay for the risk.');
          }
          foe.hp -= bolt.damage;
          foe.flashed = 0.12;
          burst(bolt.x, bolt.y, '#ffe9a8', 4);
          state.bolts.splice(i, 1);
          consumed = true;
          if (foe.hp <= 0) sinkFoe(foe, j);
          break;
        }
      }
      if (consumed) continue;
      // A bolt can pop a falling ink blob before it reaches the pier: the
      // one counterplay the Douser's spit has, and the reason to watch the sky.
      for (let j = state.inks.length - 1; j >= 0; j -= 1) {
        const ink = state.inks[j];
        if (Math.abs(bolt.x - ink.x) < ink.radius + bolt.width / 2 && Math.abs(bolt.y - ink.y) < ink.radius + 10) {
          state.inks.splice(j, 1);
          state.bolts.splice(i, 1);
          state.score += 25;
          addFloater(ink.x, ink.y, '+25 INK POPPED!', '#c77dff');
          burst(ink.x, ink.y, '#c77dff', 6);
          break;
        }
      }
    }

    // Ink blobs fall on the lamps.
    for (let i = state.inks.length - 1; i >= 0; i -= 1) {
      const ink = state.inks[i];
      ink.y += ink.vy * dt;
      if (ink.y >= PIER_Y - 6) {
        state.inks.splice(i, 1);
        if (attractMode) continue;
        // Ink only kills a lamp it actually lands on: a blob splashing
        // between two posts is harmless, and the log says so.
        const near = lampAt(ink.x);
        if (near < 0 || Math.abs(LAMP_X[near] - ink.x) > 50) {
          log('Ink blob splashed harmlessly between the lamps.');
          burst(ink.x, PIER_Y - 10, '#120a24', 8);
          continue;
        }
        state.lamps -= 1;
        log(`Ink blob smothered Lamp ${near + 1}!`);
        addFloater(ink.x, PIER_Y - 30, 'LAMP OUT!', '#ff3b30');
        burst(ink.x, PIER_Y - 20, '#120a24', 12);
        events |= EVENT_LAMP_LOST;
        if (state.lamps <= 0) {
          state.deathCause = 'The last lamp drowned in ink.';
          state.over = true;
          return EVENT_OVER | events;
        }
      }
    }

    // Particles and floating scores fade.
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 300 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      const fl = state.floaters[i];
      fl.y -= 42 * dt;
      fl.life -= dt;
      if (fl.life <= 0) state.floaters.splice(i, 1);
    }

    // Wave cleared: all spawned foes dealt with. In attract mode the bay
    // just starts the next wave on its own, so the title never goes quiet.
    if (state.waveActive && state.spawnQueue.length === 0 && state.foes.length === 0) {
      state.waveActive = false;
      if (attractMode) {
        startWave(state.wave >= WAVES.length ? 1 : state.wave + 1);
        return events;
      }
      const clearBonus = 250 * state.wave;
      state.score += clearBonus;
      addFloater(FIELD.width / 2, 300, `WAVE ${state.wave} CLEAR! +${clearBonus}`, '#ffe9a8');
      log(`Wave ${state.wave}/8 cleared! Bonus +${clearBonus}.`);
      if (state.lamps === KEEPER.startLamps) {
        state.feats.add('Perfect wave');
        log('Perfect wave — not a lamp lost!');
      }
      if (state.wave === 4) state.feats.add('Wave 4 cleared');
      if (state.wave === 8) {
        state.feats.add('Wave 8 cleared');
        state.feats.add('Lampkeeper legend');
        state.deathCause = '';
        state.over = true;
        log('All 8 waves held! Lantern Bay shines on.');
        return EVENT_OVER | EVENT_WAVE_CLEAR;
      }
      events |= EVENT_WAVE_CLEAR;
      state.waveClearTimer = 1.4;
      offerUpgrades();
      if (!state.choosing) {
        // The refit book is empty: sail straight into the next wave instead
        // of waiting on an upgrade screen with nothing to pick.
        startWave(state.wave + 1);
      }
    }

    return events;
  }

  function reset() {
    const fresh = freshState();
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, fresh);
    startWave(1);
    log('Mira Sol takes the Firefly out. "Shoot the dark, guard the lamps."');
  }

  function nextWave() {
    if (state.choosing) return;
    startWave(state.wave + 1);
  }

  reset();

  return {
    state,
    step,
    reset,
    nextWave,
    takeUpgrade,
    lamps: () => lampPositions(state.lamps),
    lampX: LAMP_X,
    pierY: PIER_Y,
  };
}
