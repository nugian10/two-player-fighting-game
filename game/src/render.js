// Everything the eye sees: the dusk arena, the two spirits, the HUD and the
// banners. Pure canvas 2D, no images — every shape is drawn from the fight
// state, so a screenshot is always a true frame of the game.

import { FIGHTER_HEIGHT, FIGHTER_WIDTH, MAX_HP, MAX_METER, SPECIAL_COST, STAGE } from './fight.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_PAUSED = 'paused';

/** The START button on the title screen, in canvas coordinates (for clicks). */
export const TITLE_BUTTON = { x: 380, y: 460, w: 200, h: 52 };

const FONT = '"Arial Black", "Segoe UI", sans-serif';
const BODY_FONT = '"Segoe UI", Arial, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, match, time) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE.height);
  sky.addColorStop(0, '#2b1a4e');
  sky.addColorStop(0.45, '#7a2d5e');
  sky.addColorStop(0.75, '#e8632c');
  sky.addColorStop(1, '#3a1c33');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);

  // Low sun and drifting clouds.
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(480, 330, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 210, 62, 0.25)';
  ctx.beginPath();
  ctx.arc(480, 330, 78, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((time * 6 + i * 340) % 1100) - 70;
    ctx.beginPath();
    ctx.ellipse(cx, 90 + i * 36, 90, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mountain ridges.
  ctx.fillStyle = '#3d2050';
  ctx.beginPath();
  ctx.moveTo(0, 400);
  ctx.lineTo(140, 250);
  ctx.lineTo(300, 380);
  ctx.lineTo(470, 230);
  ctx.lineTo(640, 380);
  ctx.lineTo(800, 260);
  ctx.lineTo(960, 390);
  ctx.lineTo(960, 470);
  ctx.lineTo(0, 470);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c1740';
  ctx.beginPath();
  ctx.moveTo(0, 430);
  ctx.lineTo(200, 330);
  ctx.lineTo(420, 430);
  ctx.lineTo(660, 320);
  ctx.lineTo(960, 430);
  ctx.lineTo(960, 470);
  ctx.lineTo(0, 470);
  ctx.closePath();
  ctx.fill();

  // Stone floor.
  const floor = ctx.createLinearGradient(0, STAGE.ground, 0, STAGE.height);
  floor.addColorStop(0, '#5b4a68');
  floor.addColorStop(1, '#33273d');
  ctx.fillStyle = floor;
  ctx.fillRect(0, STAGE.ground, STAGE.width, STAGE.height - STAGE.ground);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, STAGE.ground);
  ctx.lineTo(STAGE.width, STAGE.ground);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  for (let i = 1; i < 6; i += 1) {
    const y = STAGE.ground + i * 13;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(STAGE.width, y);
    ctx.stroke();
  }

  // Braziers at both ends, flames flickering with time.
  for (const bx of [70, 890]) {
    ctx.fillStyle = '#241a2e';
    ctx.fillRect(bx - 16, STAGE.ground - 26, 32, 26);
    ctx.fillStyle = '#4a3550';
    ctx.fillRect(bx - 22, STAGE.ground - 32, 44, 8);
    const flick = Math.sin(time * 9 + bx) * 4;
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(bx - 12, STAGE.ground - 32);
    ctx.quadraticCurveTo(bx - 14, STAGE.ground - 58 + flick, bx, STAGE.ground - 66 + flick);
    ctx.quadraticCurveTo(bx + 14, STAGE.ground - 58 + flick, bx + 12, STAGE.ground - 32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(bx - 6, STAGE.ground - 32);
    ctx.quadraticCurveTo(bx - 7, STAGE.ground - 48 + flick, bx, STAGE.ground - 54 + flick);
    ctx.quadraticCurveTo(bx + 7, STAGE.ground - 48 + flick, bx + 6, STAGE.ground - 32);
    ctx.closePath();
    ctx.fill();
  }
}

function drawParticles(ctx, match) {
  for (const p of match.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.colour;
    if (p.kind === 'spark') {
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawProjectiles(ctx, match, time) {
  for (const p of match.projectiles) {
    const pulse = 1 + Math.sin(time * 18) * 0.15;
    const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius * 2.4);
    glow.addColorStop(0, p.owner.def.accent);
    glow.addColorStop(0.4, p.owner.def.glow);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 2.4 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFighter(ctx, f, time) {
  const def = f.def;
  const bob = f.state === 'idle' ? Math.sin(time * 3 + (f.facing > 0 ? 0 : 2)) * 2 : 0;
  ctx.save();
  ctx.translate(f.x, f.y + bob * 0.2);
  // Ground shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko') {
    ctx.rotate(f.facing * -Math.PI / 2 * 0.94);
    ctx.translate(0, -6);
  } else if (f.state === 'hit') {
    ctx.rotate(f.facing * -0.16);
  } else if (f.state === 'win') {
    ctx.translate(0, -Math.abs(Math.sin(time * 5)) * 6);
  }
  ctx.scale(f.facing, 1);

  const lean = f.state === 'punch' ? 8 : f.state === 'kick' ? 6 : f.state === 'block' || f.state === 'blockstun' ? -4 : 0;
  const crouch = f.state === 'block' || f.state === 'blockstun' ? 12 : 0;
  ctx.translate(lean, crouch);

  const legSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  const tucked = f.state === 'jump' || !f.onGround;

  // Legs.
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (tucked) {
    ctx.moveTo(-8, -52);
    ctx.lineTo(-20, -26);
    ctx.moveTo(8, -52);
    ctx.lineTo(20, -30);
  } else if (f.state === 'kick') {
    ctx.moveTo(-8, -52);
    ctx.lineTo(-12, 0);
    ctx.moveTo(8, -52);
    ctx.lineTo(64, -34);
  } else {
    ctx.moveTo(-8, -52);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(8, -52);
    ctx.lineTo(8 - legSwing, 0);
  }
  ctx.stroke();

  // Body: a flame-shaped torso.
  ctx.fillStyle = def.body;
  ctx.beginPath();
  ctx.moveTo(-24, -52);
  ctx.quadraticCurveTo(-30, -96, -12, -104);
  ctx.quadraticCurveTo(0, -112, 12, -104);
  ctx.quadraticCurveTo(30, -96, 24, -52);
  ctx.quadraticCurveTo(0, -42, -24, -52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = def.light;
  ctx.beginPath();
  ctx.ellipse(0, -78, 13, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head.
  ctx.fillStyle = def.body;
  ctx.beginPath();
  ctx.arc(4, -122, 22, 0, Math.PI * 2);
  ctx.fill();
  // Fox ears for Pyra, heron crest for Zeph.
  if (def.name === 'PYRA') {
    ctx.beginPath();
    ctx.moveTo(-12, -138);
    ctx.lineTo(-16, -160);
    ctx.lineTo(-2, -144);
    ctx.closePath();
    ctx.moveTo(16, -140);
    ctx.lineTo(24, -160);
    ctx.lineTo(26, -140);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.moveTo(-12, -142);
    ctx.lineTo(-14, -154);
    ctx.lineTo(-6, -144);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.strokeStyle = def.light;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-6, -142);
    ctx.quadraticCurveTo(-26, -158, -34, -150);
    ctx.moveTo(0, -144);
    ctx.quadraticCurveTo(-18, -166, -30, -160);
    ctx.stroke();
  }
  // Flame hair / crest tuft.
  ctx.fillStyle = def.hair;
  ctx.beginPath();
  ctx.moveTo(-14, -134);
  ctx.quadraticCurveTo(-20, -152, -6, -148);
  ctx.quadraticCurveTo(-2, -160, 6, -148);
  ctx.quadraticCurveTo(18, -152, 14, -134);
  ctx.closePath();
  ctx.fill();

  // Eyes: determined, narrowed.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(10, -124, 5, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1030';
  ctx.beginPath();
  ctx.arc(12, -124, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Arms, posed by state.
  ctx.strokeStyle = def.body;
  ctx.lineWidth = 10;
  if (f.state === 'punch') {
    ctx.beginPath();
    ctx.moveTo(10, -88);
    ctx.lineTo(58, -82);
    ctx.moveTo(-10, -88);
    ctx.lineTo(-22, -66);
    ctx.stroke();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(60, -82, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'kick') {
    ctx.beginPath();
    ctx.moveTo(10, -88);
    ctx.lineTo(30, -70);
    ctx.moveTo(-10, -88);
    ctx.lineTo(-24, -70);
    ctx.stroke();
  } else if (f.state === 'special') {
    ctx.beginPath();
    ctx.moveTo(10, -88);
    ctx.lineTo(46, -96);
    ctx.moveTo(-8, -88);
    ctx.lineTo(44, -76);
    ctx.stroke();
    const glow = ctx.createRadialGradient(52, -86, 2, 52, -86, 26);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.5, def.glow);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(52, -86, 26, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'block' || f.state === 'blockstun') {
    ctx.beginPath();
    ctx.moveTo(10, -88);
    ctx.lineTo(34, -96);
    ctx.moveTo(-10, -88);
    ctx.lineTo(30, -76);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(159, 216, 255, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(36, -86, 16, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  } else if (f.state === 'win') {
    ctx.beginPath();
    ctx.moveTo(10, -88);
    ctx.lineTo(26, -132);
    ctx.moveTo(-10, -88);
    ctx.lineTo(-24, -66);
    ctx.stroke();
  } else if (f.state === 'jump' || !f.onGround) {
    ctx.beginPath();
    ctx.moveTo(10, -88);
    ctx.lineTo(28, -112);
    ctx.moveTo(-10, -88);
    ctx.lineTo(-26, -110);
    ctx.stroke();
  } else {
    const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 6 : Math.sin(time * 3) * 2;
    ctx.beginPath();
    ctx.moveTo(10, -88);
    ctx.lineTo(22 + swing, -62);
    ctx.moveTo(-10, -88);
    ctx.lineTo(-20 - swing, -62);
    ctx.stroke();
  }

  // Hit flash: a white veil over the body for a few frames after a blow.
  if (f.flash > 0) {
    ctx.globalAlpha = Math.min(0.75, f.flash * 6);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(4, -122, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-24, -52);
    ctx.quadraticCurveTo(-30, -96, -12, -104);
    ctx.quadraticCurveTo(0, -112, 12, -104);
    ctx.quadraticCurveTo(30, -96, 24, -52);
    ctx.quadraticCurveTo(0, -42, -24, -52);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function healthBar(ctx, x, y, w, fighter, alignRight) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, x, y, w, 26, 6);
  ctx.fill();
  const ratio = Math.max(0, fighter.hp / MAX_HP);
  const fillW = (w - 6) * ratio;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, fighter.def.light);
  grad.addColorStop(1, fighter.def.body);
  ctx.fillStyle = grad;
  if (alignRight) roundRect(ctx, x + 3 + (w - 6 - fillW), y + 3, fillW, 20, 4);
  else roundRect(ctx, x + 3, y + 3, fillW, 20, 4);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, 26, 6);
  ctx.stroke();
  // Low-health pulse.
  if (ratio <= 0.25 && Math.floor(performance.now() / 300) % 2 === 0) {
    ctx.strokeStyle = '#ff4040';
    ctx.lineWidth = 3;
    roundRect(ctx, x - 2, y - 2, w + 4, 30, 7);
    ctx.stroke();
  }
}

function drawHud(ctx, match) {
  const [f1, f2] = match.fighters;
  ctx.textAlign = 'left';
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PYRA', 26, 30);
  ctx.textAlign = 'right';
  ctx.fillText('ZEPH', 934, 30);
  ctx.textAlign = 'left';
  healthBar(ctx, 24, 38, 380, f1, false);
  healthBar(ctx, 556, 38, 380, f2, true);

  // Round pips under each bar.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < f1.wins ? f1.def.accent : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(40 + i * 26, 80, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < f2.wins ? f2.def.accent : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(920 - i * 26, 80, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Timer.
  ctx.fillStyle = '#1c1030';
  ctx.beginPath();
  ctx.arc(480, 52, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `26px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(match.timer)), 480, 61);

  // Meter bars, bottom corners.
  for (const [fighter, bx, alignRight] of [[f1, 24, false], [f2, 736, true]]) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    roundRect(ctx, bx, 512, 200, 14, 5);
    ctx.fill();
    const ratio = fighter.meter / MAX_METER;
    ctx.fillStyle = fighter.def.glow;
    if (alignRight) roundRect(ctx, bx + 3 + (194 - 194 * ratio), 515, 194 * ratio, 8, 3);
    else roundRect(ctx, bx + 3, 515, 194 * ratio, 8, 3);
    ctx.fill();
    if (fighter.meter >= SPECIAL_COST) {
      ctx.fillStyle = fighter.def.accent;
      ctx.font = `11px ${BODY_FONT}`;
      ctx.textAlign = alignRight ? 'right' : 'left';
      ctx.fillText('BURST READY', alignRight ? bx + 200 : bx, 508);
    }
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.font = `11px ${BODY_FONT}`;
  ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H burst   ·   P2: arrows · , punch · . kick · / burst   ·   P pause', 480, 533);
}

function banner(ctx, text, sub, colour, scale = 1) {
  ctx.save();
  ctx.translate(480, 240);
  ctx.scale(scale, scale);
  ctx.font = `72px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = colour;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = `22px ${BODY_FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.strokeText(sub, 0, 42);
    ctx.fillText(sub, 0, 42);
  }
  ctx.restore();
}

function drawTitle(ctx, match, time) {
  ctx.fillStyle = 'rgba(20, 8, 36, 0.72)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);

  ctx.textAlign = 'center';
  ctx.font = `84px ${FONT}`;
  const grad = ctx.createLinearGradient(0, 90, 0, 190);
  grad.addColorStop(0, '#ffd23e');
  grad.addColorStop(0.5, '#ff7a1a');
  grad.addColorStop(1, '#e8632c');
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.strokeText('EMBER DUEL', 480, 168);
  ctx.fillStyle = grad;
  ctx.fillText('EMBER DUEL', 480, 168);
  ctx.font = `20px ${BODY_FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Two spirits. One arena. First to two rounds takes it.', 480, 200);

  // The two fighters, facing each other.
  const [f1, f2] = match.fighters;
  const pose1 = { ...f1, x: 330, y: 385, facing: 1, state: 'idle', flash: 0 };
  const pose2 = { ...f2, x: 630, y: 385, facing: -1, state: 'idle', flash: 0 };
  drawFighter(ctx, pose1, time);
  drawFighter(ctx, pose2, time);
  ctx.font = `24px ${FONT}`;
  ctx.fillStyle = f1.def.light;
  ctx.fillText('PYRA', 330, 425);
  ctx.fillStyle = f2.def.light;
  ctx.fillText('ZEPH', 630, 425);
  ctx.font = `14px ${BODY_FONT}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.fillText('Ember Fox', 330, 447);
  ctx.fillText('Storm Heron', 630, 447);
  ctx.font = `30px ${FONT}`;
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('VS', 480, 405);

  // START button, pulsing gently.
  const pulse = 1 + Math.sin(time * 4) * 0.04;
  ctx.save();
  ctx.translate(480, 486);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ff7a1a';
  roundRect(ctx, -100, -26, 200, 52, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  roundRect(ctx, -100, -26, 200, 52, 10);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `24px ${FONT}`;
  ctx.fillText('START DUEL', 0, 8);
  ctx.restore();

  ctx.font = `13px ${BODY_FONT}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.fillText('P1 — A/D move · W jump · S block · F punch · G kick · H burst', 480, 522);
  ctx.fillText('P2 — Arrow keys move/jump/block · , punch · . kick · / burst', 480, 540 - 8);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function draw(match, screen, time) {
    ctx.clearRect(0, 0, STAGE.width, STAGE.height);
    ctx.save();
    if (match.shake > 0.2) {
      const dx = Math.sin(match.time * 61) * match.shake * 0.5;
      const dy = Math.cos(match.time * 53) * match.shake * 0.5;
      ctx.translate(dx, dy);
    }
    drawBackground(ctx, match, time);
    drawParticles(ctx, match);
    if (screen !== SCREEN_TITLE) {
      drawProjectiles(ctx, match, time);
      for (const f of match.fighters) drawFighter(ctx, f, time);
      drawHud(ctx, match);
    }
    ctx.restore();

    if (screen === SCREEN_TITLE) {
      drawTitle(ctx, match, time);
      return;
    }
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(10, 4, 24, 0.6)';
      ctx.fillRect(0, 0, STAGE.width, STAGE.height);
      banner(ctx, 'PAUSED', 'Press P or Escape to keep fighting', '#ffffff');
      return;
    }
    if (match.phase === 'intro') {
      if (match.phaseT < 0.95) banner(ctx, `ROUND ${match.round}`, '', '#ffd23e');
      else banner(ctx, 'FIGHT!', '', '#ff5a1f', 1 + (match.phaseT - 0.95) * 0.25);
    } else if (match.phase === 'roundEnd') {
      if (match.roundWinner === -1) banner(ctx, 'DRAW', 'No one takes the round', '#ffffff');
      else banner(ctx, 'K.O.!', `${match.fighters[match.roundWinner].def.name} takes round ${match.round}`, '#ff4040', 1.12);
    } else if (match.phase === 'matchEnd' && match.matchWinner !== null) {
      const winner = match.fighters[match.matchWinner];
      banner(ctx, `${winner.def.name} WINS!`, 'Press Enter or click to fight again', winner.def.accent, 1.05);
    }
  }

  return { draw };
}
