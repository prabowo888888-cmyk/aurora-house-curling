// Aurora House — a complete curling match in the browser: 8 ends, 16 stones
// an end, hammer and last-stone advantage, the free guard zone, sweeping
// that bends the line, and an AI skip who calls draws, guards and take-outs.
import { SHEET, MATCH, TEAMS } from './config.js';
import {
  makeStone, launchStone, stepStones, settleStones, anyMoving,
  stoneSpeed, inFreeGuardZone,
} from './physics.js';
import { newMatch, applyEndResult, scoreEnd, countingStones, throwingOrder } from './scoring.js';
import { planAiShot, seededRandom } from './ai-skip.js';
import { Sweeper } from './sweep.js';
import { AimInput } from './input-aim.js';
import { RinkAudio } from './audio.js';
import { drawSheet } from './render-sheet.js';
import { drawHud } from './render-hud.js';

const canvas = document.getElementById('sheet');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const seed = Number(params.get('seed') || 20261230);

const audio = new RinkAudio();
const sweeper = new Sweeper();

const state = {
  match: newMatch(),
  stones: [],
  order: [],
  turnIndex: 0,
  stonesLeft: { red: MATCH.stonesPerTeam, yellow: MATCH.stonesPerTeam },
  phase: 'aim', // aim | sliding | endBreak | matchEnd
  aim: null,
  spin: -1,
  sweepPower: 0,
  movingStone: null,
  message: 'Your stone. Drag from the hack to aim.',
  subMessage: 'Longer drag = heavier weight. Q/E chooses the turn.',
  counting: { team: null, count: 0, stones: [] },
  random: seededRandom(seed),
  guardSnapshot: null,
  aiTimer: 0,
};

function currentTeam() {
  return state.order[state.turnIndex];
}

function resetEnd() {
  state.stones = [];
  state.order = throwingOrder(state.match);
  state.turnIndex = 0;
  state.stonesLeft = { red: MATCH.stonesPerTeam, yellow: MATCH.stonesPerTeam };
  state.phase = 'aim';
  state.counting = { team: null, count: 0, stones: [] };
  announceTurn();
}

function announceTurn() {
  const team = currentTeam();
  const last = state.turnIndex === state.order.length - 1;
  if (team === 'red') {
    state.message = last ? 'Last stone — the hammer is yours. Make it count!'
      : 'Your stone. Drag from the hack to aim.';
    state.subMessage = 'Guard, draw, tee or take-out: the weight meter names them.';
  } else {
    state.message = last ? 'AI skip with the hammer…' : 'AI skip is reading the house…';
    state.subMessage = 'Watch the call: draw, guard, peel or take-out.';
    state.aiTimer = shotMode ? 0 : 0.9;
  }
}

function throwStone(team, angle, speed, spin, call) {
  const stone = makeStone(team, SHEET.hackX, SHEET.hackY);
  state.stones.push(stone);
  state.stonesLeft[team] -= 1;
  // Free guard zone: remember opponent guards before the shot; removing one
  // with the first four stones of the end is not allowed.
  state.guardSnapshot = state.turnIndex < MATCH.freeGuardStones
    ? state.stones.filter((s) => s.inPlay && s.team !== team && inFreeGuardZone(s))
      .map((s) => ({ stone: s, x: s.x, y: s.y }))
    : null;
  launchStone(stone, angle, speed, spin);
  state.movingStone = stone;
  state.phase = 'sliding';
  sweeper.reset();
  state.message = team === 'red' ? 'Away it goes — sweep to bend the line!'
    : `AI calls: “${call}”`;
  state.subMessage = team === 'red' ? 'Sweeping: less friction, straighter line.' : '';
  audio.ensure();
}

