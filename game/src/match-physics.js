// Ball and body physics: movement, dribbling, passing, shooting, tackling,
// keeper saves, and the goal-line decision. No AI choices live here — only
// what happens once a choice is made.
import { PITCH, GOAL, TUNE, FORMATION, NUMBERS } from './config.js';
import { clamp, dist } from './random.js';

export function makePlayers(home, away) {
  const players = [];
  for (let t = 0; t < 2; t++) {
    for (let i = 0; i < 5; i++) {
      players.push({
        team: t, role: FORMATION[i].role, num: NUMBERS[i],
        x: 0, y: 0, vx: 0, vy: 0, fx: 1, fy: 0,
        stamina: TUNE.staminaMax, tackleCd: 0, passLock: 0,
      });
    }
  }
  return players;
}

export function resetPositions(m, kickoffTeam) {
  for (const p of m.players) {
    const f = FORMATION[m.players.indexOf(p) % 5];
    const homeSide = p.team === 0;
    const fx = homeSide ? f.x : 1 - f.x;
    p.x = PITCH.x + fx * PITCH.w;
    p.y = PITCH.y + f.y * PITCH.h;
    p.vx = 0; p.vy = 0;
    p.fx = homeSide ? 1 : -1; p.fy = 0;
  }
  m.ball.x = PITCH.x + PITCH.w / 2;
  m.ball.y = PITCH.y + PITCH.h / 2;
  m.ball.vx = 0; m.ball.vy = 0; m.ball.z = 0; m.ball.vz = 0;
  m.carrier = null;
  m.kickoffTeam = kickoffTeam;
  m.controlled = nearestOutfield(m, 0);
}

export function nearestOutfield(m, team) {
  let best = -1; let bd = Infinity;
  for (let i = 0; i < m.players.length; i++) {
    const p = m.players[i];
    if (p.team !== team || p.role === 'GK') continue;
    const d = dist(p.x, p.y, m.ball.x, m.ball.y);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

function topSpeed(m, p) {
  const up = m.career ? m.career.upgrades : { speed: 0, stamina: 0 };
  let base = p.role === 'GK' ? TUNE.keeperSpeed : TUNE.aiSpeed;
  if (p.team === 0) {
    base = TUNE.runSpeed * (1 + 0.06 * up.speed);
    if (m.career) base *= (0.86 + m.career.morale / 220);
  }
  return base;
}

// Steer a player toward (tx,ty) at up to `speed`; returns nothing.
export function steerPlayer(m, p, tx, ty, dt, speed) {
  const dx = tx - p.x; const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.8; p.vy *= 0.8; return; }
  const want = Math.min(speed, d * 4);
  p.vx += (dx / d * want - p.vx) * Math.min(1, TUNE.accel * dt / want);
  p.vy += (dy / d * want - p.vy) * Math.min(1, TUNE.accel * dt / want);
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > speed) { p.vx *= speed / sp; p.vy *= speed / sp; }
  if (sp > 20) { p.fx = p.vx / sp; p.fy = p.vy / sp; }
  p.x = clamp(p.x + p.vx * dt, PITCH.x - 6, PITCH.x + PITCH.w + 6);
  p.y = clamp(p.y + p.vy * dt, PITCH.y - 6, PITCH.y + PITCH.h + 6);
}

// The carrier dribbles: the ball rides just ahead of their feet.
export function dribbleBall(m, dt) {
  const c = m.carrier;
  if (c == null) return;
  const p = m.players[c];
  m.ball.x = p.x + p.fx * TUNE.dribbleOffset;
  m.ball.y = p.y + p.fy * TUNE.dribbleOffset;
  m.ball.vx = p.vx; m.ball.vy = p.vy;
  m.ball.z = Math.max(0, m.ball.z - 60 * dt);
}

// A loose ball rolls with friction and bounces off the walls — except through
// a goal mouth, where the goal-line decision runs instead.
export function stepBall(m, dt) {
  const b = m.ball;
  if (m.carrier != null) { dribbleBall(m, dt); return; }
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.z += b.vz * dt;
  if (b.z > 0) b.vz -= 260 * dt;
  if (b.z < 0) { b.z = 0; b.vz = 0; }
  const damp = Math.exp(-TUNE.ballFriction * dt);
  b.vx *= damp; b.vy *= damp;
  if (Math.hypot(b.vx, b.vy) < 8) { b.vx = 0; b.vy = 0; }
  if (b.y < PITCH.y + 8) { b.y = PITCH.y + 8; b.vy = Math.abs(b.vy) * 0.7; }
  if (b.y > PITCH.y + PITCH.h - 8) { b.y = PITCH.y + PITCH.h - 8; b.vy = -Math.abs(b.vy) * 0.7; }
  const inMouth = b.y > GOAL.y0 && b.y < GOAL.y1;
  if (b.x < PITCH.x + 8 && !inMouth) { b.x = PITCH.x + 8; b.vx = Math.abs(b.vx) * 0.7; }
  if (b.x > PITCH.x + PITCH.w - 8 && !inMouth) { b.x = PITCH.x + PITCH.w - 8; b.vx = -Math.abs(b.vx) * 0.7; }
}

