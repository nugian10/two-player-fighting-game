// Ember Duel: the fight itself. Two fighters on one arena, fixed 1/60 s
// steps, no rendering here — the renderer paints whatever this state holds.
//
// A match is best of three rounds: first to two round wins takes it. Each
// round lasts 60 seconds; a fighter at 0 health loses the round, and on a
// timeout the fighter with more health wins it (an exact tie replays the
// round with no win either way).
//
// Moves: punch is fast and short, kick is slower and longer, and the special
// ("Ember Burst") spends 25 meter to throw a fireball across the arena.
// Holding block while standing guards: a guarded hit deals 1 chip damage and
// no knockback instead of full damage. Meter builds when you land a hit,
// take a hit, or guard one.

import { range } from './rng.js';

export const STEP = 1 / 60;
export const STAGE = { width: 960, height: 540, ground: 470, left: 48, right: 912 };
export const ROUND_TIME = 60;
export const MAX_HP = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 25;
export const WALK_SPEED = 230;
export const JUMP_SPEED = 640;
export const GRAVITY = 1900;
export const FIGHTER_WIDTH = 56;
export const FIGHTER_HEIGHT = 118;

const MOVES = {
  punch: { startup: 0.08, active: 0.08, recover: 0.14, range: 82, damage: 6, knock: 150, hitstun: 0.26, meter: 6 },
  kick: { startup: 0.14, active: 0.1, recover: 0.22, range: 104, damage: 10, knock: 280, hitstun: 0.38, meter: 8 },
};

const INTRO_SECONDS = 1.7;
const ROUND_END_SECONDS = 2.4;

export const FIGHTERS = [
  {
    name: 'PYRA', title: 'Ember Fox',
    body: '#e8632c', dark: '#a83c14', light: '#ffb347', glow: '#ff7a1a',
    accent: '#ffd23e', hair: '#ff5a1f',
  },
  {
    name: 'ZEPH', title: 'Storm Heron',
    body: '#1f9e8e', dark: '#0f5f56', light: '#7fe7d2', glow: '#2ee6c8',
    accent: '#b8fff1', hair: '#35c4b5',
  },
];

function makeFighter(def, x, facing) {
  return {
    def, x, y: STAGE.ground, vx: 0, vy: 0, facing,
    hp: MAX_HP, meter: 0, wins: 0,
    state: 'idle', t: 0, attack: null, onGround: true,
    flash: 0, walkPhase: 0,
  };
}

function startAttack(fighter, kind) {
  const move = MOVES[kind];
  fighter.state = kind;
  fighter.t = 0;
  fighter.attack = { kind, move, hitDone: false };
  fighter.vx = 0;
}

function startHit(fighter, move, attacker) {
  fighter.state = 'hit';
  fighter.t = 0;
  fighter.stun = move.hitstun;
  fighter.attack = null;
  fighter.hp = Math.max(0, fighter.hp - move.damage);
  fighter.vx = attacker.facing * move.knock;
  fighter.vy = 0;
  fighter.flash = 0.14;
  fighter.meter = Math.min(MAX_METER, fighter.meter + 4);
}

function startBlockstun(fighter) {
  fighter.state = 'blockstun';
  fighter.t = 0;
  fighter.attack = null;
  fighter.hp = Math.max(0, fighter.hp - 1);
  fighter.meter = Math.min(MAX_METER, fighter.meter + 2);
  fighter.vx = 0;
}

function burst(match, x, y, colour, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = range(match.random, -Math.PI, 0);
    match.particles.push({
      kind: 'spark', x, y,
      vx: Math.cos(angle) * range(match.random, speed * 0.3, speed) * (match.random() < 0.5 ? -1 : 1),
      vy: Math.sin(angle) * range(match.random, speed * 0.3, speed),
      life: range(match.random, 0.15, 0.4), maxLife: 0.4, size: range(match.random, 2, 5),
      colour,
    });
  }
}

function spawnProjectile(match, owner) {
  match.projectiles.push({
    x: owner.x + owner.facing * 44,
    y: owner.y - 72,
    vx: owner.facing * 430,
    owner,
    damage: 12,
    life: 2.2,
    radius: 13,
  });
}

