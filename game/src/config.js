// Aurora House match configuration: sheet geometry, teams, and the numbers
// every other module agrees on. Distances are canvas pixels; the sheet is
// drawn from above with the house at the top and the hack at the bottom.

export const VIEW = { width: 1280, height: 720 };

export const SHEET = {
  centerX: 500,          // centre line of the sheet
  left: 352, right: 648, // side lines; a stone touching one is out of play
  top: 46, bottom: 688,  // back boards
  houseX: 500, houseY: 196, // the button (tee)
  houseRings: [104, 70, 38, 15], // 12-foot, 8-foot, 4-foot, button
  teeLineY: 196,
  hogLineY: 452,         // a stone must fully cross this to stay in play
  backLineY: 92,         // stones wholly behind this are removed
  hackX: 500, hackY: 636,
  stoneRadius: 15,
};

export const MATCH = {
  ends: 8,
  stonesPerTeam: 8,
  freeGuardStones: 4, // opponent guards are protected for this many stones of the end
};

export const TEAMS = {
  red:    { id: 'red',    name: 'You · Aurora',  stone: '#d8342c', dark: '#8f1d18', light: '#ff8a7a' },
  yellow: { id: 'yellow', name: 'AI Skip · Fjord', stone: '#f2b705', dark: '#9a7203', light: '#ffe27a' },
};

// Named weight zones on the power meter, lightest to heaviest. `speed` is the
// launch speed in px/s that, unswept and unobstructed, stops near the label.
export const WEIGHT_ZONES = [
  { name: 'GUARD',   speed: 185, color: '#7fd4a8' },
  { name: 'DRAW',    speed: 225, color: '#57c8e8' },
  { name: 'TEE',     speed: 234, color: '#4f9be0' },
  { name: 'HIT',     speed: 330, color: '#f2b705' },
  { name: 'PEEL',    speed: 420, color: '#e05a4f' },
];

export const PHYSICS = {
  friction: 62,        // px/s^2 of ice friction, unswept
  sweptFriction: 50,   // px/s^2 while the sweepers are working hard
  curl: 7.5,           // lateral px/s^2 at full rotation, fading with speed
  sweptCurl: 2.2,      // sweeping straightens the line
  restitution: 0.92,   // stone-on-stone elasticity
  stopSpeed: 4,        // below this a stone is at rest
  maxLaunch: 470,
};