// Whoever gets close enough to a loose ball first takes it.
export function checkPossession(m) {
  if (m.carrier != null) return;
  const b = m.ball;
  if (Math.hypot(b.vx, b.vy) > 560) return; // too hot to trap
  let best = -1; let bd = Infinity;
  for (let i = 0; i < m.players.length; i++) {
    const p = m.players[i];
    if (p.passLock > 0) continue;
    const d = dist(p.x, p.y, b.x, b.y);
    if (d < bd) { bd = d; best = i; }
  }
  if (best >= 0 && bd < TUNE.controlRadius) {
    m.carrier = best;
    m.ball.vx = 0; m.ball.vy = 0; m.ball.z = 0; m.ball.vz = 0;
    m.possession = m.players[best].team;
  }
}

// Goal-line decision. Returns 'home' | 'away' | 'save' | null.
export function checkGoalLine(m) {
  const b = m.ball;
  if (m.carrier != null) return null;
  const inMouth = b.y > GOAL.y0 && b.y < GOAL.y1;
  if (!inMouth) return null;
  let side = null;
  if (b.x <= PITCH.x) side = 'away'; // ball in the home (left) goal: away scores
  else if (b.x >= PITCH.x + PITCH.w) side = 'home';
  if (!side) return null;
  const gkTeam = side === 'home' ? 1 : 0;
  const gk = m.players.find((p) => p.team === gkTeam && p.role === 'GK');
  const gkDist = gk ? dist(gk.x, gk.y, b.x, b.y) : Infinity;
  // A rising shot (z high) beats the keeper; a tame one inside reach is saved.
  if (gkDist < TUNE.goalieReach && b.z < 46) return 'save';
  return side;
}

export function applySave(m) {
  const b = m.ball;
  b.vx = (b.x < PITCH.x + PITCH.w / 2 ? 1 : -1) * 260;
  b.vy = (m.rng() - 0.5) * 320;
  b.x = b.x < PITCH.x + PITCH.w / 2 ? PITCH.x + 26 : PITCH.x + PITCH.w - 26;
  b.vz = 120;
  m.carrier = null;
}

// Pass to the best teammate: in the passer's facing direction when possible.
export function tryPass(m, passerIdx) {
  const p = m.players[passerIdx];
  if (m.carrier !== passerIdx) return false;
  let best = -1; let bs = -Infinity;
  for (let i = 0; i < m.players.length; i++) {
    const q = m.players[i];
    if (q.team !== p.team || i === passerIdx || q.role === 'GK') continue;
    const dx = q.x - p.x; const dy = q.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 30 || d > 620) continue;
    const align = (dx * p.fx + dy * p.fy) / d; // 1 = straight ahead
    const score = align * 2 - d / 400;
    if (score > bs) { bs = score; best = i; }
  }
  if (best < 0) return false;
  const q = m.players[best];
  const dx = q.x - p.x; const dy = q.y - p.y;
  const d = Math.hypot(dx, dy);
  m.ball.vx = dx / d * TUNE.passSpeed;
  m.ball.vy = dy / d * TUNE.passSpeed;
  m.ball.vz = 0;
  m.carrier = null;
  m.possession = p.team;
  p.passLock = 0.3;
  m.stats.passes[p.team]++;
  return true;
}

// Shoot at the opposing goal. Aim error shrinks with the shot upgrade;
// power grows with it. The ball rises (vz) so a good strike beats the keeper.
export function tryShoot(m, shooterIdx) {
  const p = m.players[shooterIdx];
  if (m.carrier !== shooterIdx) return false;
  const up = m.career ? m.career.upgrades.shot : 0;
  const attackRight = p.team === 0;
  const gx = attackRight ? PITCH.x + PITCH.w : PITCH.x;
  const aimY = (GOAL.y0 + GOAL.y1) / 2 + (m.rng() - 0.5) * (150 - 18 * up);
  const dx = gx - p.x; const dy = aimY - p.y;
  const d = Math.hypot(dx, dy);
  const power = Math.min(TUNE.shotPower * (1 + 0.1 * up), TUNE.ballMaxSpeed);
  m.ball.vx = dx / d * power;
  m.ball.vy = dy / d * power;
  m.ball.vz = 90 + 40 * m.rng() + 18 * up;
  m.carrier = null;
  m.possession = p.team;
  p.passLock = 0.3;
  m.stats.shots[p.team]++;
  return true;
}

// A defender close to the carrier tries a tackle: steal, or poke the ball loose.
export function tryTackle(m, defIdx) {
  const d = m.players[defIdx];
  if (m.carrier == null || d.tackleCd > 0) return false;
  const c = m.players[m.carrier];
  if (c.team === d.team) return false;
  if (dist(d.x, d.y, c.x, c.y) > TUNE.tackleRadius + 6) return false;
  d.tackleCd = TUNE.tackleCooldown;
  if (m.rng() < 0.45) {
    m.carrier = defIdx;
    m.possession = d.team;
    return true;
  }
  const a = m.rng() * Math.PI * 2;
  m.ball.vx = Math.cos(a) * 200;
  m.ball.vy = Math.sin(a) * 200;
  m.carrier = null;
  return true;
}

export { topSpeed };
