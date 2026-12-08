// Full-season league: a 5-team round robin (circle method), a live table that
// updates after every match, and seeded simulation of the fixtures the player
// is not in. One team sits out each round (the bye).
import { TEAMS } from './config.js';
import { clamp } from './random.js';

export function createLeague(seed) {
  const rounds = buildRounds();
  const table = TEAMS.map((t) => ({
    idx: t.short, name: t.name, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0,
  }));
  return { seed, rounds, table, playedRounds: 0 };
}

// Round robin for 5 teams: circle method with a dummy 6th slot — whoever is
// paired with the dummy sits out (the bye). Every pair meets exactly once.
export function buildRounds() {
  const ring = [1, 2, 3, 4, 5]; // 5 is the dummy (bye)
  const rounds = [];
  for (let r = 0; r < 5; r++) {
    const raw = [[0, ring[0]], [ring[1], ring[4]], [ring[2], ring[3]]];
    const matches = raw.filter(([a, b]) => a !== 5 && b !== 5);
    const bye = raw.flat().find((t) => t === 5) !== undefined
      ? raw.find(([a, b]) => a === 5 || b === 5).find((t) => t !== 5)
      : -1;
    rounds.push({ matches, bye });
    ring.unshift(ring.pop());
  }
  return rounds;
}

// The player's fixture in a given round (rounds are 0-based), or null on a bye.
export function playerFixture(league, round) {
  if (round < 0 || round >= league.rounds.length) return null;
  for (const [a, b] of league.rounds[round].matches) {
    if (a === 0) return { home: 0, away: b, round };
    if (b === 0) return { home: a, away: 0, round };
  }
  return null;
}

export function recordResult(league, home, away, hg, ag) {
  const h = league.table[home];
  const a = league.table[away];
  h.p++; a.p++;
  h.gf += hg; h.ga += ag;
  a.gf += ag; a.ga += hg;
  if (hg > ag) { h.w++; a.l++; h.pts += 3; }
  else if (hg < ag) { a.w++; h.l++; a.pts += 3; }
  else { h.d++; a.d++; h.pts++; a.pts++; }
}

// Simulate one non-player fixture with a seeded RNG: stronger attack wins
// more often, but any team can nick a goal. Returns [homeGoals, awayGoals].
export function simulateMatch(rng, home, away) {
  const ha = TEAMS[home].attack;
  const aa = TEAMS[away].attack;
  const expH = 1.35 + (ha - aa) / 22;
  const expA = 1.15 + (aa - ha) / 22;
  const goals = (exp) => {
    let g = 0;
    let p = exp;
    while (p > 0) { if (rng() < clamp(p, 0, 0.85)) g++; p -= 1; }
    return Math.min(g, 5);
  };
  return [goals(expH), goals(expA)];
}

// Play every fixture of a round except the player's, then mark the round done.
export function simulateRound(league, round, rng, skipPair) {
  for (const [a, b] of league.rounds[round].matches) {
    if (skipPair && ((a === skipPair[0] && b === skipPair[1]) || (a === skipPair[1] && b === skipPair[0]))) continue;
    const [hg, ag] = simulateMatch(rng, a, b);
    recordResult(league, a, b, hg, ag);
  }
  league.playedRounds = Math.max(league.playedRounds, round + 1);
}

// Table sorted by points, then goal difference, then goals for.
export function standings(league) {
  return [...league.table].sort((x, y) =>
    y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf);
}

export function teamPosition(league, short) {
  return standings(league).findIndex((t) => t.idx === short) + 1;
}
