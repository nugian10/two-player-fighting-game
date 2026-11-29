// Screenshot scenes behind ?shot=title|fight|special|ko. Each one plays the
// real fight forward from a fresh match for a fixed number of steps, steered
// by a simple autopilot (walk toward the foe, strike when in range, guard
// sometimes, spend meter on a burst when it is full), so the frame is what a
// real game looks like and the same seed always gives the same frame.

import { SPECIAL_COST, STEP } from './fight.js';
import { SCREEN_FIGHT, SCREEN_TITLE } from './render.js';

const FIGHT_SECONDS = 7;
const SPECIAL_LIMIT_SECONDS = 20;
const KO_LIMIT_SECONDS = 180;

/** One autopilot decision for `fighter` against `foe`, using the seeded random. */
function autopilot(fighter, foe, random) {
  const input = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
  if (fighter.state !== 'idle' && fighter.state !== 'walk' && fighter.state !== 'jump') return input;
  const distance = Math.abs(foe.x - fighter.x);
  const toward = foe.x > fighter.x ? 'right' : 'left';
  // Guard for a beat when the foe is winding up an attack.
  if ((foe.state === 'punch' || foe.state === 'kick') && distance < 130 && random() < 0.35) {
    input.block = true;
    return input;
  }
  if (distance > 95) {
    input[toward] = true;
    if (random() < 0.02) input.jump = true;
    if (fighter.meter >= SPECIAL_COST && random() < 0.06) input.special = true;
    return input;
  }
  const roll = random();
  if (fighter.meter >= SPECIAL_COST && roll < 0.22) input.special = true;
  else if (roll < 0.55) input.punch = true;
  else if (roll < 0.8) input.kick = true;
  else if (roll < 0.9) input.block = true;
  else input[toward === 'left' ? 'right' : 'left'] = true;
  return input;
}

function runSteps(match, seconds, until) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const [f1, f2] = match.fighters;
    match.step(autopilot(f1, f2, match.random), autopilot(f2, f1, match.random));
    if (until && until(match)) return true;
  }
  return false;
}

/**
 * Stage `match` for the named scene and return the screen to draw over it:
 * title shows the title screen, the others show the fight at a chosen moment.
 */
export function stageShot(name, match) {
  match.restart();
  if (name === 'fight') {
    runSteps(match, FIGHT_SECONDS);
    return SCREEN_FIGHT;
  }
  if (name === 'special') {
    runSteps(match, SPECIAL_LIMIT_SECONDS, (m) => m.projectiles.length > 0);
    runSteps(match, 0.25);
    return SCREEN_FIGHT;
  }
  if (name === 'ko') {
    runSteps(match, KO_LIMIT_SECONDS, (m) => m.phase === 'roundEnd' || m.phase === 'matchEnd');
    return SCREEN_FIGHT;
  }
  return SCREEN_TITLE;
}
