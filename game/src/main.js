// Northlight Curling Club: match flow, input and the turn loop.
// Four ends, eight stones a side per end, hammer to the team that did
// not score. You throw crimson; the teal skip reads the house and
// simulates its calls with the same physics your stones obey.

import {
  MATCH_ENDS, SHEET, STONES_PER_END, TEAMS, VIEW, WEIGHTS,
  WEIGHT_MAX, WEIGHT_MIN, clamp, otherTeam,
} from "./config.js";
import {
  anyStoneMoving, launchStone, makeStone, markOutStones, scoreEnd,
  shotStone, simulateShot, stepAllStones, stoneSpeed,
} from "./physics.js";
import { chooseAiShot, evaluatePosition } from "./ai.js";
import { drawGame, BUTTONS } from "./render.js";
import { stageShot } from "./shots.js";
import {
  clackSound, clickSound, quietSlide, releaseSound, scoreSound,
  setSoundEnabled, slideSound, soundEnabled,
} from "./audio.js";

const canvas = document.getElementById("rink");
const ctx = canvas.getContext("2d");
const DIFFICULTIES = [
  { label: "Club", skill: 0.6 },
  { label: "Sharp", skill: 0.8 },
  { label: "Pro", skill: 0.93 },
];

const state = {
  phase: "title", time: 0, stones: [], delivered: null, touched: false,
  end: 1, endsTotal: MATCH_ENDS, hammer: "red", turnTeam: "red",
  scores: { red: [], teal: [] }, totals: { red: 0, teal: 0 },
  thrown: { red: 0, teal: 0 },
  aim: { angle: 0, speed: WEIGHTS.draw.speed, spin: 1, preset: "draw" },
  previewPath: null, trail: [], particles: [], counting: [],
  sweeping: false, stamina: 1, aiTimer: 0, aiSweep: "none",
  difficulty: 0, difficultyLabel: "Club", soundOn: true,
  headline: "", turnLabel: "", callout: "", message: "",
  summaryTitle: "", summaryText: "", fastForward: false,
  guardSnapshot: null, sweepDelay: 0,
};

const keys = new Set();
let mouseDown = false;

function firstThrower() { return otherTeam(state.hammer); }

function refreshLabels() {
  const left = STONES_PER_END - state.thrown[state.turnTeam];
  state.turnLabel = state.phase === "aim"
    ? `Your stone · ${left} left`
    : state.turnTeam === "teal" ? `Teal to throw · ${left} left` : `Crimson · ${left} left`;
  state.headline = `End ${Math.min(state.end, state.endsTotal)} · ${TEAMS[state.hammer].short} has the hammer`;
  state.difficultyLabel = DIFFICULTIES[state.difficulty].label;
  state.soundOn = soundEnabled();
}

function updatePreview() {
  if (state.phase !== "aim") return;
  const sim = simulateShot(state.stones, "red", state.aim.angle, state.aim.speed, state.aim.spin);
  state.previewPath = sim.path;
}

function resetMatch() {
  state.end = 1;
  state.hammer = "red";
  state.scores = { red: [], teal: [] };
  state.totals = { red: 0, teal: 0 };
  startEnd();
}

function startEnd() {
  state.stones = [];
  state.delivered = null;
  state.trail = [];
  state.counting = [];
  state.thrown = { red: 0, teal: 0 };
  state.stamina = 1;
  state.turnTeam = firstThrower();
  state.callout = state.hammer === "red"
    ? "Hammer is yours: blank it or score big."
    : "Teal has hammer: steal one if you can.";
  state.message = `End ${state.end} of ${state.endsTotal}. ${TEAMS[state.turnTeam].short} throws first.`;
  beginTurn();
}

