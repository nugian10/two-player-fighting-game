// Keyboard and mouse input for two players sharing one screen.
//
// Player 1: A/D move, W jump, S block, F punch, G kick, H special.
// Player 2: Arrow keys move/jump/block, comma punch, period kick, slash special.
// Mouse: clicking the arena throws a quick jab for the fighter on that half;
// clicks are also reported with canvas coordinates so menus can use them.
// Enter or Space confirms (starts the duel, fights again after a match).
//
// Movement keys are held; attack keys are edge-triggered: `read()` returns a
// fresh pressed flag each frame and then clears it, so holding F does not
// throw punch after punch.

const P1_KEYS = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['KeyW'],
  block: ['KeyS'],
  punch: ['KeyF'],
  kick: ['KeyG'],
  special: ['KeyH'],
};

const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  block: ['ArrowDown'],
  punch: ['Comma'],
  kick: ['Period'],
  special: ['Slash'],
};

const CONFIRM_KEYS = new Set(['Enter', 'Space']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);

function emptyFrame() {
  return {
    left: false, right: false, jump: false, block: false,
    punch: false, kick: false, special: false,
  };
}

function readHeld(held, mapping) {
  const frame = emptyFrame();
  for (const action of Object.keys(mapping)) {
    frame[action] = mapping[action].some((code) => held.has(code));
  }
  return frame;
}

export function createInput(canvas, onClick) {
  const held = new Set();
  const pressed = new Set();
  let confirmPressed = false;
  let pausePressed = false;

  function onKeyDown(event) {
    if (CONFIRM_KEYS.has(event.code) || PAUSE_KEYS.has(event.code) || event.code.startsWith('Arrow')) {
      event.preventDefault();
    }
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (CONFIRM_KEYS.has(event.code)) confirmPressed = true;
    if (PAUSE_KEYS.has(event.code)) pausePressed = true;
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onBlur() {
    held.clear();
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    if (typeof onClick === 'function') onClick(x, y);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** The two players' inputs for this frame; attack flags clear after reading. */
    read() {
      const p1 = readHeld(held, P1_KEYS);
      const p2 = readHeld(held, P2_KEYS);
      for (const action of ['punch', 'kick', 'special', 'jump']) {
        p1[action] = p1[action] && P1_KEYS[action].some((code) => pressed.has(code));
        p2[action] = p2[action] && P2_KEYS[action].some((code) => pressed.has(code));
      }
      // A mouse jab: the click handler queued it as a punch press for that side.
      if (pressed.has('MouseP1')) p1.punch = true;
      if (pressed.has('MouseP2')) p2.punch = true;
      pressed.clear();
      return { p1, p2 };
    },
    /** True once if Enter/Space was pressed since the last read. */
    takeConfirm() {
      const value = confirmPressed;
      confirmPressed = false;
      return value;
    },
    /** True once if P or Escape was pressed since the last read. */
    takePause() {
      const value = pausePressed;
      pausePressed = false;
      return value;
    },
    /** Queue a mouse jab for the fighter on the given side (1 or 2). */
    mousePunch(side) {
      pressed.add(side === 1 ? 'MouseP1' : 'MouseP2');
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointerdown', onPointerDown);
    },
  };
}