export function createMatch(random) {
  const match = {
    random,
    fighters: [makeFighter(FIGHTERS[0], 300, 1), makeFighter(FIGHTERS[1], 660, -1)],
    projectiles: [],
    particles: [],
    round: 1,
    phase: 'intro',
    phaseT: 0,
    timer: ROUND_TIME,
    roundWinner: null,
    matchWinner: null,
    shake: 0,
    time: 0,
  };

  function resetRound() {
    match.fighters[0] = makeFighter(FIGHTERS[0], 300, 1);
    match.fighters[1] = makeFighter(FIGHTERS[1], 660, -1);
    match.fighters[0].wins = match.wins0;
    match.fighters[1].wins = match.wins1;
    match.projectiles.length = 0;
    match.timer = ROUND_TIME;
    match.phase = 'intro';
    match.phaseT = 0;
    match.roundWinner = null;
  }

  match.wins0 = 0;
  match.wins1 = 0;

  function endRound(winner, events) {
    const loser = match.fighters[1 - winner];
    const champ = match.fighters[winner];
    match.roundWinner = winner;
    match.phase = 'roundEnd';
    match.phaseT = 0;
    match.projectiles.length = 0;
    loser.state = 'ko';
    loser.t = 0;
    loser.vx = 0;
    champ.state = 'win';
    champ.t = 0;
    champ.vx = 0;
    if (winner === 0) match.wins0 += 1;
    else match.wins1 += 1;
    champ.wins = winner === 0 ? match.wins0 : match.wins1;
    match.shake = 14;
    events.push('ko');
  }

  function applyHit(attacker, defender, move, events) {
    const facingAttacker = defender.facing === -attacker.facing || defender.x === attacker.x;
    const guarding = defender.state === 'block' && defender.onGround && facingAttacker;
    const hitX = defender.x - attacker.facing * 20;
    const hitY = defender.y - 70;
    if (guarding) {
      startBlockstun(defender);
      burst(match, hitX, hitY, '#9fd8ff', 8, 260);
      events.push('block');
      return;
    }
    startHit(defender, move, attacker);
    attacker.meter = Math.min(MAX_METER, attacker.meter + move.meter);
    burst(match, hitX, hitY, attacker.def.glow, 14, 420);
    match.shake = Math.max(match.shake, move.damage >= 10 ? 7 : 4);
    events.push(move.damage >= 10 ? 'kick' : 'hit');
    if (defender.hp <= 0) endRound(attacker === match.fighters[0] ? 0 : 1, events);
  }

  function checkAttackHit(attacker, defender, events) {
    const atk = attacker.attack;
    if (!atk || atk.hitDone || (atk.kind !== 'punch' && atk.kind !== 'kick')) return;
    const move = atk.move;
    const activeStart = move.startup;
    const activeEnd = move.startup + move.active;
    if (attacker.t < activeStart || attacker.t > activeEnd) return;
    const reach = attacker.facing * move.range;
    const front = attacker.x + reach;
    const near = defender.x - FIGHTER_WIDTH / 2;
    const far = defender.x + FIGHTER_WIDTH / 2;
    const inReach = attacker.facing === 1
      ? front >= near && attacker.x < far
      : front <= far && attacker.x > near;
    if (!inReach) return;
    if (Math.abs(defender.y - attacker.y) > 90) return;
    atk.hitDone = true;
    applyHit(attacker, defender, move, events);
  }

  function stepFighter(fighter, foe, input, events) {
    fighter.t += STEP;
    if (fighter.flash > 0) fighter.flash -= STEP;

    if (fighter.state === 'ko' || fighter.state === 'win' || fighter.state === 'intro') {
      fighter.vx = 0;
      return;
    }

    if (fighter.state === 'hit' || fighter.state === 'blockstun') {
      const stun = fighter.state === 'hit' ? (fighter.stun || 0.26) : 0.18;
      if (fighter.t >= stun) {
        fighter.state = 'idle';
        fighter.t = 0;
        fighter.vx = 0;
      }
    } else if (fighter.state === 'punch' || fighter.state === 'kick') {
      const move = fighter.attack.move;
      const total = move.startup + move.active + move.recover;
      if (fighter.t >= total) {
        fighter.state = 'idle';
        fighter.t = 0;
        fighter.attack = null;
      }
    } else if (fighter.state === 'special') {
      if (fighter.t >= 0.18 && !fighter.attack.fired) {
        fighter.attack.fired = true;
        spawnProjectile(match, fighter);
        events.push('special');
      }
      if (fighter.t >= 0.5) {
        fighter.state = 'idle';
        fighter.t = 0;
        fighter.attack = null;
      }
    }

    const busy = fighter.state === 'punch' || fighter.state === 'kick' || fighter.state === 'special'
      || fighter.state === 'hit' || fighter.state === 'blockstun';
    if (busy) {
      // Attacks and stuns freeze the fighter's feet; knockback still slides them.
      if (fighter.state === 'hit') fighter.x += fighter.vx * STEP;
    } else {
      // Face the foe whenever free.
      fighter.facing = foe.x >= fighter.x ? 1 : -1;
      if (input.block && fighter.onGround) {
        fighter.state = 'block';
        fighter.vx = 0;
      } else if (input.punch && fighter.onGround) {
        startAttack(fighter, 'punch');
        events.push('punch');
      } else if (input.kick && fighter.onGround) {
        startAttack(fighter, 'kick');
        events.push('kick');
      } else if (input.special && fighter.onGround && fighter.meter >= SPECIAL_COST) {
        fighter.meter -= SPECIAL_COST;
        fighter.state = 'special';
        fighter.t = 0;
        fighter.attack = { kind: 'special', fired: false };
        fighter.vx = 0;
      } else if (input.jump && fighter.onGround) {
        fighter.vy = -JUMP_SPEED;
        fighter.onGround = false;
        fighter.state = 'jump';
        events.push('jump');
      } else if ((input.left || input.right) && fighter.onGround) {
        const dir = input.left ? -1 : 1;
        fighter.vx = dir * WALK_SPEED;
        fighter.state = 'walk';
        fighter.walkPhase += STEP * 11;
      } else {
        fighter.state = fighter.onGround ? 'idle' : 'jump';
        fighter.vx = 0;
      }
      fighter.x += fighter.vx * STEP;
    }

    // Gravity and the floor.
    if (!fighter.onGround) {
      fighter.vy += GRAVITY * STEP;
      fighter.y += fighter.vy * STEP;
      if (fighter.y >= STAGE.ground) {
        fighter.y = STAGE.ground;
        fighter.vy = 0;
        fighter.onGround = true;
        fighter.state = 'idle';
        fighter.t = 0;
        for (let i = 0; i < 5; i += 1) {
          match.particles.push({
            kind: 'dust', x: fighter.x + range(random, -24, 24), y: STAGE.ground,
            vx: range(random, -40, 40), vy: range(random, -50, -10),
            life: 0.4, maxLife: 0.4, size: range(random, 2, 4), colour: '#8a7a66',
          });
        }
      }
    }

    fighter.x = Math.max(STAGE.left, Math.min(STAGE.right, fighter.x));
  }

  function separate(f1, f2) {
    const overlap = FIGHTER_WIDTH - Math.abs(f1.x - f2.x);
    if (overlap <= 0 || Math.abs(f1.y - f2.y) > 80) return;
    const push = overlap / 2;
    if (f1.x < f2.x) {
      f1.x = Math.max(STAGE.left, f1.x - push);
      f2.x = Math.min(STAGE.right, f2.x + push);
    } else {
      f1.x = Math.min(STAGE.right, f1.x + push);
      f2.x = Math.max(STAGE.left, f2.x - push);
    }
  }

  function stepProjectiles(events) {
    for (let i = match.projectiles.length - 1; i >= 0; i -= 1) {
      const p = match.projectiles[i];
      p.x += p.vx * STEP;
      p.life -= STEP;
      match.particles.push({
        kind: 'ember', x: p.x - p.vx * 0.02, y: p.y + range(random, -8, 8),
        vx: -p.vx * 0.08, vy: range(random, -20, 20),
        life: 0.3, maxLife: 0.3, size: range(random, 2, 4), colour: p.owner.def.glow,
      });
      const foe = p.owner === match.fighters[0] ? match.fighters[1] : match.fighters[0];
      const hit = Math.abs(p.x - foe.x) < FIGHTER_WIDTH / 2 + p.radius
        && p.y > foe.y - FIGHTER_HEIGHT && p.y < foe.y + 10
        && foe.state !== 'ko';
      if (hit) {
        applyHit(p.owner, foe, { damage: p.damage, knock: 320, hitstun: 0.4, meter: 4 }, events);
        match.projectiles.splice(i, 1);
        continue;
      }
      if (p.life <= 0 || p.x < STAGE.left - 40 || p.x > STAGE.right + 40) {
        match.projectiles.splice(i, 1);
      }
    }
  }

  function stepParticles() {
    for (let i = match.particles.length - 1; i >= 0; i -= 1) {
      const p = match.particles[i];
      p.life -= STEP;
      p.x += p.vx * STEP;
      p.y += p.vy * STEP;
      if (p.kind === 'spark') p.vy += 500 * STEP;
      if (p.life <= 0) match.particles.splice(i, 1);
    }
    // Ambient embers drifting up through the arena.
    if (match.particles.length < 90 && random() < 0.25) {
      match.particles.push({
        kind: 'ember', x: range(random, 0, STAGE.width), y: STAGE.ground + 4,
        vx: range(random, -8, 8), vy: range(random, -46, -18),
        life: range(random, 1.5, 3), maxLife: 3, size: range(random, 1.5, 3),
        colour: random() < 0.5 ? '#ff9a3c' : '#ffd23e',
      });
    }
  }

  /** Advance the match one fixed step. Returns sound/event names for this step. */
  match.step = function step(input1, input2) {
    const events = [];
    match.time += STEP;
    match.phaseT += STEP;
    if (match.shake > 0) match.shake = Math.max(0, match.shake - STEP * 30);

    if (match.phase === 'intro') {
      if (match.phaseT >= INTRO_SECONDS) {
        match.phase = 'fight';
        match.phaseT = 0;
        events.push('bell');
      }
      stepParticles();
      return events;
    }

    if (match.phase === 'roundEnd') {
      if (match.phaseT >= ROUND_END_SECONDS) {
        if (match.wins0 >= 2 || match.wins1 >= 2) {
          match.phase = 'matchEnd';
          match.matchWinner = match.wins0 >= 2 ? 0 : 1;
          match.phaseT = 0;
          events.push('round');
        } else {
          match.round += 1;
          resetRound();
          events.push('round');
        }
      }
      stepParticles();
      return events;
    }

    if (match.phase === 'matchEnd') {
      stepParticles();
      return events;
    }

    // phase === 'fight'
    match.timer -= STEP;
    const [f1, f2] = match.fighters;
    stepFighter(f1, f2, input1, events);
    stepFighter(f2, f1, input2, events);
    separate(f1, f2);
    checkAttackHit(f1, f2, events);
    checkAttackHit(f2, f1, events);
    stepProjectiles(events);
    stepParticles();

    if (match.phase === 'fight' && match.timer <= 0) {
      match.timer = 0;
      if (f1.hp === f2.hp) {
        // A dead-even timeout: replay the round, no win either way.
        match.phase = 'roundEnd';
        match.phaseT = 0;
        match.roundWinner = -1;
        f1.state = 'idle';
        f2.state = 'idle';
        events.push('bell');
      } else {
        endRound(f1.hp > f2.hp ? 0 : 1, events);
      }
    }
    return events;
  };

  /** Start a whole new match (both fighters, round 1, no wins). */
  match.restart = function restart() {
    match.wins0 = 0;
    match.wins1 = 0;
    match.round = 1;
    match.matchWinner = null;
    match.fighters[0] = makeFighter(FIGHTERS[0], 300, 1);
    match.fighters[1] = makeFighter(FIGHTERS[1], 660, -1);
    match.projectiles.length = 0;
    match.particles.length = 0;
    match.timer = ROUND_TIME;
    match.phase = 'intro';
    match.phaseT = 0;
    match.roundWinner = null;
    match.shake = 0;
  };

  return match;
}
