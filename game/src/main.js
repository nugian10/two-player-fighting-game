// Boot and the one loop: input is read every frame, the fight advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between three screens:
// title, fight and paused. The match itself moves through its intro, the
// rounds, and the match end.
//
// ?seed=N fixes the fight's random stream. ?shot=title|fight|special|ko
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.

import { STEP, createMatch } from './fight.js';
import { createRandom } from './rng.js';
import { createInput } from './input.js';
import { playSound, unlockAudio } from './audio.js';
import { SCREEN_FIGHT, SCREEN_PAUSED, SCREEN_TITLE, TITLE_BUTTON, createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const match = createMatch(createRandom(seed));
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const screen = stageShot(name, match);
  let painted = 0;
  function paint() {
    renderer.draw(match, screen, match.time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let clock = 0;
  let last = performance.now();
  let lastPhase = match.phase;
  let lastRoundWinner = match.roundWinner;

  const input = createInput(canvas, (x, y) => {
    unlockAudio();
    if (screen === SCREEN_TITLE) {
      if (x >= TITLE_BUTTON.x && x <= TITLE_BUTTON.x + TITLE_BUTTON.w
        && y >= TITLE_BUTTON.y && y <= TITLE_BUTTON.y + TITLE_BUTTON.h) {
        startDuel();
      }
      return;
    }
    if (screen === SCREEN_FIGHT && match.phase === 'matchEnd') {
      startDuel();
      return;
    }
    if (screen === SCREEN_FIGHT && match.phase === 'fight') {
      input.mousePunch(x < 480 ? 1 : 2);
    }
  });

  function startDuel() {
    unlockAudio();
    playSound('click');
    match.restart();
    screen = SCREEN_FIGHT;
    lastPhase = match.phase;
    lastRoundWinner = match.roundWinner;
    announce('Round 1. Pyra versus Zeph. Fight!');
  }

  function handleActions() {
    if (input.takeConfirm()) {
      unlockAudio();
      if (screen === SCREEN_TITLE) startDuel();
      else if (screen === SCREEN_FIGHT && match.phase === 'matchEnd') startDuel();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_FIGHT;
    }
    if (input.takePause()) {
      if (screen === SCREEN_FIGHT) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_FIGHT;
        announce('Fighting.');
      }
    }
  }

  function describePhaseChange(events) {
    if (match.phase !== lastPhase) {
      if (match.phase === 'fight' && lastPhase === 'intro') announce(`Round ${match.round}. Fight!`);
      else if (match.phase === 'roundEnd' && match.roundWinner >= 0) {
        announce(`Knockout. ${match.fighters[match.roundWinner].def.name} takes round ${match.round}.`);
      } else if (match.phase === 'roundEnd') announce('Draw. The round is replayed.');
      else if (match.phase === 'matchEnd' && match.matchWinner !== null) {
        announce(`${match.fighters[match.matchWinner].def.name} wins the duel! Press Enter to fight again.`);
      }
      lastPhase = match.phase;
    }
    if (match.roundWinner !== lastRoundWinner) lastRoundWinner = match.roundWinner;
    for (const event of events) playSound(event);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    clock += dt;
    accumulator += dt;
    last = now;
    handleActions();
    if (screen === SCREEN_FIGHT && match.phase !== 'matchEnd') {
      while (accumulator >= STEP) {
        const { p1, p2 } = input.read();
        const events = match.step(p1, p2);
        describePhaseChange(events);
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_FIGHT) {
      // Match over: keep the arena alive behind the banner, but no fighting.
      while (accumulator >= STEP) {
        match.step({ left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false },
          { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false });
        accumulator -= STEP;
      }
      input.read();
    } else {
      accumulator = 0;
      input.read();
    }
    renderer.draw(match, screen, clock);
  }

  // Leaving the tab pauses a running duel rather than letting it play unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_FIGHT && match.phase === 'fight') {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ember Duel. Two players, one screen. Press Enter or click Start Duel.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
