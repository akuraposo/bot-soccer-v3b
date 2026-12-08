// Match AI: what every player without the ball (and the carrier, when the
// human is not driving) decides to do — chase, hold shape, dribble, pass,
// shoot, or guard the goal. The same brain drives the human team's autopilot.
import { PITCH, GOAL, TUNE, TEAMS } from './config.js';
import { steerPlayer, tryPass, tryShoot, tryTackle, topSpeed } from './match-physics.js';
import { clamp, dist } from './random.js';

function goalX(team) { return team === 0 ? PITCH.x + PITCH.w : PITCH.x; }
function ownGoalX(team) { return team === 0 ? PITCH.x : PITCH.x + PITCH.w; }

// Where a player stands when their team does not have the ball: their
// formation spot, dragged toward the ball so the shape stays compact.
function shapeSpot(m, p) {
  const idx = m.players.indexOf(p) % 5;
  const f = [0.05, 0.26, 0.26, 0.48, 0.68][idx];
  const fy = [0.5, 0.26, 0.74, 0.5, 0.5][idx];
  const homeSide = p.team === 0;
  const fx = homeSide ? f : 1 - f;
  const sx = PITCH.x + fx * PITCH.w;
  const sy = PITCH.y + fy * PITCH.h;
  const pull = 0.35;
  return { x: sx + (m.ball.x - sx) * pull * 0.55, y: sy + (m.ball.y - sy) * pull };
}

function driveCarrier(m, p, dt) {
  const gx = goalX(p.team);
  const gy = (GOAL.y0 + GOAL.y1) / 2;
  const dGoal = dist(p.x, p.y, gx, gy);
  const pressured = m.players.some((q) => q.team !== p.team &&
    dist(q.x, q.y, p.x, p.y) < 46);
  // Shoot when close; pass when pressed; otherwise carry it forward.
  if (dGoal < TUNE.shotRange && m.rng() < 0.028) { tryShoot(m, m.players.indexOf(p)); return; }
  if (pressured && m.rng() < 0.06) { tryPass(m, m.players.indexOf(p)); return; }
  // Dribble toward goal, drifting to the open side of the pitch.
  const lane = p.y < PITCH.y + PITCH.h / 2 ? 0.72 : 0.28;
  const tx = gx + (p.team === 0 ? -70 : 70);
  const ty = PITCH.y + PITCH.h * lane * 0.5 + (gy - (PITCH.y + PITCH.h * lane * 0.5)) * 0.25;
  steerPlayer(m, p, tx, ty, dt, topSpeed(m, p) * 0.92);
}

function driveKeeper(m, p, dt) {
  const gx = ownGoalX(p.team) + (p.team === 0 ? 26 : -26);
  const ty = clamp(m.ball.y, GOAL.y0 - 26, GOAL.y1 + 26);
  const tx = gx + (m.ball.x - gx) * 0.04;
  steerPlayer(m, p, tx, ty, dt, TUNE.keeperSpeed);
  // Dive at a fast ball heading for the goal.
  const b = m.ball;
  if (m.carrier == null && Math.hypot(b.vx, b.vy) > 300) {
    const headingHome = p.team === 0 ? b.vx < 0 : b.vx > 0;
    if (headingHome && dist(p.x, p.y, b.x, b.y) < 190) {
      steerPlayer(m, p, b.x, b.y, dt, TUNE.keeperSpeed * 1.25);
    }
  }
}

function driveChaser(m, p, dt) {
  steerPlayer(m, p, m.ball.x, m.ball.y, dt, topSpeed(m, p));
  tryTackle(m, m.players.indexOf(p));
}

export function aiDecide(m, dt, controlledIdx, autopilot) {
  const carrier = m.carrier;
  const carrierTeam = carrier == null ? null : m.players[carrier].team;
  // Nearest outfield player per team to the ball, for the chase.
  const chaser = [null, null];
  for (let t = 0; t < 2; t++) {
    let bd = Infinity;
    for (let i = 0; i < m.players.length; i++) {
      const p = m.players[i];
      if (p.team !== t || p.role === 'GK') continue;
      const d = dist(p.x, p.y, m.ball.x, m.ball.y);
      if (d < bd) { bd = d; chaser[t] = i; }
    }
  }
  for (let i = 0; i < m.players.length; i++) {
    const p = m.players[i];
    if (p.tackleCd > 0) p.tackleCd -= dt;
    if (p.passLock > 0) p.passLock -= dt;
    // Stamina: sprinting drains, standing still refills (morale helps the home side).
    const up = m.career ? m.career.upgrades.stamina : 0;
    const regen = TUNE.staminaRegen * (1 + 0.15 * up) * (p.team === 0 && m.career ? 0.86 + m.career.morale / 220 : 1);
    if (i !== controlledIdx || autopilot) p.stamina = clamp(p.stamina + regen * dt, 0, TUNE.staminaMax + 20 * up);
    if (p.role === 'GK') { driveKeeper(m, p, dt); continue; }
    if (i === controlledIdx && !autopilot) continue; // human drives this one
    if (carrier === i) { driveCarrier(m, p, dt); continue; }
    if (carrierTeam !== p.team && chaser[p.team] === i) { driveChaser(m, p, dt); continue; }
    if (carrierTeam === p.team) {
      // Support run: push upfield of the ball, keep width.
      const dir = p.team === 0 ? 1 : -1;
      const spot = shapeSpot(m, p);
      steerPlayer(m, p, spot.x + dir * 60, spot.y, dt, topSpeed(m, p) * 0.85);
      continue;
    }
    const spot = shapeSpot(m, p);
    steerPlayer(m, p, spot.x, spot.y, dt, topSpeed(m, p) * 0.9);
  }
}

// How sharp the away side plays: better attack ratings press harder.
export function awaySharpness(m) {
  const atk = TEAMS[m.away].attack;
  return 0.92 + atk / 400;
}
