// Match core: the clock, phases (kickoff / play / goal / golden-goal overtime /
// full-time), the score, and the wiring between input, AI and physics.
// One match object holds everything a screen needs to draw.
import { MATCH_SECONDS, OT_SECONDS, TEAMS } from './config.js';
import { makePlayers, resetPositions, nearestOutfield, stepBall, checkPossession, checkGoalLine, applySave, tryPass, tryShoot, steerPlayer, topSpeed } from './match-physics.js';
import { aiDecide } from './match-ai.js';
import { ACTION_SHOOT, ACTION_PASS } from './input.js';
import { clamp } from './random.js';

export function createMatch(home, away, career, rng, opts = {}) {
  const m = {
    home, away, career, rng,
    autoplay: !!opts.autoplay,
    players: makePlayers(home, away),
    ball: { x: 0, y: 0, vx: 0, vy: 0, z: 0, vz: 0 },
    carrier: null, possession: null, kickoffTeam: 0,
    score: [0, 0],
    clock: 0, // seconds of regulation played
    otClock: 0, ot: false, otPlayed: false,
    phase: 'kickoff', phaseT: 0.9,
    controlled: 0, controlT: 0, concededTeam: 1,
    stats: { shots: [0, 0], passes: [0, 0] },
    banner: null, // {text, sub, t}
    crowd: 0, // 0..1 excitement, decays
    lastEvent: '',
    over: false, outcome: null,
  };
  resetPositions(m, 0);
  return m;
}

export function displayClock(m) {
  if (m.ot) return `90+${Math.floor(m.otClock)}'`;
  return `${Math.floor(m.clock / MATCH_SECONDS * 90)}'`;
}

function startKickoff(m, team) {
  resetPositions(m, team);
  m.phase = 'kickoff'; m.phaseT = 0.9;
  m.banner = null;
}

function onGoal(m, side) {
  const team = side === 'home' ? 0 : 1;
  m.score[team]++;
  m.crowd = 1;
  const scorer = m.players[m.carrier ?? 0];
  m.banner = { text: 'GOOOL!', sub: `${TEAMS[team === 0 ? m.home : m.away].name} ${m.score[0]} - ${m.score[1]}`, t: 2.6 };
  m.lastEvent = `Goal ${TEAMS[team === 0 ? m.home : m.away].short}`;
  m.concededTeam = 1 - team; // the team that conceded kicks off again
  m.phase = 'goal'; m.phaseT = 2.6;
  if (m.ot) { // golden goal ends it on the spot
    m.phase = 'fulltime'; m.phaseT = 0; m.over = true;
    m.outcome = m.score[0] > m.score[1] ? 'win' : m.score[0] < m.score[1] ? 'loss' : 'draw';
  }
}

function endMatch(m) {
  m.phase = 'fulltime'; m.over = true;
  m.outcome = m.score[0] > m.score[1] ? 'win' : m.score[0] < m.score[1] ? 'loss' : 'draw';
}

// Drive the human-controlled player from the held keys.
function driveControlled(m, input, dt) {
  const p = m.players[m.controlled];
  if (!p || p.role === 'GK') return;
  const dir = input.direction();
  const up = m.career ? m.career.upgrades.stamina : 0;
  const wantSprint = input.sprinting() && p.stamina > 12;
  const speed = topSpeed(m, p) * (wantSprint ? 1.42 : 1);
  if (dir.x !== 0 || dir.y !== 0) {
    const len = Math.hypot(dir.x, dir.y);
    steerPlayer(m, p, p.x + dir.x / len * 100, p.y + dir.y / len * 100, dt, speed);
    if (wantSprint) p.stamina = clamp(p.stamina - 26 * dt, 0, 100 + 20 * up);
    else p.stamina = clamp(p.stamina + 15 * dt, 0, 100 + 20 * up);
  } else {
    p.stamina = clamp(p.stamina + 15 * dt, 0, 100 + 20 * up);
    p.vx *= 0.82; p.vy *= 0.82;
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
}

export function stepMatch(m, dt, input, sound, actions = 0) {
  if (m.phase === 'fulltime') return;
  m.crowd = Math.max(0, m.crowd - dt * 0.25);
  if (m.banner) { m.banner.t -= dt; if (m.banner.t <= 0) m.banner = null; }
  if (m.phase === 'kickoff') {
    m.phaseT -= dt;
    if (m.phaseT <= 0) m.phase = 'play';
    return;
  }
  if (m.phase === 'goal') {
    m.phaseT -= dt;
    stepBall(m, dt);
    if (m.phaseT <= 0) startKickoff(m, m.concededTeam);
    return;
  }
  // phase === 'play'
  if (m.ot) m.otClock += dt; else m.clock += dt;
  // Re-pick the controlled player when the ball changes hands.
  m.controlT -= dt;
  if (m.controlT <= 0) {
    m.controlled = nearestOutfield(m, 0);
    m.controlT = 0.4;
  }
  if (!m.autoplay) driveControlled(m, input, dt);
  aiDecide(m, dt, m.controlled, m.autoplay);
  if (actions & ACTION_SHOOT) { if (tryShoot(m, m.controlled)) sound.kick(); }
  if (actions & ACTION_PASS) { if (tryPass(m, m.controlled)) sound.pass(); }
  stepBall(m, dt);
  checkPossession(m);
  const goal = checkGoalLine(m);
  if (goal === 'save') { applySave(m); m.crowd = Math.max(m.crowd, 0.6); }
  else if (goal) { onGoal(m, goal); sound.goal(); sound.whistle(false); return; }
  // End of regulation: a draw goes to golden-goal overtime; otherwise done.
  const limit = m.ot ? OT_SECONDS : MATCH_SECONDS;
  const elapsed = m.ot ? m.otClock : m.clock;
  if (elapsed >= limit) {
    if (!m.ot && !m.otPlayed && m.score[0] === m.score[1]) {
      m.ot = true; m.otPlayed = true; m.otClock = 0;
      m.banner = { text: 'GOLDEN GOAL', sub: 'Gol berikutnya memenangkan laga!', t: 2.6 };
      startKickoff(m, 0);
      sound.whistle(false);
    } else {
      endMatch(m);
      sound.whistle(true);
    }
  }
}
