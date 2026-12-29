// Northlight Curling Club: rink geometry, teams and shot weights.
// The sheet runs left to right so a 16:9 screen shows hack, guards and
// house in one glance: delivery at the hack, target house at the far end.

export const VIEW = { width: 1280, height: 720 };

export const SHEET = {
  left: 62, right: 1012, top: 116, bottom: 624,
  centreY: 370, hackX: 152, nearHogX: 318, farHogX: 676,
  houseX: 848, houseY: 370, houseR: 134, backX: 990,
};

export const STONE_R = 17;
export const STONES_PER_END = 8;
export const MATCH_ENDS = 4;

export const TEAMS = {
  red: {
    id: "red", name: "You · Crimson", short: "CRIMSON",
    handle: "#c81f3d", handleDark: "#7e1026", jacket: "#a31630",
    skin: "#f2c49b", hat: "#5d0d1d",
  },
  teal: {
    id: "teal", name: "Rivals · Teal", short: "TEAL",
    handle: "#0e7d86", handleDark: "#084c53", jacket: "#0b5f68",
    skin: "#d99c6c", hat: "#063a40",
  },
};

export const otherTeam = (team) => (team === "red" ? "teal" : "red");

// Weight is launch speed in px/s. Friction below is tuned so a draw
// weight stone from the hack dies around the button, a guard weight
// stone stops in front of the house, and takeout weight arrives hot.
export const WEIGHTS = {
  guard: { label: "Guard", speed: 288 },
  draw: { label: "Draw", speed: 318 },
  hit: { label: "Takeout", speed: 452 },
};
export const WEIGHT_MIN = 210;
export const WEIGHT_MAX = 540;

export const ICE = {
  friction: 72,          // px/s^2 rolling resistance on pebbled ice
  sweptFriction: 0.84,   // sweeping polishes the path: far less drag
  curl: 9.2,            // lateral px/s^2 at full handle, grows as it slows
  sweptCurl: 0.55,       // sweeping also holds the line straighter
  restitution: 0.93,     // granite on granite keeps most of its pace
  stopSpeed: 4.5,
};

// Deterministic pebble / sparkle placement so every load ices the same rink.
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const houseDistance = (stone) =>
  Math.hypot(stone.x - SHEET.houseX, stone.y - SHEET.houseY);