function beginTurn() {
  state.trail = [];
  state.counting = [];
  state.sweeping = false;
  const total = state.thrown.red + state.thrown.teal;
  if (total >= STONES_PER_END * 2) return finishEnd();
  state.turnTeam = total % 2 === 0 ? firstThrower() : state.hammer;
  if (state.turnTeam === "red") {
    state.phase = "aim";
    state.aim = { angle: 0, speed: WEIGHTS.draw.speed, spin: 1, preset: "draw" };
    const lying = shotStone(state.stones);
    state.callout = !lying
      ? "Open house. Draw to the button or plant a guard."
      : lying.team === "teal"
        ? "Teal lies shot. Draw around it, freeze on it, or take it out."
        : "You lie shot. Guard it, or add another counter.";
    updatePreview();
  } else {
    state.phase = "aiWait";
    state.aiTimer = state.fastForward ? 0.25 : 1.15;
    state.callout = "The teal skip is reading the house…";
  }
  refreshLabels();
}

// Free-guard-zone snapshot: in the first four stones, a rival guard in
// front of the house cannot be removed; if it is, it goes back and the
// shooter comes off. That one rule makes early guards worth playing.
function snapshotGuards(team) {
  const total = state.thrown.red + state.thrown.teal;
  if (total >= 4) return null;
  return state.stones
    .filter((s) => !s.out && s.team !== team
      && s.x > SHEET.farHogX && s.x < SHEET.houseX - SHEET.houseR + 10
      && Math.abs(s.y - SHEET.centreY) < SHEET.houseR)
    .map((s) => ({ stone: s, x: s.x, y: s.y }));
}

function launch(team, angle, speed, spin, call) {
  state.guardSnapshot = snapshotGuards(team);
  const stone = makeStone(team, SHEET.hackX, SHEET.centreY);
  launchStone(stone, angle, speed, spin);
  state.stones.push(stone);
  state.delivered = stone;
  state.touched = false;
  state.thrown[team] += 1;
  state.phase = "slide";
  state.trail = [{ x: stone.x, y: stone.y, a: 0.4 }];
  state.sweepDelay = 0.4;
  if (call) state.callout = call;
  state.message = team === "red"
    ? "Stone away — hold Space (or mouse) to sweep it farther and straighter."
    : "Teal stone away. Watch the line it takes.";
  releaseSound();
  refreshLabels();
}

function deliverPlayerStone() {
  if (state.phase !== "aim") return;
  launch("red", state.aim.angle, state.aim.speed, state.aim.spin,
    state.aim.preset === "hit" ? "Takeout weight — sweep for line!" : "Draw weight — sweep it home!");
}

function deliverAiStone() {
  const left = STONES_PER_END - state.thrown.teal;
  const shot = chooseAiShot(state.stones, "teal", left, state.hammer === "teal",
    DIFFICULTIES[state.difficulty].skill);
  // The skip also calls the sweep: compare sweeping all the way with
  // leaving it alone, and pick whichever leaves teal better off.
  const plain = simulateShot(state.stones, "teal", shot.angle, shot.speed, shot.spin);
  const swept = simulateShot(state.stones, "teal", shot.angle, shot.speed, shot.spin, () => true);
  state.aiSweep = evaluatePosition(swept.stones, "teal") > evaluatePosition(plain.stones, "teal") + 0.12
    ? "always" : "none";
  launch("teal", shot.angle, shot.speed, shot.spin, shot.call);
}

