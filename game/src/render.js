// Rendering the Northlight rink: pebbled ice seen from above, the house,
// both teams' stones, sweeping brush trails, skips and sweepers, and a
// club scoreboard that always shows end, hammer and score.

import { SHEET, STONE_R, TEAMS, VIEW, WEIGHT_MAX, WEIGHT_MIN, seededRandom } from "./config.js";
import { houseDistance } from "./config.js";

const PANEL = { x: 1030, y: 104, w: 232, h: 532 };

export const BUTTONS = [
  { id: "guard", x: 1046, y: 462, w: 64, h: 30, label: "1 Guard" },
  { id: "draw", x: 1116, y: 462, w: 64, h: 30, label: "2 Draw" },
  { id: "hit", x: 1186, y: 462, w: 64, h: 30, label: "3 Hit" },
  { id: "deliver", x: 1046, y: 540, w: 204, h: 44, label: "DELIVER  (Space)" },
  { id: "difficulty", x: 1046, y: 594, w: 98, h: 28, label: "Rivals: Club" },
  { id: "sound", x: 1152, y: 594, w: 98, h: 28, label: "Sound: on" },
];

const pebbles = (() => {
  const rand = seededRandom(20261229);
  return Array.from({ length: 900 }, () => ({
    x: SHEET.left + rand() * (SHEET.right - SHEET.left),
    y: SHEET.top + rand() * (SHEET.bottom - SHEET.top),
    r: 0.8 + rand() * 1.9, a: 0.05 + rand() * 0.13,
  }));
})();

const pines = (() => {
  const rand = seededRandom(777);
  return Array.from({ length: 46 }, (_, i) => ({
    x: i * 29 + rand() * 14, h: 34 + rand() * 42, w: 15 + rand() * 12,
  }));
})();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackdrop(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, "#0b2a3f");
  sky.addColorStop(0.16, "#123a4d");
  sky.addColorStop(1, "#071522");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Aurora ribbons over the club roofline.
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 32) {
      const y = 18 + band * 15 + Math.sin(x / 190 + state.time * 0.25 + band * 1.7) * 11;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = ["rgba(84,255,196,.34)", "rgba(96,200,255,.25)", "rgba(176,124,255,.2)"][band];
    ctx.lineWidth = 9 - band * 2;
    ctx.stroke();
  }
  // Pine silhouettes along the top boards.
  ctx.fillStyle = "#0a2e2a";
  for (const pine of pines) {
    ctx.beginPath();
    ctx.moveTo(pine.x, 104);
    ctx.lineTo(pine.x + pine.w / 2, 104 - pine.h);
    ctx.lineTo(pine.x + pine.w, 104);
    ctx.closePath(); ctx.fill();
  }
  // String lights over the sheet.
  for (let i = 0; i <= 24; i++) {
    const x = 40 + i * 41;
    const y = 96 + Math.sin(i / 24 * Math.PI) * 7;
    ctx.fillStyle = i % 2 ? "#ffd98a" : "#9fe8ff";
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#eaf7ff";
  ctx.font = "700 30px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("NORTHLIGHT CURLING CLUB", 62, 52);
  ctx.font = "italic 16px Georgia, serif";
  ctx.fillStyle = "#a9d4e8";
  ctx.fillText("Sheet 3 · club night · draw, guard, take out — and sweep!", 64, 78);
  ctx.textAlign = "right";
  ctx.font = "700 17px Georgia, serif";
  ctx.fillStyle = "#ffe3a3";
  ctx.fillText(state.headline, 1012, 52);
}

