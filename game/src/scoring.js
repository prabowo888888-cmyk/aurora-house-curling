// End scoring and match state for Aurora House: who counts, who holds the
// hammer, and when the match is decided.
import { MATCH } from './config.js';
import { distanceToButton, inHouse } from './physics.js';

// Stones currently counting for the team that owns the closest stone.
export function countingStones(stones) {
  const inPlay = stones.filter((s) => s.inPlay && inHouse(s));
  if (inPlay.length === 0) return { team: null, count: 0, stones: [] };
  const sorted = [...inPlay].sort((a, b) => distanceToButton(a) - distanceToButton(b));
  const team = sorted[0].team;
  const bestOther = sorted.find((s) => s.team !== team);
  const limit = bestOther ? distanceToButton(bestOther) : Infinity;
  const counting = sorted.filter((s) => s.team === team && distanceToButton(s) < limit);
  return { team, count: counting.length, stones: counting };
}

export function scoreEnd(stones) {
  const { team, count } = countingStones(stones);
  return { team, points: count }; // team null = blank end
}

export function newMatch() {
  return {
    end: 1,
    hammer: 'yellow', // the AI holds hammer in the first end; you throw last later
    scores: { red: 0, yellow: 0 },
    endScores: [],    // [{red, yellow}] per finished end
    finished: false,
    winner: null,
  };
}

// Record a finished end. Scoring team gives up the hammer; a blank end
// keeps it where it was, exactly as the real rulebook has it.
export function applyEndResult(match, result) {
  const row = { red: 0, yellow: 0 };
  if (result.team) {
    row[result.team] = result.points;
    match.scores[result.team] += result.points;
    match.hammer = result.team === 'red' ? 'yellow' : 'red';
  }
  match.endScores.push(row);
  if (match.end >= MATCH.ends) {
    if (match.scores.red !== match.scores.yellow) {
      match.finished = true;
      match.winner = match.scores.red > match.scores.yellow ? 'red' : 'yellow';
    }
    // Tied after the last end: play an extra end, hammer unchanged.
  }
  match.end += 1;
  return match;
}

// Throwing order for one end: the team without hammer throws first, teams
// alternate, and the hammer team throws the very last stone.
export function throwingOrder(match) {
  const first = match.hammer === 'red' ? 'yellow' : 'red';
  const order = [];
  for (let i = 0; i < MATCH.stonesPerTeam; i++) order.push(first, match.hammer);
  return order;
}
