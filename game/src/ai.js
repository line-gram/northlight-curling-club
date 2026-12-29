// The teal skip: reads the house, simulates candidate shots with the
// real physics, and calls the one that leaves teal lying best. Draws,
// guards, freezes and takeouts all compete in the same search, so the
// choice follows the scoreboard instead of a fixed script.

import { SHEET, STONES_PER_END, houseDistance } from "./config.js";
import { scoreEnd, shotStone, simulateShot } from "./physics.js";

// How good a finished position is for `team`: points lying, shot stone,
// guards in front of the house, and stones buried where they are hard
// to remove. Negative when the rival is lying shot.
export function evaluatePosition(stones, team) {
  const result = scoreEnd(stones);
  let value = 0;
  if (result.team === team) value += 3.2 + result.points * 1.7;
  else if (result.team) value -= 3.2 + result.points * 1.7;
  for (const stone of stones) {
    if (stone.out) continue;
    const d = houseDistance(stone);
    const mine = stone.team === team ? 1 : -1;
    if (d <= SHEET.houseR) value += mine * (1.15 - d / (SHEET.houseR * 2.4));
    // A centre guard in front of the house is worth real money.
    if (stone.x > SHEET.farHogX && stone.x < SHEET.houseX - SHEET.houseR
        && Math.abs(stone.y - SHEET.centreY) < 58) {
      value += mine * 0.55;
    }
  }
  return value;
}

function angleTo(x, y) {
  return Math.atan2(y - SHEET.centreY, x - SHEET.hackX);
}

// Candidate calls: button draws either handle, corner guards, a freeze
// onto the shot stone, and takeouts on the rival's best stones.
function candidateShots(stones, team, stonesLeft, hammer) {
  const calls = [];
  const add = (name, tx, ty, speed, spin) =>
    calls.push({ name, angle: angleTo(tx, ty), speed, spin });
  for (const spin of [-1, 1]) {
    add("draw to the button", SHEET.houseX, SHEET.centreY - spin * 58, 318, spin);
    add("draw top of the house", SHEET.houseX - 70, SHEET.centreY - spin * 48, 308, spin);
    add("draw around the guard", SHEET.houseX - 16, SHEET.centreY - spin * 96, 320, spin);
    add("centre guard", SHEET.houseX - SHEET.houseR - 84, SHEET.centreY - spin * 36, 292, spin);
    add("corner guard", SHEET.houseX - SHEET.houseR - 64, SHEET.centreY + spin * 62, 298, spin);
  }
  const rivalStones = stones
    .filter((s) => !s.out && s.team !== team)
    .sort((a, b) => houseDistance(a) - houseDistance(b));
  for (const target of rivalStones.slice(0, 3)) {
    const isGuard = target.x > SHEET.farHogX && target.x < SHEET.houseX - SHEET.houseR;
    if (houseDistance(target) > SHEET.houseR + 90 && !isGuard) continue;
    for (const spin of [-1, 1]) {
      // Aim a touch wide of the target: curl brings it back on line.
      for (const offset of [2, 9, 16]) {
        add(isGuard ? "runback takeout" : "takeout", target.x, target.y - spin * offset, isGuard ? 472 : 452, spin);
      }
      add("hit and roll", target.x, target.y - spin * 20, 412, spin);
      add("freeze", target.x - 40, target.y - spin * 34, 322, spin);
    }
  }
  // With hammer and the last stone, a blank can be worth more than one.
  if (hammer && stonesLeft === 1) {
    add("blank the end", SHEET.houseX, SHEET.centreY, 520, 1);
  }
  return calls;
}

// Pick a shot. `skill` 0..1 controls execution error, not judgement:
// the skip always sees the board, the arm is what wobbles.
export function chooseAiShot(stones, team, stonesLeft, hammer, skill, random = Math.random) {
  const calls = candidateShots(stones, team, stonesLeft, hammer);
  let best = null;
  for (const call of calls) {
    const sim = simulateShot(stones, team, call.angle, call.speed, call.spin);
    let value = evaluatePosition(sim.stones, team);
    // Prefer keeping the delivered stone in play on draws and guards.
    if (!sim.delivered.out && call.speed < 360) value += 0.25;
    if (!best || value > best.value) best = { ...call, value };
  }
  const wobble = (1 - skill) * 0.011 + 0.0016;
  best.angle += (random() * 2 - 1) * wobble;
  best.speed *= 1 + (random() * 2 - 1) * ((1 - skill) * 0.045 + 0.008);
  const lying = shotStone(stones);
  best.call = lying && lying.team !== team && best.speed > 380
    ? "Take it out!"
    : best.name === "centre guard" || best.name === "corner guard"
      ? "Guard up — sweep it long!"
      : "Draw weight — sweep for line!";
  return best;
}

export { STONES_PER_END };
