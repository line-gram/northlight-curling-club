// Staged moments for screenshots (?shot=cover|aim|takeout|score).
// Each one is the real game state rendered by the real renderer:
// a sheet from above, the house, both teams' stones, a brush trail,
// and end, hammer and score on the board.

import { SHEET } from "./config.js";
import { makeStone, scoreEnd, simulateShot } from "./physics.js";

function placed(team, x, y) {
  const stone = makeStone(team, x, y);
  stone.id = (x * 31 + y * 17) / 100000;
  return stone;
}

function houseStones() {
  return [
    placed("teal", SHEET.houseX - 18, SHEET.houseY - 30),   // teal lying shot
    placed("red", SHEET.houseX + 26, SHEET.houseY + 34),
    placed("red", SHEET.houseX - 74, SHEET.houseY + 52),
    placed("teal", SHEET.houseX + 82, SHEET.houseY - 58),
    placed("red", SHEET.houseX - 196, SHEET.centreY - 8),   // centre guard
    placed("teal", SHEET.houseX - 238, SHEET.centreY + 104), // corner guard
    placed("teal", SHEET.houseX + 40, SHEET.houseY - 104),
    placed("red", SHEET.houseX - 136, SHEET.houseY - 132),
  ];
}

function trailTo(x, y, bend) {
  const points = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    points.push({
      x: SHEET.hackX + (x - SHEET.hackX) * t,
      y: SHEET.centreY + (y - SHEET.centreY) * t + Math.sin(t * Math.PI) * bend,
      a: 0.25 + t * 0.75,
    });
  }
  return points;
}

function baseState(state) {
  state.end = 3;
  state.hammer = "red";
  state.scores = { red: [2, 0], teal: [0, 1] };
  state.totals = { red: 2, teal: 1 };
  state.thrown = { red: 5, teal: 6 };
  state.turnTeam = "red";
  state.turnLabel = "Your stone · 3 left";
  state.stamina = 0.72;
  state.headline = "End 3 · Crimson has the hammer";
}

export function stageShot(state, name) {
  baseState(state);
  if (name === "aim") {
    state.phase = "aim";
    state.stones = houseStones();
    state.aim = { angle: -0.115, speed: 326, spin: 1, preset: "draw" };
    state.previewPath = simulateShot(state.stones, "red", state.aim.angle, state.aim.speed, state.aim.spin).path;
    state.callout = "Teal lies shot. Draw around the guard and bury it.";
    state.message = "Aim with the mouse — the dotted line is the honest first half of the curl.";
    return true;
  }
  if (name === "takeout") {
    state.phase = "staged";
    state.stones = houseStones();
    const shooter = placed("red", SHEET.houseX - 58, SHEET.houseY - 38);
    state.stones.push(shooter);
    state.delivered = null; // impact moment: sweepers already clear
    state.sweeping = false;
    state.trail = trailTo(shooter.x, shooter.y, -26);
    state.particles = Array.from({ length: 22 }, (_, i) => ({
      x: shooter.x + 20 + Math.cos(i * 2.4) * (12 + i),
      y: shooter.y - 6 + Math.sin(i * 2.4) * (8 + i * 0.7),
      r: 2.2, a: 0.9,
    }));
    state.callout = "Takeout weight — teal's shot stone is on its way out.";
    state.message = "Granite on granite: hit weight clears the house, then roll to cover.";
    return true;
  }
  if (name === "score") {
    state.phase = "endSummary";
    state.stones = [
      placed("red", SHEET.houseX - 12, SHEET.houseY + 10),
      placed("red", SHEET.houseX + 44, SHEET.houseY - 30),
      placed("red", SHEET.houseX - 70, SHEET.houseY + 66),
      placed("teal", SHEET.houseX + 96, SHEET.houseY + 44),
      placed("teal", SHEET.houseX - 196, SHEET.centreY - 8),
      placed("teal", SHEET.houseX + 30, SHEET.houseY - 112),
    ];
    const result = scoreEnd(state.stones);
    state.counting = result.counting;
    state.scores = { red: [2, 0, 3], teal: [0, 1, 0] };
    state.totals = { red: 5, teal: 1 };
    state.thrown = { red: 8, teal: 8 };
    state.summaryTitle = "Crimson scores 3";
    state.summaryText = "Three crimson stones count inside teal's best. The hammer passes to teal for the last end — protect the lead or steal it back.";
    state.callout = "Counting stones are ringed in gold.";
    state.message = "Only the closest team's stones count — that is the whole beautiful cruelty.";
    return true;
  }
  // Cover: mid-delivery, sweepers working, brush trail behind the stone.
  state.phase = "staged";
  state.stones = houseStones();
  const sliding = placed("red", SHEET.houseX - 292, SHEET.centreY + 42);
  state.stones.push(sliding);
  state.delivered = sliding;
  state.sweeping = true;
  state.trail = trailTo(sliding.x, sliding.y, 30);
  state.aim = { angle: 0.02, speed: 318, spin: 1, preset: "draw" };
  state.callout = "Sweep! Hold the line past the guard — button weight!";
  state.message = "End 3, hammer yours: sweep to stretch the draw around the centre guard.";
  return true;
}