function finishShot() {
  quietSlide();
  const delivered = state.delivered;
  const hogged = markOutStones(state.stones, delivered, state.touched);
  let note = "";
  if (state.guardSnapshot) {
    const removed = state.guardSnapshot.filter(({ stone }) => stone.out);
    if (removed.length) {
      for (const { stone, x, y } of removed) {
        stone.out = false; stone.x = x; stone.y = y; stone.vx = 0; stone.vy = 0;
      }
      delivered.out = true;
      note = "Free guard zone: the guard goes back, the shooter comes off.";
    }
    state.guardSnapshot = null;
  }
  const lying = shotStone(state.stones);
  if (!note) {
    if (hogged) note = "Hogged — it never crossed the far hog line, so it comes off.";
    else if (delivered.out) note = "Through the house and out the back.";
    else if (state.touched) note = "Contact! Stones scatter and the house reshapes.";
    else if (lying && lying === delivered) note = "Shot stone! That is the one to beat.";
    else note = "It settles. The house is taking shape.";
  }
  state.message = note;
  state.delivered = null;
  state.sweeping = false;
  beginTurn();
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  state.counting = result.counting;
  state.scores.red[state.end - 1] = result.team === "red" ? result.points : 0;
  state.scores.teal[state.end - 1] = result.team === "teal" ? result.points : 0;
  state.totals.red += state.scores.red[state.end - 1];
  state.totals.teal += state.scores.teal[state.end - 1];
  scoreSound(result.team === "red");
  if (result.team) state.hammer = otherTeam(result.team);
  const last = state.end >= state.endsTotal;
  if (last) {
    state.phase = "matchEnd";
    const diff = state.totals.red - state.totals.teal;
    state.summaryTitle = diff > 0 ? "Crimson wins the match!" : diff < 0 ? "Teal takes the match" : "A dead-heat draw";
    state.summaryText = `Final score Crimson ${state.totals.red} — ${state.totals.teal} Teal. `
      + (diff > 0 ? "The club trophy stays on your shelf tonight."
        : diff < 0 ? "Shake hands, sweep the sheet, and run it back."
          : "Honours even — the hammer decides nothing, rematch?");
  } else {
    state.phase = "endSummary";
    state.summaryTitle = result.team
      ? `${TEAMS[result.team].short} scores ${result.points}`
      : "Blank end";
    state.summaryText = result.team
      ? `${result.points} counting stone${result.points === 1 ? "" : "s"} (ringed in gold). `
        + `Hammer passes to ${TEAMS[state.hammer].short}. Score: Crimson ${state.totals.red} — ${state.totals.teal} Teal.`
      : `No stone in the house. The hammer stays with ${TEAMS[state.hammer].short}. `
        + `Score: Crimson ${state.totals.red} — ${state.totals.teal} Teal.`;
  }
  state.callout = "Counting stones are ringed in gold.";
  refreshLabels();
}

function advanceOverlay() {
  if (state.phase === "title") resetMatch();
  else if (state.phase === "endSummary") { state.end += 1; startEnd(); }
  else if (state.phase === "matchEnd") resetMatch();
}

function setPreset(name) {
  state.aim.preset = name;
  state.aim.speed = WEIGHTS[name].speed;
  updatePreview();
}

function update(dt) {
  state.time += dt;
  for (const p of state.particles) { p.a -= dt * 1.6; p.x += dt * 14; }
  state.particles = state.particles.filter((p) => p.a > 0);
  if (state.phase === "aiWait") {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) deliverAiStone();
    return;
  }
  if (state.phase !== "slide") {
    state.stamina = clamp(state.stamina + dt * 0.16, 0, 1);
    return;
  }
  state.sweepDelay = Math.max(0, state.sweepDelay - dt);
  const delivered = state.delivered;
  const playerSweep = delivered.team === "red" && state.sweepDelay === 0
    && (keys.has(" ") || mouseDown) && state.stamina > 0.02;
  state.sweeping = delivered.team === "teal" ? state.aiSweep === "always" : playerSweep;
  if (playerSweep) state.stamina = clamp(state.stamina - dt * 0.3, 0, 1);
  const steps = state.fastForward ? 3 : 1;
  for (let s = 0; s < steps; s++) {
    const sub = dt / 3;
    for (let i = 0; i < 3; i++) {
      const before = state.stones.map((st) => stoneSpeed(st));
      const impact = stepAllStones(state.stones, sub, delivered, state.sweeping);
      if (!state.touched && state.stones.some((st, j) => st !== delivered && before[j] === 0 && stoneSpeed(st) > 0)) {
        state.touched = true;
      }
      if (impact > 26) {
        clackSound(impact);
        for (let k = 0; k < 8; k++) {
          state.particles.push({
            x: delivered.x + 16, y: delivered.y + (Math.random() - 0.5) * 26,
            r: 1.6 + Math.random() * 1.8, a: 0.85,
          });
        }
      }
    }
    const last = state.trail[state.trail.length - 1];
    if (!delivered.out && (!last || Math.hypot(delivered.x - last.x, delivered.y - last.y) > 13)) {
      state.trail.push({ x: delivered.x, y: delivered.y, a: state.sweeping ? 1 : 0.32 });
      if (state.trail.length > 90) state.trail.shift();
    }
    if (!anyStoneMoving(state.stones)) break;
  }
  slideSound(stoneSpeed(delivered), state.sweeping);
  if (!anyStoneMoving(state.stones)) finishShot();
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * VIEW.width,
    y: (event.clientY - rect.top) / rect.height * VIEW.height,
  };
}