function drawSheet(ctx) {
  // Boards and the ice itself.
  ctx.fillStyle = "#3b2a1c";
  roundRect(ctx, SHEET.left - 14, SHEET.top - 14, SHEET.right - SHEET.left + 28, SHEET.bottom - SHEET.top + 28, 18);
  ctx.fill();
  const ice = ctx.createLinearGradient(SHEET.left, 0, SHEET.right, 0);
  ice.addColorStop(0, "#dceef7");
  ice.addColorStop(0.55, "#eef7fb");
  ice.addColorStop(1, "#d7e9f4");
  ctx.fillStyle = ice;
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 10);
  ctx.fill();
  ctx.save();
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 10);
  ctx.clip();
  // Pebbled texture: the droplets a real stone rides on.
  for (const p of pebbles) {
    ctx.fillStyle = `rgba(255,255,255,${p.a + 0.12})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(120,165,195,${p.a})`;
    ctx.beginPath(); ctx.arc(p.x + 1.4, p.y + 1.4, p.r * 0.8, 0, Math.PI * 2); ctx.fill();
  }
  // Faint skate arcs and old slide paths.
  ctx.strokeStyle = "rgba(140,180,205,.18)";
  ctx.lineWidth = 7;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(SHEET.hackX, SHEET.centreY + (i - 2.5) * 9);
    ctx.quadraticCurveTo(520, SHEET.centreY + (i - 2.5) * 42, SHEET.houseX - 40, SHEET.centreY + (i - 2.5) * 26);
    ctx.stroke();
  }
  // The far house, faint under the hack: a real sheet has one at each end.
  for (const [r, colour] of [[118, "rgba(43,108,176,.16)"], [79, "rgba(255,255,255,.35)"], [42, "rgba(200,31,61,.14)"]]) {
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(SHEET.hackX, SHEET.centreY, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.save();
  ctx.translate(452, SHEET.centreY + 128);
  ctx.font = "900 34px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillStyle = "rgba(43,108,176,.20)";
  ctx.fillText("N O R T H L I G H T", 0, 0);
  ctx.restore();
  drawHouse(ctx);
  // Lines: centre, hogs, tee, back, and the hack.
  ctx.strokeStyle = "rgba(30,90,140,.55)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(SHEET.left + 8, SHEET.centreY); ctx.lineTo(SHEET.right - 8, SHEET.centreY); ctx.stroke();
  ctx.strokeStyle = "#c81f3d"; ctx.lineWidth = 5;
  for (const x of [SHEET.nearHogX, SHEET.farHogX]) {
    ctx.beginPath(); ctx.moveTo(x, SHEET.top + 6); ctx.lineTo(x, SHEET.bottom - 6); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(30,90,140,.7)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(SHEET.houseX, SHEET.top + 6); ctx.lineTo(SHEET.houseX, SHEET.bottom - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(SHEET.backX, SHEET.top + 6); ctx.lineTo(SHEET.backX, SHEET.bottom - 6); ctx.stroke();
  ctx.fillStyle = "#28455c";
  ctx.font = "700 12px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("HOG", SHEET.farHogX, SHEET.top + 22);
  ctx.fillText("TEE", SHEET.houseX, SHEET.top + 22);
  ctx.fillText("BACK", SHEET.backX, SHEET.top + 22);
  // Hack: the foothold the delivery starts from.
  ctx.fillStyle = "#5a4632";
  roundRect(ctx, SHEET.hackX - 34, SHEET.centreY - 26, 16, 52, 5); ctx.fill();
  ctx.fillStyle = "#e8f4fa";
  ctx.font = "700 11px Georgia, serif";
  ctx.save();
  ctx.translate(SHEET.hackX - 26, SHEET.centreY);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText("HACK", 0, 4);
  ctx.restore();
  ctx.restore();
}

function drawHouse(ctx) {
  const rings = [
    [SHEET.houseR, "#2b6cb0"], [SHEET.houseR * 0.67, "#f4f9fc"],
    [SHEET.houseR * 0.36, "#c81f3d"], [17, "#f4f9fc"],
  ];
  for (const [r, colour] of rings) {
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.houseY, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(20,50,80,.35)"; ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.fillStyle = "#12324a";
  ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.houseY, 4.5, 0, Math.PI * 2); ctx.fill();
}

// Glossy swept film + chevron broom marks trailing the delivered stone.
function drawBrushTrail(ctx, state) {
  const trail = state.trail;
  if (trail.length < 2) return;
  ctx.lineCap = "round";
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1];
    const b = trail[i];
    ctx.strokeStyle = `rgba(150,205,235,${0.42 * b.a})`;
    ctx.lineWidth = 30;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = `rgba(70,150,200,${0.34 * b.a})`;
    ctx.lineWidth = 17;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(35,105,150,.5)";
  ctx.lineWidth = 2.4;
  for (let i = 2; i < trail.length; i += 2) {
    const p = trail[i];
    ctx.beginPath();
    ctx.moveTo(p.x - 9, p.y - 13);
    ctx.lineTo(p.x + 3, p.y);
    ctx.lineTo(p.x - 9, p.y + 13);
    ctx.stroke();
  }
}

export function drawStone(ctx, stone, state) {
  const team = TEAMS[stone.team];
  ctx.fillStyle = "rgba(20,50,80,.28)";
  ctx.beginPath(); ctx.ellipse(stone.x + 3, stone.y + 6, STONE_R, STONE_R * 0.72, 0, 0, Math.PI * 2); ctx.fill();
  const granite = ctx.createRadialGradient(stone.x - 6, stone.y - 7, 3, stone.x, stone.y, STONE_R);
  granite.addColorStop(0, "#8d99a6");
  granite.addColorStop(0.65, "#5d6874");
  granite.addColorStop(1, "#39434e");
  ctx.fillStyle = granite;
  ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(15,30,45,.6)"; ctx.lineWidth = 1.6; ctx.stroke();
  // Speckled granite, fixed per stone so it does not shimmer.
  const rand = seededRandom(Math.floor(stone.id * 1e9) + 11);
  ctx.fillStyle = "rgba(235,242,248,.5)";
  for (let i = 0; i < 14; i++) {
    const a = rand() * Math.PI * 2;
    const r = rand() * (STONE_R - 4);
    ctx.fillRect(stone.x + Math.cos(a) * r, stone.y + Math.sin(a) * r, 1.7, 1.7);
  }
  // Coloured handle: the ring you read the team by, knob on top.
  ctx.strokeStyle = team.handle;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_R - 5.5, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = team.handleDark;
  roundRect(ctx, stone.x - 10, stone.y - 4, 20, 8, 4); ctx.fill();
  ctx.fillStyle = team.handle;
  ctx.beginPath(); ctx.arc(stone.x, stone.y, 4.6, 0, Math.PI * 2); ctx.fill();
  if (state.counting && state.counting.includes(stone)) {
    ctx.strokeStyle = "rgba(255,205,70,.95)";
    ctx.lineWidth = 2.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_R + 5, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

// A club curler from above-ish: jacket, hat, broom. `sweepPhase` swings
// the broom head across the ice in front of the stone.
function drawCurler(ctx, x, y, teamId, facing, sweepPhase, crouch = 0) {
  const team = TEAMS[teamId];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.fillStyle = "rgba(20,50,80,.25)";
  ctx.beginPath(); ctx.ellipse(2, 16, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Legs in a slider's lunge.
  ctx.strokeStyle = "#22303e"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-2, 6); ctx.lineTo(13, 14 + crouch * 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-2, 6); ctx.lineTo(-15, 13); ctx.stroke();
  // Jacket torso.
  ctx.fillStyle = team.jacket;
  roundRect(ctx, -11, -14 + crouch * 5, 22, 24, 8); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.85)";
  ctx.fillRect(-11, -2 + crouch * 5, 22, 3.4);
  // Head and club hat.
  ctx.fillStyle = team.skin;
  ctx.beginPath(); ctx.arc(1, -21 + crouch * 5, 8.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = team.hat;
  ctx.beginPath(); ctx.arc(1, -23 + crouch * 5, 8.6, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-8, -24 + crouch * 5, 18, 3.4);
  // Broom: shaft from the hands to a head scrubbing the ice.
  const scrub = Math.sin(sweepPhase) * 13;
  ctx.strokeStyle = "#8a6a44"; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(7, -4 + crouch * 5); ctx.lineTo(30, 13 + scrub * 0.35); ctx.stroke();
  ctx.save();
  ctx.translate(33, 14 + scrub * 0.35);
  ctx.rotate(0.5 + Math.sin(sweepPhase) * 0.22);
  ctx.fillStyle = team.handle;
  roundRect(ctx, -13, -4, 26, 8, 3); ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawPeople(ctx, state) {
  const turn = state.turnTeam;
  // Skip stands behind the house, broom down as the target.
  drawCurler(ctx, SHEET.houseX + 126, SHEET.centreY - 128, turn, -1, state.time * 1.4);
  ctx.fillStyle = "#28455c";
  ctx.font = "700 11px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("SKIP", SHEET.houseX + 126, SHEET.centreY - 160);
  if (state.phase === "aim" || state.phase === "aiWait" || state.phase === "title") {
    // Deliverer crouched in the hack, stone in hand.
    drawCurler(ctx, SHEET.hackX - 46, SHEET.centreY + 4, turn, 1, 0.4, 1);
    drawCurler(ctx, SHEET.hackX + 66, SHEET.centreY - 74, turn, 1, state.time * 2);
    drawCurler(ctx, SHEET.hackX + 66, SHEET.centreY + 78, turn, 1, state.time * 2 + 2);
  }
  if ((state.phase === "slide" || state.phase === "staged") && state.delivered && !state.delivered.out) {
    const s = state.delivered;
    const phase = state.sweeping ? state.time * 17 : state.time * 5;
    drawCurler(ctx, s.x + 6, s.y - 44, s.team, 1, phase);
    drawCurler(ctx, s.x + 6, s.y + 48, s.team, 1, phase + Math.PI);
    if (state.sweeping) {
      ctx.fillStyle = "#0b5f68";
      ctx.font = "900 19px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText("SWEEP! SWEEP!", s.x + 10, s.y - 86);
    }
  }
}

function drawAim(ctx, state) {
  if (state.phase !== "aim" || !state.previewPath) return;
  const path = state.previewPath;
  // Dotted predicted line, fading where honest uncertainty begins.
  for (let i = 1; i < path.length; i++) {
    const fade = 1 - i / path.length;
    ctx.fillStyle = `rgba(200,31,61,${0.16 + fade * 0.62})`;
    ctx.beginPath(); ctx.arc(path[i].x, path[i].y, 3.6, 0, Math.PI * 2); ctx.fill();
  }
  const end = path[path.length - 1];
  ctx.strokeStyle = "rgba(200,31,61,.85)"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(end.x, end.y, STONE_R + 3, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(end.x - 8, end.y); ctx.lineTo(end.x + 8, end.y);
  ctx.moveTo(end.x, end.y - 8); ctx.lineTo(end.x, end.y + 8);
  ctx.stroke();
  // Curl arrow beside the hack.
  const dir = state.aim.spin;
  ctx.strokeStyle = "#0b5f68"; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(SHEET.hackX + 34, SHEET.centreY, 22, dir > 0 ? -0.4 : Math.PI + 0.4, dir > 0 ? 1.5 : Math.PI - 1.5, dir < 0);
  ctx.stroke();
  ctx.fillStyle = "#0b5f68";
  ctx.font = "700 12px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText(dir > 0 ? "curls down" : "curls up", SHEET.hackX + 34, SHEET.centreY + 52);
}

function drawPanel(ctx, state) {
  ctx.fillStyle = "rgba(8,28,44,.92)";
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(159,232,255,.35)"; ctx.lineWidth = 1.6; ctx.stroke();
  const cx = PANEL.x + PANEL.w / 2;
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe3a3";
  ctx.font = "700 21px Georgia, serif";
  ctx.fillText(`END ${Math.min(state.end, state.endsTotal)} OF ${state.endsTotal}`, cx, PANEL.y + 34);
  ctx.font = "700 15px Georgia, serif";
  ctx.fillStyle = TEAMS[state.hammer].handle === "#c81f3d" ? "#ff8fa5" : "#7fe3ea";
  ctx.fillText(`HAMMER: ${TEAMS[state.hammer].short}`, cx, PANEL.y + 58);
  ctx.fillStyle = "#a9d4e8";
  ctx.font = "italic 13px Georgia, serif";
  ctx.fillText(state.hammer === "red" ? "last stone is yours" : "rivals throw last", cx, PANEL.y + 78);
  // Scoreboard table: one column per end, totals at the right.
  const tableX = PANEL.x + 16;
  const colW = 29;
  ctx.font = "700 13px Georgia, serif";
  ctx.fillStyle = "#a9d4e8";
  for (let e = 0; e < state.endsTotal; e++) {
    ctx.fillText(String(e + 1), tableX + 76 + e * colW, PANEL.y + 106);
  }
  ctx.fillText("TOT", tableX + 76 + state.endsTotal * colW + 6, PANEL.y + 106);
  ["red", "teal"].forEach((teamId, row) => {
    const y = PANEL.y + 132 + row * 34;
    ctx.textAlign = "left";
    ctx.fillStyle = teamId === "red" ? "#ff8fa5" : "#7fe3ea";
    ctx.font = "700 12.5px Georgia, serif";
    ctx.fillText(TEAMS[teamId].short, tableX, y);
    ctx.textAlign = "center";
    ctx.fillStyle = "#eaf7ff";
    for (let e = 0; e < state.endsTotal; e++) {
      const v = state.scores[teamId][e];
      ctx.fillText(v === undefined ? "·" : String(v), tableX + 76 + e * colW, y);
    }
    ctx.font = "900 19px Georgia, serif";
    ctx.fillStyle = "#ffe3a3";
    ctx.fillText(String(state.totals[teamId]), tableX + 76 + state.endsTotal * colW + 6, y);
    // Stones still to throw this end, as handle-coloured pips.
    const left = 8 - state.thrown[teamId];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i < left ? TEAMS[teamId].handle : "rgba(255,255,255,.16)";
      ctx.beginPath();
      ctx.arc(tableX + 12 + i * 17, y + 13, 5.4, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.textAlign = "center";
  ctx.fillStyle = "#eaf7ff";
  ctx.font = "700 15px Georgia, serif";
  ctx.fillText(state.turnLabel, cx, PANEL.y + 226);
  ctx.font = "italic 13.5px Georgia, serif";
  ctx.fillStyle = "#a9d4e8";
  wrapText(ctx, state.callout, cx, PANEL.y + 248, PANEL.w - 30, 17);
  // Weight meter with guard / draw / takeout landmarks.
  const meterX = PANEL.x + 20;
  const meterW = PANEL.w - 40;
  const meterY = PANEL.y + 300;
  ctx.textAlign = "left";
  ctx.fillStyle = "#a9d4e8"; ctx.font = "700 12px Georgia, serif";
  ctx.fillText("WEIGHT  (wheel / W S)", meterX, meterY - 8);
  ctx.fillStyle = "rgba(255,255,255,.14)";
  roundRect(ctx, meterX, meterY, meterW, 14, 7); ctx.fill();
  const frac = (state.aim.speed - WEIGHT_MIN) / (WEIGHT_MAX - WEIGHT_MIN);
  const grad = ctx.createLinearGradient(meterX, 0, meterX + meterW, 0);
  grad.addColorStop(0, "#57c7e3"); grad.addColorStop(0.55, "#ffd166"); grad.addColorStop(1, "#ef476f");
  ctx.fillStyle = grad;
  roundRect(ctx, meterX, meterY, Math.max(14, meterW * frac), 14, 7); ctx.fill();
  ctx.fillStyle = "#eaf7ff"; ctx.font = "11px Georgia, serif"; ctx.textAlign = "center";
  for (const [speed, label] of [[288, "guard"], [318, "draw"], [452, "hit"]]) {
    const x = meterX + meterW * (speed - WEIGHT_MIN) / (WEIGHT_MAX - WEIGHT_MIN);
    ctx.fillRect(x - 1, meterY - 3, 2, 20);
    ctx.fillText(label, x + (label === "guard" ? -12 : label === "draw" ? 12 : 0), meterY + 30);
  }
  ctx.font = "700 13px Georgia, serif";
  ctx.fillText(`handle: ${state.aim.spin > 0 ? "in-turn, curls down" : "out-turn, curls up"}  (Q / E)`,
    cx, meterY + 52);
  // Sweep stamina.
  ctx.textAlign = "left"; ctx.fillStyle = "#a9d4e8"; ctx.font = "700 12px Georgia, serif";
  ctx.fillText("SWEEP STAMINA  (hold Space)", meterX, PANEL.y + 402);
  ctx.fillStyle = "rgba(255,255,255,.14)";
  roundRect(ctx, meterX, PANEL.y + 410, meterW, 11, 6); ctx.fill();
  ctx.fillStyle = state.stamina > 0.3 ? "#54ffc4" : "#ef476f";
  roundRect(ctx, meterX, PANEL.y + 410, Math.max(10, meterW * state.stamina), 11, 6); ctx.fill();
  for (const button of BUTTONS) drawButton(ctx, state, button);
}

function drawButton(ctx, state, button) {
  const active =
    (button.id === state.aim.preset) ||
    (button.id === "deliver" && state.phase === "aim");
  ctx.fillStyle = active ? "#c81f3d" : "rgba(255,255,255,.12)";
  roundRect(ctx, button.x, button.y, button.w, button.h, 8); ctx.fill();
  ctx.strokeStyle = "rgba(159,232,255,.4)"; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = "#f2faff";
  ctx.font = button.id === "deliver" ? "900 16px Georgia, serif" : "700 12.5px Georgia, serif";
  ctx.textAlign = "center";
  let label = button.label;
  if (button.id === "difficulty") label = `Rivals: ${state.difficultyLabel}`;
  if (button.id === "sound") label = `Sound: ${state.soundOn ? "on" : "off"}`;
  if (button.id === "deliver" && state.phase !== "aim") label = state.phase === "slide" ? "SWEEPING…" : "DELIVER";
  ctx.fillText(label, button.x + button.w / 2, button.y + button.h / 2 + 4.5);
}

function wrapText(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = String(text).split(" ");
  let line = "";
  let yy = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxWidth && line) {
      ctx.fillText(line, cx, yy);
      yy += lineHeight;
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) ctx.fillText(line, cx, yy);
}

function drawOverlay(ctx, state) {
  if (state.phase === "title") {
    ctx.fillStyle = "rgba(5,18,30,.62)";
    roundRect(ctx, 250, 196, 560, 330, 20); ctx.fill();
    ctx.strokeStyle = "rgba(255,227,163,.65)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe3a3"; ctx.font = "900 44px Georgia, serif";
    ctx.fillText("Northlight", 530, 262);
    ctx.fillText("Curling Club", 530, 310);
    ctx.fillStyle = "#eaf7ff"; ctx.font = "17px Georgia, serif";
    wrapText(ctx, "Four ends against the teal rink. Aim with the mouse, set the weight, choose your handle — then sweep the stone home. Closest stone scores; the hammer throws last.", 530, 348, 480, 23);
    ctx.fillStyle = "#54ffc4"; ctx.font = "900 21px Georgia, serif";
    ctx.fillText("Click or press Space to take the ice", 530, 478);
  }
  if (state.phase === "endSummary" || state.phase === "matchEnd") {
    ctx.fillStyle = "rgba(5,18,30,.68)";
    roundRect(ctx, 196, 222, 452, 204, 18); ctx.fill();
    ctx.strokeStyle = "rgba(255,227,163,.65)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe3a3"; ctx.font = "900 32px Georgia, serif";
    ctx.fillText(state.summaryTitle, 422, 282);
    ctx.fillStyle = "#eaf7ff"; ctx.font = "17px Georgia, serif";
    wrapText(ctx, state.summaryText, 422, 318, 392, 23);
    ctx.fillStyle = "#54ffc4"; ctx.font = "900 18px Georgia, serif";
    ctx.fillText(state.phase === "matchEnd" ? "Space: rematch" : "Space: next end", 422, 402);
  }
}

function drawFooter(ctx, state) {
  ctx.textAlign = "left";
  ctx.fillStyle = "#cfe9f7";
  ctx.font = "14.5px Georgia, serif";
  ctx.fillText(state.message, 62, 662);
  ctx.fillStyle = "#7fa8c0";
  ctx.font = "13px Georgia, serif";
  ctx.fillText("Mouse aim · wheel/W/S weight · Q/E handle · 1/2/3 guard/draw/hit · Space deliver, then hold to sweep · F fast-forward · N sound", 62, 690);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffe3a3";
  ctx.font = "700 14px Georgia, serif";
  ctx.fillText(`Crimson ${state.totals.red} — ${state.totals.teal} Teal`, 1012, 662);
}

export function drawGame(ctx, state) {
  drawBackdrop(ctx, state);
  drawSheet(ctx);
  drawBrushTrail(ctx, state);
  drawAim(ctx, state);
  const sorted = [...state.stones].filter((s) => !s.out)
    .sort((a, b) => houseDistance(b) - houseDistance(a));
  for (const stone of sorted) drawStone(ctx, stone, state);
  drawPeople(ctx, state);
  // Impact sparkles.
  for (const p of state.particles) {
    ctx.fillStyle = `rgba(255,240,200,${p.a})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  drawPanel(ctx, state);
  drawFooter(ctx, state);
  drawOverlay(ctx, state);
}
