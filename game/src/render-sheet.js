// Drawing the sheet from above: pebbled ice, the house rings, lines, stones
// with granite shading and handles, brush trails, and the aim guide.
import { SHEET, TEAMS } from './config.js';

function iceTexture(ctx) {
  const grad = ctx.createLinearGradient(0, SHEET.top, 0, SHEET.bottom);
  grad.addColorStop(0, '#eaf6fb');
  grad.addColorStop(0.5, '#d9edf6');
  grad.addColorStop(1, '#cfe6f2');
  ctx.fillStyle = grad;
  ctx.fillRect(SHEET.left - 26, SHEET.top - 18, SHEET.right - SHEET.left + 52, SHEET.bottom - SHEET.top + 36);
  // Pebble: a fixed speckle pattern so the ice never shimmers between frames.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  let seed = 1234567;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 900; i++) {
    const x = SHEET.left - 20 + rnd() * (SHEET.right - SHEET.left + 40);
    const y = SHEET.top - 12 + rnd() * (SHEET.bottom - SHEET.top + 24);
    ctx.fillRect(x, y, 1.6, 1.6);
  }
}

function drawHouse(ctx) {
  const rings = [
    [SHEET.houseRings[0], '#2f6fb2'],
    [SHEET.houseRings[1], '#ffffff'],
    [SHEET.houseRings[2], '#d8342c'],
    [SHEET.houseRings[3], '#ffffff'],
  ];
  for (const [r, color] of rings) {
    ctx.beginPath();
    ctx.arc(SHEET.houseX, SHEET.houseY, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,70,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(SHEET.houseX, SHEET.houseY, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#12303f';
  ctx.fill();
}

function drawLines(ctx) {
  ctx.strokeStyle = 'rgba(30,80,110,0.55)';
  ctx.lineWidth = 2;
  const line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  line(SHEET.centerX, SHEET.top - 14, SHEET.centerX, SHEET.bottom + 14); // centre line
  line(SHEET.left - 22, SHEET.teeLineY, SHEET.right + 22, SHEET.teeLineY); // tee line
  line(SHEET.left - 22, SHEET.backLineY, SHEET.right + 22, SHEET.backLineY); // back line
  ctx.strokeStyle = '#d8342c';
  ctx.lineWidth = 5;
  line(SHEET.left - 22, SHEET.hogLineY, SHEET.right + 22, SHEET.hogLineY); // hog line
  ctx.strokeStyle = 'rgba(30,80,110,0.8)';
  ctx.lineWidth = 3;
  ctx.strokeRect(SHEET.left - 26, SHEET.top - 18, SHEET.right - SHEET.left + 52, SHEET.bottom - SHEET.top + 36);
  // The hack: two footholds the thrower pushes from.
  ctx.fillStyle = '#33566b';
  ctx.fillRect(SHEET.hackX - 26, SHEET.hackY + 16, 18, 8);
  ctx.fillRect(SHEET.hackX + 8, SHEET.hackY + 16, 18, 8);
  ctx.fillStyle = 'rgba(30,80,110,0.75)';
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('HOG LINE', SHEET.left - 108, SHEET.hogLineY + 4);
  ctx.fillText('TEE LINE', SHEET.left - 104, SHEET.teeLineY + 4);
  ctx.fillText('HOUSE', SHEET.left - 82, SHEET.houseY - SHEET.houseRings[0] - 8);
}

export function drawTrail(ctx, stone, sweeping) {
  if (!stone.trail || stone.trail.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(stone.trail[0].x, stone.trail[0].y);
  for (const p of stone.trail) ctx.lineTo(p.x, p.y);
  ctx.strokeStyle = sweeping > 0.25 ? 'rgba(255,255,255,0.95)' : 'rgba(140,190,215,0.55)';
  ctx.lineWidth = sweeping > 0.25 ? 13 : 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  if (sweeping > 0.25) {
    // Brush strokes across the trail while the sweepers work.
    ctx.strokeStyle = 'rgba(90,160,200,0.8)';
    ctx.lineWidth = 3;
    const pts = stone.trail.slice(-7);
    for (const p of pts) {
      ctx.beginPath();
      ctx.moveTo(p.x - 17, p.y + 8);
      ctx.lineTo(p.x + 17, p.y - 8);
      ctx.stroke();
    }
  }
}

export function drawStone(ctx, stone, highlighted) {
  const team = TEAMS[stone.team];
  const r = SHEET.stoneRadius;
  ctx.beginPath();
  ctx.ellipse(stone.x + 3, stone.y + 5, r, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20,50,70,0.28)';
  ctx.fill();
  const body = ctx.createRadialGradient(stone.x - 5, stone.y - 6, 3, stone.x, stone.y, r);
  body.addColorStop(0, '#f4f7f9');
  body.addColorStop(0.65, '#c9d4da');
  body.addColorStop(1, '#8fa3ad');
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, r, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = highlighted ? '#ffffff' : 'rgba(20,50,70,0.5)';
  ctx.lineWidth = highlighted ? 3 : 1.5;
  ctx.stroke();
  // Coloured running band and the handle, turned by the stone's rotation.
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, r * 0.72, 0, Math.PI * 2);
  ctx.strokeStyle = team.stone;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.save();
  ctx.translate(stone.x, stone.y);
  ctx.rotate(stone.angle);
  ctx.fillStyle = team.dark;
  ctx.fillRect(-r * 0.55, -3, r * 1.1, 6);
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = team.light;
  ctx.fill();
  ctx.restore();
}

export function drawAimGuide(ctx, stone, angle, speed, spin) {
  // Dotted predicted line, bending the way the chosen turn will curl it.
  ctx.fillStyle = 'rgba(14,110,140,0.85)';
  let x = stone.x, y = stone.y;
  let vx = Math.sin(angle), vy = -Math.cos(angle);
  const steps = Math.round(26 + speed / 9);
  for (let i = 0; i < steps; i++) {
    const bend = spin * 0.0035 * (i / steps);
    const cos = Math.cos(bend), sin = Math.sin(bend);
    const nvx = vx * cos - vy * sin, nvy = vx * sin + vy * cos;
    vx = nvx; vy = nvy;
    x += vx * 13; y += vy * 13;
    if (i % 2 === 0) {
      ctx.beginPath();
      ctx.arc(x, y, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(14,110,140,0.9)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

export function drawSheet(ctx, state) {
  // Hall backdrop with a wash of aurora over the far end.
  const hall = ctx.createLinearGradient(0, 0, 0, 720);
  hall.addColorStop(0, '#0d2b3a');
  hall.addColorStop(1, '#071521');
  ctx.fillStyle = hall;
  ctx.fillRect(0, 0, 1280, 720);
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= 1280; x += 32) {
      const y = 26 + band * 22 + Math.sin(x / 190 + band * 1.7) * 16;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = ['rgba(80,255,190,0.20)', 'rgba(90,200,255,0.16)', 'rgba(190,120,255,0.12)'][band];
    ctx.lineWidth = 15;
    ctx.stroke();
  }
  iceTexture(ctx);
  drawHouse(ctx);
  drawLines(ctx);
  for (const stone of state.stones) {
    if (stone.inPlay) drawTrail(ctx, stone, stone === state.movingStone ? state.sweepPower : 0);
  }
  const countingIds = new Set((state.counting?.stones ?? []).map((s) => s.id));
  for (const stone of state.stones) {
    if (stone.inPlay) drawStone(ctx, stone, countingIds.has(stone.id));
  }
  if (state.aim) drawAimGuide(ctx, state.aim.stone, state.aim.angle, state.aim.speed, state.aim.spin);
}