function finishShot() {
  const thrown = state.movingStone;
  const removed = settleStones(state.stones, thrown);
  // Enforce the free guard zone: restore a removed opponent guard and take
  // the thrown stone out of play instead.
  if (state.guardSnapshot) {
    for (const guard of state.guardSnapshot) {
      if (!guard.stone.inPlay || Math.hypot(guard.stone.x - guard.x, guard.stone.y - guard.y) > 2) {
        guard.stone.x = guard.x; guard.stone.y = guard.y;
        guard.stone.vx = 0; guard.stone.vy = 0; guard.stone.inPlay = true;
        thrown.inPlay = false;
        state.message = 'Free guard zone! The guard is restored, your stone is removed.';
      }
    }
    state.guardSnapshot = null;
  }
  for (const { stone, reason } of removed) {
    if (stone === thrown) state.subMessage = `Stone removed: ${reason}.`;
  }
  state.movingStone = null;
  state.sweepPower = 0;
  audio.setRumble(0, 0);
  state.counting = countingStones(state.stones);
  state.turnIndex += 1;
  if (state.turnIndex >= state.order.length) {
    finishEnd();
  } else {
    state.phase = 'aim';
    announceTurn();
    if (state.counting.team) {
      state.subMessage = `${TEAMS[state.counting.team].name} counting ${state.counting.count}. ${state.subMessage}`;
    }
  }
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  const endNumber = state.match.end;
  applyEndResult(state.match, result);
  if (state.match.finished) {
    state.phase = 'matchEnd';
    state.message = state.match.winner === 'red' ? 'You win the match!' : 'The Fjord takes the match.';
    audio.chime(state.match.winner === 'red');
    return;
  }
  state.phase = 'endBreak';
  state.message = result.team
    ? `End ${endNumber}: ${TEAMS[result.team].name} score ${result.points}.`
    : `End ${endNumber} blanked — hammer stays.`;
  state.subMessage = `Score ${state.match.scores.red}–${state.match.scores.yellow}. Next end coming up…`;
  audio.chime(result.team === 'red');
  setTimeout(() => { if (state.phase === 'endBreak') resetEnd(); }, shotMode ? 0 : 2600);
}

function aiThrow() {
  const plan = planAiShot({
    stones: state.stones,
    match: state.match,
    stonesLeft: state.stonesLeft,
    thrownThisEnd: state.turnIndex,
    random: state.random,
  });
  throwStone('yellow', plan.angle, plan.speed, plan.spin, plan.call);
}

const input = new AimInput(canvas, {
  canAim: () => state.phase === 'aim' && currentTeam() === 'red' && !shotMode,
  onAim: (aim) => {
    state.aim = aim ? { ...aim, stone: { x: SHEET.hackX, y: SHEET.hackY } } : null;
    if (aim) state.spin = aim.spin;
  },
  onThrow: (aim) => throwStone('red', aim.angle, aim.speed, aim.spin),
  onSweepMove: (x) => { if (state.phase === 'sliding') sweeper.pointerMoved(x); },
  onSpin: (spin) => {
    state.spin = spin;
    document.getElementById('curl-left').classList.toggle('active', spin < 0);
    document.getElementById('curl-right').classList.toggle('active', spin > 0);
  },
});
input.setSpin(-1);

document.getElementById('curl-left').addEventListener('click', () => input.setSpin(-1));
document.getElementById('curl-right').addEventListener('click', () => input.setSpin(1));
const sweepBtn = document.getElementById('sweep-btn');
sweepBtn.addEventListener('pointerdown', () => sweeper.setHeld(true));
sweepBtn.addEventListener('pointerup', () => sweeper.setHeld(false));
window.addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); sweeper.setHeld(true); } });
window.addEventListener('keyup', (e) => { if (e.code === 'Space') sweeper.setHeld(false); });
document.getElementById('restart-btn').addEventListener('click', () => {
  state.match = newMatch();
  state.random = seededRandom(seed + Math.floor(Math.random() * 100000));
  resetEnd();
});

// ---- Deterministic screenshot scenes (?shot=cover|aim|sweep|score) ----
// Each scene is a real game state rendered by the same code a player sees.
function placeStone(team, x, y, angle = 0.6) {
  const s = makeStone(team, x, y);
  s.thrown = true;
  s.angle = angle;
  state.stones.push(s);
  return s;
}

