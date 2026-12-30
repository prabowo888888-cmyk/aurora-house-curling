// The scoreboard and heads-up display: end, hammer, score, stones left,
// the weight meter with its named zones, and the skip's call. Drawn in the
// sport's own spirit — an end-by-end grid like the board at a real rink.
import { MATCH, TEAMS, WEIGHT_ZONES, PHYSICS } from './config.js';

function panel(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fillStyle = 'rgba(8,30,44,0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,200,230,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawScoreboard(ctx, state) {
  const { match } = state;
  panel(ctx, 716, 40, 524, 196);
  ctx.fillStyle = '#bfe9f7';
  ctx.font = '700 25px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('AURORA HOUSE', 740, 76);
  ctx.font = '600 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#8fd8f2';
  const endLabel = match.end > MATCH.ends ? `EXTRA END ${match.end - MATCH.ends}` : `END ${match.end} OF ${MATCH.ends}`;
  ctx.fillText(endLabel, 1010, 76);

  // End-by-end grid.
  const gx = 740, gy = 96, cw = 42, rh = 30;
  ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#9fc6d4';
  for (let e = 0; e < MATCH.ends; e++) ctx.fillText(String(e + 1), gx + 118 + e * cw + 12, gy + 14);
  ctx.fillText('TOTAL', gx + 118 + MATCH.ends * cw + 2, gy + 14);
  ['red', 'yellow'].forEach((teamId, row) => {
    const y = gy + 26 + row * (rh + 8);
    ctx.beginPath();
    ctx.arc(gx + 14, y + rh / 2, 11, 0, Math.PI * 2);
    ctx.fillStyle = TEAMS[teamId].stone;
    ctx.fill();
    ctx.fillStyle = '#e8f4f8';
    ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(teamId === 'red' ? 'You' : 'AI Skip', gx + 32, y + rh / 2 + 6);
    if (match.hammer === teamId) {
      ctx.font = '17px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('🔨', gx + 96, y + rh / 2 + 6);
    }
    ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
    for (let e = 0; e < MATCH.ends; e++) {
      const cellX = gx + 118 + e * cw;
      ctx.strokeStyle = e + 1 === match.end ? '#57c8e8' : 'rgba(140,200,225,0.3)';
      ctx.lineWidth = e + 1 === match.end ? 2.5 : 1;
      ctx.strokeRect(cellX, y, cw - 5, rh);
      const scored = match.endScores[e];
      if (scored) {
        ctx.fillStyle = scored[teamId] > 0 ? '#ffffff' : '#5f8296';
        ctx.fillText(String(scored[teamId]), cellX + 13, y + rh / 2 + 6);
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(String(match.scores[teamId]), gx + 118 + MATCH.ends * cw + 14, y + rh / 2 + 8);
  });

  // Stones remaining, as little stone pips.
  const py = gy + 26 + 2 * (rh + 8) + 16;
  ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#9fc6d4';
  ctx.fillText('STONES LEFT', gx, py + 5);
  ['red', 'yellow'].forEach((teamId, row) => {
    for (let i = 0; i < MATCH.stonesPerTeam; i++) {
      ctx.beginPath();
      ctx.arc(gx + 118 + row * 190 + i * 21, py, 8, 0, Math.PI * 2);
      ctx.fillStyle = i < state.stonesLeft[teamId] ? TEAMS[teamId].stone : 'rgba(120,160,180,0.25)';
      ctx.fill();
    }
  });
}

function drawWeightMeter(ctx, state) {
  const x = 716, y = 262, w = 524, h = 92;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#bfe9f7';
  ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WEIGHT', x + 24, y + 30);
  ctx.fillStyle = '#8fd8f2';
  ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
  const turn = state.spin < 0 ? '⟲ IN-TURN' : '⟳ OUT-TURN';
  ctx.fillText(turn, x + w - 130, y + 30);
  const barX = x + 24, barY = y + 44, barW = w - 48, barH = 20;
  let from = 0;
  for (const zone of WEIGHT_ZONES) {
    const to = zone.speed / PHYSICS.maxLaunch;
    ctx.fillStyle = zone.color;
    ctx.fillRect(barX + from * barW, barY, (to - from) * barW, barH);
    ctx.fillStyle = '#08222f';
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    if ((to - from) * barW > 34) ctx.fillText(zone.name, barX + from * barW + 5, barY + 14);
    else { ctx.fillStyle = zone.color; ctx.fillText(zone.name, barX + from * barW - 4, barY - 5); }
    from = to;
  }
  ctx.fillStyle = 'rgba(160,200,220,0.25)';
  ctx.fillRect(barX + from * barW, barY, (1 - from) * barW, barH);
  if (state.aim) {
    const px = barX + Math.min(1, state.aim.speed / PHYSICS.maxLaunch) * barW;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(px, barY - 7); ctx.lineTo(px - 7, barY - 17); ctx.lineTo(px + 7, barY - 17);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(px - 1.5, barY - 4, 3, barH + 8);
  }
}

function drawCallBanner(ctx, state) {
  panel(ctx, 716, 378, 524, 118);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 24px "Segoe UI", system-ui, sans-serif';
  const lines = wrapText(ctx, state.message, 470);
  lines.slice(0, 2).forEach((line, i) => ctx.fillText(line, 740, 420 + i * 32));
  if (state.subMessage) {
    ctx.fillStyle = '#9fc6d4';
    ctx.font = '600 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(state.subMessage, 740, 420 + Math.min(2, lines.length) * 32 + 2);
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

function drawSweepMeter(ctx, state) {
  if (state.phase !== 'sliding') return;
  const x = 716, y = 520, w = 524, h = 74;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#ffd97a';
  ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('🧹 SWEEP!', x + 24, y + 32);
  ctx.fillStyle = '#9fc6d4';
  ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('stroke the mouse fast, or hold Space', x + 150, y + 32);
  ctx.fillStyle = 'rgba(160,200,220,0.25)';
  ctx.fillRect(x + 24, y + 44, w - 48, 14);
  ctx.fillStyle = state.sweepPower > 0.6 ? '#ffb703' : '#57c8e8';
  ctx.fillRect(x + 24, y + 44, (w - 48) * state.sweepPower, 14);
}

function drawTitleCard(ctx, state) {
  panel(ctx, 40, 40, 268, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 27px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('AURORA', 62, 82);
  ctx.fillText('HOUSE', 62, 112);
  ctx.fillStyle = '#8fd8f2';
  ctx.font = '600 14.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('8 ends · 16 stones', 62, 140);
  ctx.fillText('3 shot types · 1 hammer', 62, 162);
  const hammerName = state.match.hammer === 'red' ? 'You hold the hammer 🔨' : 'AI holds the hammer 🔨';
  ctx.fillStyle = '#ffd97a';
  ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(hammerName, 62, 184 - 8);
}

export function drawHud(ctx, state) {
  drawTitleCard(ctx, state);
  drawScoreboard(ctx, state);
  drawWeightMeter(ctx, state);
  drawCallBanner(ctx, state);
  drawSweepMeter(ctx, state);
  if (state.phase === 'matchEnd') {
    ctx.fillStyle = 'rgba(4,18,28,0.72)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 64px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(state.match.winner === 'red' ? '🏆 YOU WIN THE HOUSE' : 'THE FJORD TAKES IT', 640, 320);
    ctx.font = '700 34px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#8fd8f2';
    ctx.fillText(`Aurora ${state.match.scores.red} — ${state.match.scores.yellow} Fjord`, 640, 382);
    ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#cfe9f4';
    ctx.fillText('Press New match to play again', 640, 432);
    ctx.textAlign = 'left';
  }
}