canvas.addEventListener("mousemove", (event) => {
  if (state.phase !== "aim") return;
  const p = canvasPoint(event);
  if (p.x > SHEET.hackX + 30) {
    state.aim.angle = clamp(Math.atan2(p.y - SHEET.centreY, p.x - SHEET.hackX), -0.17, 0.17);
    updatePreview();
  }
});

canvas.addEventListener("wheel", (event) => {
  if (state.phase !== "aim") return;
  event.preventDefault();
  state.aim.speed = clamp(state.aim.speed - Math.sign(event.deltaY) * 7, WEIGHT_MIN, WEIGHT_MAX);
  state.aim.preset = "";
  updatePreview();
}, { passive: false });

canvas.addEventListener("mousedown", (event) => {
  const p = canvasPoint(event);
  mouseDown = true;
  const button = BUTTONS.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (button) {
    clickSound();
    if (button.id === "deliver") deliverPlayerStone();
    else if (WEIGHTS[button.id]) setPreset(button.id);
    else if (button.id === "difficulty") {
      state.difficulty = (state.difficulty + 1) % DIFFICULTIES.length;
      refreshLabels();
    } else if (button.id === "sound") {
      setSoundEnabled(!soundEnabled());
      refreshLabels();
    }
    return;
  }
  if (["title", "endSummary", "matchEnd"].includes(state.phase)) advanceOverlay();
});
window.addEventListener("mouseup", () => { mouseDown = false; });

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if ([" ", "arrowup", "arrowdown"].includes(key)) event.preventDefault();
  if (event.repeat) return;
  keys.add(key);
  if (key === " ") {
    if (["title", "endSummary", "matchEnd"].includes(state.phase)) advanceOverlay();
    else deliverPlayerStone();
  }
  if (state.phase === "aim") {
    if (key === "q") { state.aim.spin = -1; updatePreview(); }
    if (key === "e") { state.aim.spin = 1; updatePreview(); }
    if (key === "1") setPreset("guard");
    if (key === "2") setPreset("draw");
    if (key === "3") setPreset("hit");
    if (key === "w" || key === "arrowup") {
      state.aim.speed = clamp(state.aim.speed + 7, WEIGHT_MIN, WEIGHT_MAX);
      state.aim.preset = ""; updatePreview();
    }
    if (key === "s" || key === "arrowdown") {
      state.aim.speed = clamp(state.aim.speed - 7, WEIGHT_MIN, WEIGHT_MAX);
      state.aim.preset = ""; updatePreview();
    }
    if (key === "a") { state.aim.angle = clamp(state.aim.angle - 0.006, -0.17, 0.17); updatePreview(); }
    if (key === "d") { state.aim.angle = clamp(state.aim.angle + 0.006, -0.17, 0.17); updatePreview(); }
  }
  if (key === "f") state.fastForward = !state.fastForward;
  if (key === "n") { setSoundEnabled(!soundEnabled()); refreshLabels(); }
  if (key === "r" && ["aim", "endSummary", "matchEnd"].includes(state.phase)) resetMatch();
});
window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));

// Boot: a staged screenshot moment, or the title over a live sheet.
const params = new URLSearchParams(location.search);
state.message = "Welcome to Sheet 3. Four ends, hammer to start — good curling!";
state.callout = "Draw, guard, take out — and sweep!";
refreshLabels();
if (params.get("shot")) {
  stageShot(state, params.get("shot"));
  refreshLabels();
  if (state.phase === "staged") state.turnLabel = "Your stone · 3 left";
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  update(dt);
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
