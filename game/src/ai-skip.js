// The AI skip: reads the house the way a real skip does and calls a draw, a
// guard, or a take-out depending on the score, the hammer, and how many
// stones are left. Returns a launch plan the physics module can execute.
import { SHEET, WEIGHT_ZONES } from './config.js';
import { distanceToButton, inHouse, inFreeGuardZone } from './physics.js';
import { countingStones } from './scoring.js';

// Small deterministic RNG so a seeded match always plays the same way.
export function seededRandom(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function weightSpeed(name) {
  return WEIGHT_ZONES.find((z) => z.name === name).speed;
}

// Angle from the hack to a target point, allowing for the curl the stone
// will pick up on the way (aim a little wide, let it bend back).
function aimAt(targetX, targetY, spin, speed) {
  const dx = targetX - SHEET.hackX;
  const dy = SHEET.hackY - targetY;
  const curlDrift = spin * (speed > 300 ? 8 : 23);
  return Math.atan2(dx - curlDrift, dy);
}

// planAiShot(state) -> { kind, angle, speed, spin, call }
// state: { stones, match, stonesLeft: {red, yellow}, thrownThisEnd, random }
export function planAiShot(state) {
  const { stones, match, random } = state;
  const mine = stones.filter((s) => s.inPlay && s.team === 'yellow');
  const theirs = stones.filter((s) => s.inPlay && s.team === 'red');
  const counting = countingStones(stones);
  const lastStone = state.stonesLeft.yellow === 1;
  const err = () => (random() - 0.5) * 2; // -1..1

  const bestRed = theirs.filter(inHouse)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b))[0];
  const guardRed = theirs.filter(inFreeGuardZone)
    .sort((a, b) => a.y - b.y)[0];
  const ahead = match.scores.yellow - match.scores.red;

  // Take-out: red is counting and the shot is on. Late in the end, or when
  // protecting a lead, the skip calls the hit instead of drawing around.
  if (bestRed && counting.team === 'red'
    && (lastStone || ahead >= 0 || counting.count >= 2 || random() < 0.55)) {
    const spin = bestRed.x >= SHEET.centerX ? 1 : -1;
    return {
      kind: 'takeout', call: 'Take it out!',
      angle: aimAt(bestRed.x + err() * 7, bestRed.y, spin, 330),
      speed: weightSpeed('HIT') + err() * 20, spin,
    };
  }

  // Guard: yellow already counts and red has stones left to come at it.
  if (counting.team === 'yellow' && counting.count >= 1
    && state.stonesLeft.red >= 2 && !lastStone && random() < 0.7) {
    const guardX = SHEET.centerX + (counting.stones[0].x - SHEET.centerX) * 0.7 + err() * 16;
    const spin = guardX >= SHEET.centerX ? -1 : 1;
    return {
      kind: 'guard', call: 'Guard the house',
      angle: aimAt(guardX, SHEET.hogLineY - 70, spin, 190),
      speed: weightSpeed('GUARD') + err() * 10, spin,
    };
  }

  // Peel a red guard when it is shielding a red counter and stones are short.
  if (guardRed && bestRed && state.stonesLeft.yellow <= 2 && random() < 0.6) {
    const spin = guardRed.x >= SHEET.centerX ? 1 : -1;
    return {
      kind: 'peel', call: 'Peel the guard',
      angle: aimAt(guardRed.x + err() * 6, guardRed.y, spin, 420),
      speed: weightSpeed('PEEL') + err() * 24, spin,
    };
  }

  // Default: draw to the button, tucked behind any guard that is sitting
  // there, or to the four-foot when the button is already yellow.
  const buttonTaken = mine.some((s) => distanceToButton(s) < 34);
  const targetX = SHEET.houseX + err() * (buttonTaken ? 44 : 15);
  const targetY = SHEET.houseY + (buttonTaken ? 26 : err() * 18);
  const spin = targetX >= SHEET.centerX ? -1 : 1;
  return {
    kind: 'draw', call: lastStone ? 'Draw for the point' : 'Draw to the button',
    angle: aimAt(targetX, targetY, spin, 234),
    speed: weightSpeed('TEE') + err() * 9, spin,
  };
}