function setupShotScene(name) {
  state.match = newMatch();
  state.match.end = 6;
  state.match.hammer = 'red';
  state.match.scores = { red: 4, yellow: 3 };
  state.match.endScores = [
    { red: 2, yellow: 0 }, { red: 0, yellow: 1 }, { red: 1, yellow: 0 },
    { red: 0, yellow: 2 }, { red: 1, yellow: 0 },
  ];
  state.order = throwingOrder(state.match);
  state.stones = [];
  if (name === 'cover' || name === 'score') {
    placeStone('yellow', 486, 182, 0.4);           // shot stone, near the button
    placeStone('red', 522, 214, 2.1);
    placeStone('red', 462, 228, 1.2);
    placeStone('yellow', 548, 168, 2.8);
    placeStone('red', 500, 300, 0.9);             // guard in front of the house
    placeStone('yellow', 470, 338, 1.7);
    placeStone('red', 438, 150, 2.4);
    placeStone('yellow', 566, 236, 0.2);
    const swept = placeStone('red', 494, 392, 1.1);
    swept.trail = Array.from({ length: 16 }, (_, i) => ({
      x: 500 - i * 0.5 + Math.sin(i / 2.4) * 4, y: 636 - i * 16.5,
    })).reverse();
    state.stonesLeft = { red: 3, yellow: 4 };
    state.turnIndex = 9;
    state.counting = countingStones(state.stones);
    state.phase = name === 'score' ? 'endBreak' : 'aim';
    state.message = name === 'score'
      ? 'End 6: You score 2 — hammer changes hands.'
      : 'End 6, hammer yours. Yellow is shot — take it out or draw around?';
    state.subMessage = 'Score 4–3 · 🔨 hammer: You · free guard zone in force';
    if (name === 'score') {
      state.match.endScores.push({ red: 2, yellow: 0 });
      state.match.scores = { red: 6, yellow: 3 };
    }
  } else if (name === 'aim') {
    placeStone('yellow', 492, 188, 0.5);
    placeStone('red', 530, 222, 2.0);
    placeStone('yellow', 500, 312, 1.4);
    state.stonesLeft = { red: 6, yellow: 6 };
    state.turnIndex = 4;
    state.counting = countingStones(state.stones);
    state.phase = 'aim';
    state.spin = -1;
    state.aim = { angle: 0.045, speed: 234, spin: -1, stone: { x: SHEET.hackX, y: SHEET.hackY } };
    placeStone('red', SHEET.hackX, SHEET.hackY, 0);
    state.message = 'Your stone: draw weight, in-turn, around the guard.';
    state.subMessage = 'Drag sets line and weight together — release to throw.';
  } else if (name === 'sweep') {
    placeStone('yellow', 488, 184, 0.4);
    placeStone('red', 524, 216, 2.2);
    placeStone('yellow', 462, 330, 1.6);
    const moving = placeStone('red', 492, 330, 1.9);
    moving.moving = true;
    moving.trail = Array.from({ length: 20 }, (_, i) => ({
      x: 500 - i * 0.45 + Math.sin(i / 2.2) * 5, y: 636 - i * 16,
    })).reverse();
    state.movingStone = moving;
    state.sweepPower = 0.85;
    state.stonesLeft = { red: 4, yellow: 5 };
    state.turnIndex = 7;
    state.counting = countingStones(state.stones);
    state.phase = 'sliding';
    state.message = 'Sweep! Hard sweeping bends the line straight.';
    state.subMessage = 'Less friction, less curl — carry it to the tee.';
  }
}

if (shotMode) {
  setupShotScene(shotMode);
} else {
  resetEnd();
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!shotMode) {
    if (state.phase === 'sliding') {
      state.sweepPower = state.movingStone?.team === 'red' ? sweeper.update(dt) : 0.45;
      const events = stepStones(state.stones, dt, state.sweepPower);
      for (const e of events) if (e.strength > 25) audio.clack(e.strength);
      audio.setRumble(state.movingStone ? stoneSpeed(state.movingStone) : 0, state.sweepPower);
      if (!anyMoving(state.stones)) finishShot();
    } else if (state.phase === 'aim' && currentTeam() === 'yellow') {
      state.aiTimer -= dt;
      if (state.aiTimer <= 0) aiThrow();
    }
  }
  drawSheet(ctx, state);
  drawHud(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
