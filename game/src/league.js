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

// Round robin for 5 teams: all 10 pairs dealt greedily into 5 rounds of
// 2 matches + 1 bye, so every pair meets exactly once and no team plays twice
// in a round.
export function buildRounds() {
  const pairs = [];
  for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) pairs.push([a, b]);
  const rounds = Array.from({ length: 5 }, () => ({ matches: [], bye: -1 }));
  for (const [a, b] of pairs) {
    const round = rounds.find((r) => !r.matches.flat().includes(a) && !r.matches.flat().includes(b));
    round.matches.push([a, b]);
  }
  for (const r of rounds) {
    r.bye = [0, 1, 2, 3, 4].find((t) => !r.matches.flat().includes(t));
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
