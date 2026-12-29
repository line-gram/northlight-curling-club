// Stone physics: sliding, curling, sweeping and granite collisions.
// Everything is plain data ({x, y, vx, vy, spin, team}) so the AI can
// simulate candidate shots on copies before it commits to one.

import { ICE, SHEET, STONE_R, houseDistance } from "./config.js";

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, moving: false, out: false, id: Math.random() };
}

export function launchStone(stone, angle, speed, spin) {
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = spin; // -1 curls up-sheet, +1 curls down-sheet
  stone.moving = true;
  stone.out = false;
  return stone;
}

export const stoneSpeed = (stone) => Math.hypot(stone.vx, stone.vy);

// One physics step. `sweeping` only matters for the delivered stone:
// brooms melt a glossy film ahead of it, so it runs farther and straighter.
export function stepStone(stone, dt, sweeping) {
  if (!stone.moving) return;
  const speed = stoneSpeed(stone);
  if (speed < ICE.stopSpeed) {
    stone.vx = 0; stone.vy = 0; stone.moving = false;
    return;
  }
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  // Curl bites harder late in the slide, which is what makes a draw
  // swing in behind a guard instead of bending evenly all the way.
  const lateBite = 0.35 + 0.85 * Math.max(0, 1 - speed / 360);
  const curlAccel = stone.spin * ICE.curl * lateBite * (sweeping ? ICE.sweptCurl : 1);
  stone.vx += -uy * curlAccel * dt;
  stone.vy += ux * curlAccel * dt;
  const drag = ICE.friction * (sweeping ? ICE.sweptFriction : 1);
  const next = Math.max(0, speed - drag * dt);
  const scale = next / speed;
  stone.vx *= scale;
  stone.vy *= scale;
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  if (next < ICE.stopSpeed) {
    stone.vx = 0; stone.vy = 0; stone.moving = false;
  }
}

// Equal-mass elastic collision with a little energy lost to the clack.
// Returns the impact speed so the caller can play a sound / spark.
export function collideStones(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = STONE_R * 2;
  if (dist === 0 || dist >= minDist) return 0;
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = (minDist - dist) / 2;
  a.x -= nx * overlap; a.y -= ny * overlap;
  b.x += nx * overlap; b.y += ny * overlap;
  const relNormal = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (relNormal > 0) return 0; // already separating
  const impulse = -(1 + ICE.restitution) / 2 * relNormal;
  a.vx -= impulse * nx; a.vy -= impulse * ny;
  b.vx += impulse * nx; b.vy += impulse * ny;
  a.moving = stoneSpeed(a) >= ICE.stopSpeed;
  b.moving = stoneSpeed(b) >= ICE.stopSpeed;
  // A struck stone keeps a whisper of the shooter's handle.
  b.spin = a.spin * 0.35;
  return Math.abs(relNormal);
}

// Advance a whole set of stones; reports the hardest impact this step.
export function stepAllStones(stones, dt, delivered, sweeping) {
  let hardest = 0;
  for (const stone of stones) {
    if (!stone.out) stepStone(stone, dt, stone === delivered && sweeping);
  }
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      if (stones[i].out || stones[j].out) continue;
      hardest = Math.max(hardest, collideStones(stones[i], stones[j]));
    }
  }
  return hardest;
}

export const anyStoneMoving = (stones) => stones.some((s) => !s.out && s.moving);

// A stone is out when it crosses a sideline or the back line, or when
// the delivered stone stops short of the far hog line untouched.
export function markOutStones(stones, delivered, touched) {
  for (const stone of stones) {
    if (stone.out || stone.moving) continue;
    const beyondSide = stone.y < SHEET.top + STONE_R * 0.4 || stone.y > SHEET.bottom - STONE_R * 0.4;
    const beyondBack = stone.x > SHEET.backX + STONE_R;
    if (beyondSide || beyondBack) stone.out = true;
  }
  if (delivered && !delivered.moving && !touched && delivered.x < SHEET.farHogX) {
    delivered.out = true;
    return "hogged";
  }
  return null;
}

// Simulate a shot on copies; used for the aim preview and the AI.
// Returns the delivered stone's path and where every stone ends up.
export function simulateShot(stones, team, angle, speed, spin, sweepPlan = null) {
  const copies = stones.filter((s) => !s.out).map((s) => ({ ...s, moving: false, vx: 0, vy: 0 }));
  const delivered = makeStone(team, SHEET.hackX, SHEET.centreY);
  launchStone(delivered, angle, speed, spin);
  copies.push(delivered);
  const path = [{ x: delivered.x, y: delivered.y }];
  let touched = false;
  const dt = 1 / 120;
  for (let t = 0; t < 14; t += dt) {
    const sweeping = sweepPlan ? sweepPlan(t, delivered) : false;
    const before = copies.map((s) => stoneSpeed(s));
    stepAllStones(copies, dt, delivered, sweeping);
    if (!touched && copies.some((s, i) => s !== delivered && before[i] === 0 && stoneSpeed(s) > 0)) {
      touched = true;
    }
    if (path.length === 0 || Math.hypot(delivered.x - path[path.length - 1].x, delivered.y - path[path.length - 1].y) > 14) {
      path.push({ x: delivered.x, y: delivered.y });
    }
    if (!anyStoneMoving(copies)) break;
  }
  markOutStones(copies, delivered, touched);
  return { path, stones: copies, delivered, touched };
}

// Curling scoring: only the team with the closest stone scores, one
// point for each of its stones nearer than the rival's best.
export function scoreEnd(stones) {
  const live = stones.filter((s) => !s.out && houseDistance(s) <= SHEET.houseR + STONE_R * 0.55);
  if (!live.length) return { team: null, points: 0, counting: [] };
  const ranked = [...live].sort((a, b) => houseDistance(a) - houseDistance(b));
  const winner = ranked[0].team;
  const counting = [];
  for (const stone of ranked) {
    if (stone.team !== winner) break;
    counting.push(stone);
  }
  return { team: winner, points: counting.length, counting };
}

// Shot stone = currently counting for the team that is lying shot.
export function shotStone(stones) {
  const live = stones.filter((s) => !s.out && houseDistance(s) <= SHEET.houseR + STONE_R * 0.55);
  if (!live.length) return null;
  return [...live].sort((a, b) => houseDistance(a) - houseDistance(b))[0];
}
