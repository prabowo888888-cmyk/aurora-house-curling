// Stone physics for Aurora House: ice friction, rotational curl, sweeping,
// and elastic stone-on-stone collisions. Pure functions over plain stone
// objects so the same code can be stepped headlessly for verification.
import { SHEET, PHYSICS } from './config.js';

let nextStoneId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextStoneId++, team, x, y, vx: 0, vy: 0,
    spin: 0,          // -1 in-turn (curls left), +1 out-turn (curls right)
    angle: 0,         // handle rotation, for drawing
    moving: false, inPlay: true, thrown: false,
    trail: [],        // recent positions, drawn as the brush/ice trail
  };
}

export function launchStone(stone, angleRad, speed, spin) {
  stone.vx = Math.sin(angleRad) * speed;
  stone.vy = -Math.cos(angleRad) * speed;
  stone.spin = spin;
  stone.moving = true;
  stone.thrown = true;
  stone.trail = [{ x: stone.x, y: stone.y }];
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function anyMoving(stones) {
  return stones.some((s) => s.inPlay && s.moving);
}

// Advance every stone by dt seconds. `sweep` is 0..1: how hard the sweepers
// are working on the moving stone this instant. Returns collision events
// ({a, b, strength}) so the caller can play sounds and check the guard rule.
export function stepStones(stones, dt, sweep) {
  const events = [];
  const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / sub;
  for (let i = 0; i < sub; i++) {
    for (const s of stones) {
      if (!s.inPlay || !s.moving) continue;
      const speed = stoneSpeed(s);
      if (speed <= PHYSICS.stopSpeed) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
      const friction = PHYSICS.friction + (PHYSICS.sweptFriction - PHYSICS.friction) * sweep;
      const curlAccel = (PHYSICS.curl + (PHYSICS.sweptCurl - PHYSICS.curl) * sweep)
        * s.spin * Math.min(1, speed / 160);
      // Curl bends the stone sideways, perpendicular to travel, harder as it slows.
      const px = -s.vy / speed, py = s.vx / speed;
      s.vx += px * curlAccel * h;
      s.vy += py * curlAccel * h;
      const slowed = Math.max(0, speed - friction * h);
      s.vx *= slowed / speed;
      s.vy *= slowed / speed;
      s.x += s.vx * h;
      s.y += s.vy * h;
      s.angle += s.spin * h * 1.6;
      if (s.trail.length === 0
        || Math.hypot(s.x - s.trail[s.trail.length - 1].x, s.y - s.trail[s.trail.length - 1].y) > 7) {
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 90) s.trail.shift();
      }
    }
    // Collisions: equal masses, exchange the velocity component along the
    // line of centres, scaled by restitution. Tangential spin transfers a
    // little sideways kick, which is what makes raises and rolls possible.
    for (let a = 0; a < stones.length; a++) {
      for (let b = a + 1; b < stones.length; b++) {
        const A = stones[a], B = stones[b];
        if (!A.inPlay || !B.inPlay) continue;
        const dx = B.x - A.x, dy = B.y - A.y;
        const dist = Math.hypot(dx, dy);
        const minDist = SHEET.stoneRadius * 2;
        if (dist === 0 || dist >= minDist) continue;
        const nx = dx / dist, ny = dy / dist;
        const overlap = (minDist - dist) / 2;
        A.x -= nx * overlap; A.y -= ny * overlap;
        B.x += nx * overlap; B.y += ny * overlap;
        const rel = (A.vx - B.vx) * nx + (A.vy - B.vy) * ny;
        if (rel <= 0) continue;
        const impulse = rel * (1 + PHYSICS.restitution) / 2;
        A.vx -= impulse * nx; A.vy -= impulse * ny;
        B.vx += impulse * nx; B.vy += impulse * ny;
        const roll = (A.spin - B.spin) * rel * 0.03;
        B.vx += -ny * roll; B.vy += nx * roll;
        if (stoneSpeed(A) > PHYSICS.stopSpeed) A.moving = true;
        if (stoneSpeed(B) > PHYSICS.stopSpeed) B.moving = true;
        events.push({ a: A, b: B, strength: rel });
      }
    }
  }
  return events;
}

// After everything stops: apply the out-of-play rules to stones that were
// touched or thrown this shot. Returns the stones removed, with reasons.
export function settleStones(stones, thrownStone) {
  const removed = [];
  for (const s of stones) {
    if (!s.inPlay) continue;
    const r = SHEET.stoneRadius;
    let reason = null;
    if (s.x - r < SHEET.left || s.x + r > SHEET.right) reason = 'side line';
    else if (s.y + r < SHEET.backLineY) reason = 'through the house';
    else if (s.y - r > SHEET.bottom) reason = 'back boards';
    else if (s === thrownStone && s.y - r > SHEET.hogLineY
      && !stones.some((o) => o !== s && o.inPlay && Math.hypot(o.x - s.x, o.y - s.y) < r * 2 + 1)) {
      reason = 'hog line'; // never crossed, and touched nothing
    }
    if (reason) { s.inPlay = false; s.moving = false; removed.push({ stone: s, reason }); }
  }
  return removed;
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.houseX, stone.y - SHEET.houseY);
}

export function inHouse(stone) {
  return distanceToButton(stone) <= SHEET.houseRings[0] + SHEET.stoneRadius;
}

// The free guard zone: between hog line and tee line, outside the house.
export function inFreeGuardZone(stone) {
  return stone.y > SHEET.teeLineY && stone.y < SHEET.hogLineY && !inHouse(stone);
}
