// Harbour Lights — the renderer: one canvas, one art direction. Dusk harbour:
// indigo sky with a low moon, warm lamp glow cones over a teal bay, a wooden
// pier, and dark foes with glowing eyes so the nearest threat always reads.
// The HUD is part of the picture: score at the top, lives in a corner, the
// wave number, foe counts and the harbour log all on screen at once.
import { FIELD, FOES, KEEPER, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_UPGRADE = 'upgrade';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawSky(time) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height * 0.62);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height * 0.62);
    // Moon, low over the bay.
    ctx.save();
    ctx.fillStyle = '#f5ead0';
    ctx.beginPath();
    ctx.arc(1080, 110, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(245,234,208,0.18)';
    ctx.beginPath();
    ctx.arc(1080, 110, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Stars, twinkling.
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 46; i += 1) {
      const sx = (i * 173 + 41) % FIELD.width;
      const sy = (i * 97 + 23) % 240;
      const tw = 0.35 + 0.3 * Math.sin(time * 2 + i);
      ctx.globalAlpha = tw;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    // Rooftops of Lantern Bay across the water.
    ctx.fillStyle = '#17102a';
    const roofs = [0, 90, 210, 330, 470, 620, 760, 900, 1040, 1180];
    for (let i = 0; i < roofs.length; i += 1) {
      const w = 110 + (i % 3) * 22;
      const h = 46 + (i % 4) * 18;
      ctx.fillRect(roofs[i], 430 - h, w, h);
      ctx.beginPath();
      ctx.moveTo(roofs[i] - 6, 430 - h);
      ctx.lineTo(roofs[i] + w / 2, 430 - h - 26);
      ctx.lineTo(roofs[i] + w + 6, 430 - h);
      ctx.closePath();
      ctx.fill();
      // Lit windows.
      ctx.fillStyle = '#ffb347';
      for (let k = 0; k < 3; k += 1) {
        if ((i + k) % 2 === 0) ctx.fillRect(roofs[i] + 14 + k * 30, 430 - h + 14, 10, 12);
      }
      ctx.fillStyle = '#17102a';
    }
  }

  function drawWater(time) {
    const g = ctx.createLinearGradient(0, 430, 0, FIELD.height);
    g.addColorStop(0, PALETTE.waterTop);
    g.addColorStop(1, PALETTE.waterDeep);
    ctx.fillStyle = g;
    ctx.fillRect(0, 430, FIELD.width, FIELD.height - 430);
    // Shimmering lanes under the moon and the lamps.
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#f5ead0';
    for (let i = 0; i < 9; i += 1) {
      const w = 60 + i * 26;
      ctx.fillRect(1080 - w / 2 + Math.sin(time + i) * 8, 446 + i * 34, w, 5);
    }
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = PALETTE.lampGlow;
    for (let i = 0; i < 5; i += 1) {
      const x = 140 + i * 250;
      ctx.fillRect(x - 26, 470 + i * 12, 52, 4);
      ctx.fillRect(x - 18, 500 + i * 12, 36, 4);
    }
    ctx.restore();
    // Slow fog wisps over the water.
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = '#cfd8ff';
    for (let i = 0; i < 4; i += 1) {
      const fx = ((time * 22 + i * 340) % (FIELD.width + 360)) - 180;
      ctx.beginPath();
      ctx.ellipse(fx, 520 + i * 44, 180, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // Two moored lantern boats, bobbing on the swell.
    for (let i = 0; i < 2; i += 1) {
      const bx = i === 0 ? 300 : 980;
      const by = (i === 0 ? 560 : 600) + Math.sin(time * 1.2 + i * 2) * 4;
      ctx.save();
      ctx.translate(bx, by);
      ctx.fillStyle = '#3a2a1a';
      ctx.beginPath();
      ctx.moveTo(-34, 0);
      ctx.lineTo(34, 0);
      ctx.lineTo(24, 12);
      ctx.lineTo(-24, 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(0, -12, 7, 0, Math.PI * 2);
      ctx.fill();
      const bglow = ctx.createRadialGradient(0, -12, 2, 0, -12, 40);
      bglow.addColorStop(0, 'rgba(255,179,71,0.5)');
      bglow.addColorStop(1, 'rgba(255,179,71,0)');
      ctx.fillStyle = bglow;
      ctx.beginPath();
      ctx.arc(0, -12, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawLighthouse(time) {
    // The bay's lighthouse, far left on the rocks, sweeping its beam.
    const lx = 58;
    const baseY = 430;
    ctx.fillStyle = '#1c1430';
    ctx.beginPath();
    ctx.moveTo(lx - 26, baseY);
    ctx.lineTo(lx - 16, baseY - 130);
    ctx.lineTo(lx + 16, baseY - 130);
    ctx.lineTo(lx + 26, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(lx - 20, baseY - 118, 40, 10);
    ctx.fillStyle = '#ff5d8f';
    ctx.fillRect(lx - 20, baseY - 96, 40, 8);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(lx, baseY - 140, 10, 0, Math.PI * 2);
    ctx.fill();
    // The sweeping beam: a translucent wedge that turns with the hour.
    const angle = 0.5 + 0.55 * Math.sin(time * 0.35);
    ctx.save();
    ctx.translate(lx, baseY - 140);
    ctx.rotate(angle);
    const beam = ctx.createLinearGradient(0, 0, 560, 0);
    beam.addColorStop(0, 'rgba(255,233,168,0.28)');
    beam.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(560, -52);
    ctx.lineTo(560, 52);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPier(lamps, foes) {
    const pierY = FIELD.height - 96;
    ctx.fillStyle = PALETTE.pier;
    ctx.fillRect(0, pierY, FIELD.width, 96);
    ctx.fillStyle = PALETTE.pierEdge;
    ctx.fillRect(0, pierY, FIELD.width, 6);
    // Planks.
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    for (let x = 32; x < FIELD.width; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, pierY + 6);
      ctx.lineTo(x, FIELD.height);
      ctx.stroke();
    }
    // Lamps: warm cones of light over the pier, dark when snuffed.
    for (const lamp of lamps) {
      if (lamp.lit) {
        const glow = ctx.createRadialGradient(lamp.x, pierY - 58, 4, lamp.x, pierY - 58, 130);
        glow.addColorStop(0, 'rgba(255,179,71,0.55)');
        glow.addColorStop(1, 'rgba(255,179,71,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lamp.x, pierY - 58, 130, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3a2a1a';
        ctx.fillRect(lamp.x - 3, pierY - 58, 6, 58);
        ctx.fillStyle = PALETTE.lampCore;
        ctx.beginPath();
        ctx.arc(lamp.x, pierY - 58, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = PALETTE.lampGlow;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(lamp.x, pierY - 58, 16, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#241a2e';
        ctx.fillRect(lamp.x - 3, pierY - 58, 6, 58);
        ctx.fillStyle = '#3d3350';
        ctx.beginPath();
        ctx.arc(lamp.x, pierY - 58, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff3b30';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('OUT', lamp.x, pierY - 74);
      }
      // A foe chewing a lamp: a flashing red ring and a warning — shoot it off.
      const chewer = foes.find((f) => f.attachedLamp !== undefined && f.x === lamp.x);
      if (chewer) {
        ctx.strokeStyle = `rgba(255,59,48,${0.5 + 0.5 * Math.sin(chewer.attachTimer * 18)})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(lamp.x, pierY - 58, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ff3b30';
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('SHOOT IT OFF!', lamp.x, pierY - 92);
      }
    }
  }

  function drawSkiff(p) {
    ctx.save();
    ctx.translate(p.x + p.width / 2, p.y + p.height / 2);
    // Wake.
    ctx.fillStyle = 'rgba(191,232,226,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 26, 44, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Hull: a little wooden skiff with a lantern on the bow.
    ctx.fillStyle = '#6b3f22';
    ctx.beginPath();
    ctx.moveTo(-34, -4);
    ctx.lineTo(34, -4);
    ctx.lineTo(26, 12);
    ctx.lineTo(-26, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.hull;
    ctx.fillRect(-30, -8, 60, 6);
    ctx.fillStyle = '#2a1b4d';
    ctx.beginPath();
    ctx.arc(0, -14, 9, 0, Math.PI * 2);
    ctx.fill();
    // Mira, the lampkeeper, at the tiller.
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(-8, -18, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5d8f';
    ctx.fillRect(-14, -24, 12, 5);
    // Bow lantern glow.
    const glow = ctx.createRadialGradient(30, -10, 2, 30, -10, 34);
    glow.addColorStop(0, 'rgba(255,233,168,0.9)');
    glow.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(30, -10, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFoe(foe) {
    const def = FOES[foe.kind];
    ctx.save();
    ctx.translate(foe.x, foe.y);
    if (foe.flashed > 0) ctx.globalAlpha = 0.55;
    if (foe.kind === 'murk') {
      // Old Murk: a rolling fog bank with two lamp-yellow eyes. A pale rim
      // keeps the dark fog readable against the dusk sky.
      const fog = ctx.createRadialGradient(0, 0, 10, 0, 0, foe.radius);
      fog.addColorStop(0, 'rgba(30,22,60,0.95)');
      fog.addColorStop(0.7, 'rgba(16,12,36,0.85)');
      fog.addColorStop(1, 'rgba(16,12,36,0)');
      ctx.fillStyle = fog;
      ctx.beginPath();
      ctx.arc(0, 0, foe.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,233,168,0.4)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, foe.radius * 0.92, 0, Math.PI * 2);
      ctx.stroke();
      const eyeGlow = ctx.createRadialGradient(-28, -12, 2, -28, -12, 26);
      eyeGlow.addColorStop(0, 'rgba(255,233,168,0.8)');
      eyeGlow.addColorStop(1, 'rgba(255,233,168,0)');
      ctx.fillStyle = eyeGlow;
      ctx.beginPath();
      ctx.arc(-28, -12, 26, 0, Math.PI * 2);
      ctx.arc(28, -12, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.eye;
      ctx.beginPath();
      ctx.arc(-28, -12, 13, 0, Math.PI * 2);
      ctx.arc(28, -12, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0d0a1e';
      ctx.beginPath();
      ctx.arc(-28, -12, 5, 0, Math.PI * 2);
      ctx.arc(28, -12, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffe9a8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-40, 26);
      ctx.quadraticCurveTo(0, 44, 40, 26);
      ctx.stroke();
    } else if (foe.kind === 'snuffer') {
      // Gloombat: wings spread, diving.
      ctx.fillStyle = def.colour;
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.quadraticCurveTo(-12, -22, 0, -6);
      ctx.quadraticCurveTo(12, -22, 26, 0);
      ctx.quadraticCurveTo(0, 12, -26, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 2, 11, 0, Math.PI * 2);
      ctx.fill();
    } else if (foe.kind === 'clinger') {
      // Drift mine: spiked iron ball.
      ctx.fillStyle = def.colour;
      ctx.beginPath();
      ctx.arc(0, 0, foe.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a6d4b';
      ctx.lineWidth = 3;
      for (let a = 0; a < 8; a += 1) {
        const ang = (a / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * foe.radius * 0.8, Math.sin(ang) * foe.radius * 0.8);
        ctx.lineTo(Math.cos(ang) * (foe.radius + 9), Math.sin(ang) * (foe.radius + 9));
        ctx.stroke();
      }
    } else if (foe.kind === 'squawker') {
      // Storm crow: sharp beak, swept wings.
      ctx.fillStyle = def.colour;
      ctx.beginPath();
      ctx.moveTo(-20, 4);
      ctx.lineTo(14, -8);
      ctx.lineTo(24, 0);
      ctx.lineTo(14, 8);
      ctx.lineTo(-20, 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.moveTo(20, -2);
      ctx.lineTo(32, 2);
      ctx.lineTo(20, 6);
      ctx.closePath();
      ctx.fill();
    } else if (foe.kind === 'douser') {
      // Ink squid: dome and trailing tentacles.
      ctx.fillStyle = def.colour;
      ctx.beginPath();
      ctx.arc(0, -4, foe.radius, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = def.colour;
      ctx.lineWidth = 4;
      for (let t = -2; t <= 2; t += 1) {
        ctx.beginPath();
        ctx.moveTo(t * 8, 12);
        ctx.quadraticCurveTo(t * 10, 26, t * 12 + Math.sin(foe.phase * 4 + t) * 4, 32);
        ctx.stroke();
      }
    } else if (foe.kind === 'wrecker') {
      // Rust crab: wide shell, two claws.
      ctx.fillStyle = def.colour;
      ctx.beginPath();
      ctx.ellipse(0, 0, foe.radius, foe.radius * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-foe.radius - 4, -6, 8, 0, Math.PI * 2);
      ctx.arc(foe.radius + 4, -6, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a6d4b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-foe.radius, 10);
      ctx.lineTo(-foe.radius - 12, 20);
      ctx.moveTo(foe.radius, 10);
      ctx.lineTo(foe.radius + 12, 20);
      ctx.stroke();
    }
    // Glowing eyes on every foe: the eye finds the nearest threat first.
    if (foe.kind !== 'murk') {
      ctx.fillStyle = def.eye;
      ctx.beginPath();
      ctx.arc(-6, -2, 3.5, 0, Math.PI * 2);
      ctx.arc(6, -2, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // HP pips for armoured foes.
    if (def.hp > 1) {
      ctx.fillStyle = '#ffffff';
      for (let h = 0; h < def.hp; h += 1) {
        ctx.globalAlpha = h < foe.hp ? 0.9 : 0.25;
        ctx.fillRect(-12 + h * 9, -foe.radius - 14, 7, 4);
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawHud(state, best) {
    // Top bar: score big and centred, best beside it.
    ctx.fillStyle = 'rgba(10,8,26,0.72)';
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SCORE ${state.score.toLocaleString('en-US')}`, FIELD.width / 2, 42);
    ctx.fillStyle = '#bfe8e2';
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`BEST ${Math.max(best, state.score).toLocaleString('en-US')}`, 24, 40);
    // Lives / credits in the top-right corner.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ff5d8f';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`LIVES ${'●'.repeat(Math.max(0, state.lives))}${'○'.repeat(Math.max(0, KEEPER.startLives - state.lives))}`, FIELD.width - 24, 32);
    ctx.fillStyle = '#ffb347';
    ctx.font = '16px sans-serif';
    ctx.fillText(`LAMPS ${state.lamps}/5`, FIELD.width - 24, 54);
    // Wave, foes and upgrades under the bar.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#4de8e0';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`WAVE ${state.wave}/8 — ${state.waveLabel}`, 24, 96);
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px sans-serif';
    ctx.fillText(`FOES LEFT ${state.foesLeft}   SUNK ${state.foesSunk}   UPGRADES ${state.upgradesTaken}/6   FEATS ${state.feats.size}/20`, 24, 122);
    // Combo meter, right side under the lives.
    if (state.combo >= 2) {
      ctx.textAlign = 'right';
      ctx.fillStyle = state.combo >= 5 ? '#ff5d8f' : '#ffe9a8';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(`COMBO x${state.combo}`, FIELD.width - 24, 100);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(FIELD.width - 224, 110, 200, 8);
      ctx.fillStyle = '#ff5d8f';
      ctx.fillRect(FIELD.width - 224, 110, 200 * Math.max(0, state.comboTimer / 3), 8);
    }
    // Harbour log: a side panel of named events, bottom right.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(10,8,26,0.66)';
    roundRect(ctx, FIELD.width - 356, FIELD.height - 236, 332, 212, 10);
    ctx.fill();
    ctx.fillStyle = '#4de8e0';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('HARBOR LOG — LANTERN BAY', FIELD.width - 340, FIELD.height - 210);
    ctx.fillStyle = '#e8e4ff';
    ctx.font = '13px sans-serif';
    for (let i = 0; i < state.log.length; i += 1) {
      ctx.fillText(`› ${state.log[i]}`, FIELD.width - 340, FIELD.height - 188 + i * 22, 312);
    }
    // Controls hint, bottom left.
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '13px sans-serif';
    ctx.fillText('ARROWS / WASD or MOUSE to steer — SPACE or CLICK to fire — P pause — M mute', 24, FIELD.height - 14);
  }

  function drawFloaters(state) {
    ctx.textAlign = 'center';
    for (const fl of state.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, fl.life));
      ctx.fillStyle = fl.colour;
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.colour;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawTitle(state) {
    ctx.fillStyle = 'rgba(10,8,26,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 84px sans-serif';
    ctx.fillText('HARBOUR LIGHTS', FIELD.width / 2, 250);
    ctx.fillStyle = '#4de8e0';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Defend Lantern Bay — shoot the dark, guard the lamps', FIELD.width / 2, 296);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px sans-serif';
    ctx.fillText('Mira Sol, Lampkeeper of Lantern Bay, takes the skiff Firefly out against the dark tide.', FIELD.width / 2, 340);
    ctx.fillText('Snuffers dive at your lamps. Clingers drift. Squawkers swoop. Dousers spit ink.', FIELD.width / 2, 370);
    ctx.fillText('A foe on a lamp clings there — shoot it off before the lamp goes out!', FIELD.width / 2, 400);
    ctx.fillText('Near misses and point-blank shots pay double — risk is the fastest way to a big score.', FIELD.width / 2, 428);
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('8 WAVES  •  6 FOE KINDS  •  12 UPGRADES  •  20 FEATS  •  5 LAMPS TO GUARD', FIELD.width / 2, 452);
    ctx.fillStyle = '#ff5d8f';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('PRESS SPACE OR CLICK TO SET SAIL', FIELD.width / 2, 520);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '16px sans-serif';
    ctx.fillText('Arrows / WASD or mouse to steer — Space or click to fire — P pause', FIELD.width / 2, 556);
  }

  function drawUpgrade(state) {
    ctx.fillStyle = 'rgba(10,8,26,0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(`WAVE ${state.wave}/8 CLEAR!`, FIELD.width / 2, 170);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px sans-serif';
    ctx.fillText(`Score ${state.score.toLocaleString('en-US')} — pick a refit for the Firefly (press 1, 2 or 3)`, FIELD.width / 2, 210);
    for (let i = 0; i < state.upgradeChoices.length; i += 1) {
      const u = state.upgradeChoices[i];
      const x = FIELD.width / 2 - 460 + i * 320;
      ctx.fillStyle = 'rgba(77,232,224,0.12)';
      roundRect(ctx, x, 260, 280, 190, 14);
      ctx.fill();
      ctx.strokeStyle = '#4de8e0';
      ctx.lineWidth = 2;
      roundRect(ctx, x, 260, 280, 190, 14);
      ctx.stroke();
      ctx.fillStyle = '#4de8e0';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(`[${i + 1}] ${u.name}`, FIELD.width / 2 - 320 + i * 320, 310);
      ctx.fillStyle = '#ffffff';
      ctx.font = '17px sans-serif';
      ctx.fillText(u.text, FIELD.width / 2 - 320 + i * 320, 346);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = '14px sans-serif';
      ctx.fillText(`Refits fitted ${state.upgradesTaken}/6`, FIELD.width / 2 - 320 + i * 320, 420);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10,8,26,0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText('BECALMED — PAUSED', FIELD.width / 2, 380);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px sans-serif';
    ctx.fillText('Press P or Space to sail on', FIELD.width / 2, 424);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(10,8,26,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    const won = state.wave === 8 && state.lamps > 0 && state.foesLeft === 0;
    ctx.fillStyle = won ? '#4de8e0' : '#ff5d8f';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText(won ? 'LANTERN BAY SHINES ON!' : 'THE LAMPS GO DARK', FIELD.width / 2, 210);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText(`FINAL SCORE ${state.score.toLocaleString('en-US')}`, FIELD.width / 2, 280);
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px sans-serif';
    const accuracy = state.shotsFired === 0 ? 0 : Math.round((state.shotsHit / state.shotsFired) * 100);
    const lines = [
      `Waves held ${Math.min(state.wave, 8)}/8  •  Foes sunk ${state.foesSunk}  •  Best combo x${state.bestCombo}`,
      `Near misses ${state.nearMisses}  •  Point-blank shots ${state.pointBlanks}  •  Accuracy ${accuracy}%`,
      `Upgrades fitted ${state.upgradesTaken}/6  •  Feats earned ${state.feats.size}/20  •  Lamps standing ${state.lamps}/5`,
    ];
    for (let i = 0; i < lines.length; i += 1) ctx.fillText(lines[i], FIELD.width / 2, 330 + i * 36);
    if (state.deathCause) {
      ctx.fillStyle = '#ffb347';
      ctx.font = '19px sans-serif';
      ctx.fillText(state.deathCause, FIELD.width / 2, 462);
    }
    ctx.fillStyle = '#ff5d8f';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('PRESS SPACE — SAIL AGAIN, INSTANTLY', FIELD.width / 2, 530);
    if (state.score >= best && state.score > 0) {
      ctx.fillStyle = '#4de8e0';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('NEW BEST SCORE!', FIELD.width / 2, 576);
    }
  }

  function draw(state, screen, best, lamps) {
    const time = state.time;
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    drawSky(time);
    drawLighthouse(time);
    drawWater(time);
    drawPier(lamps, state.foes);
    // Ink blobs.
    for (const ink of state.inks) {
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.arc(ink.x, ink.y, ink.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c77dff';
      ctx.beginPath();
      ctx.arc(ink.x - 3, ink.y - 3, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Light bolts.
    for (const bolt of state.bolts) {
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(bolt.x - bolt.width / 2, bolt.y - 14, bolt.width, 26);
      ctx.fillStyle = '#ffb347';
      ctx.fillRect(bolt.x - bolt.width / 2, bolt.y + 8, bolt.width, 8);
    }
    for (const foe of state.foes) drawFoe(foe);
    if (screen !== SCREEN_TITLE) drawSkiff(state.player);
    drawFloaters(state);
    drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state);
    else if (screen === SCREEN_UPGRADE) drawUpgrade(state);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
