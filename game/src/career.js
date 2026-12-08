// Career state: the season-long wrapper around the league. Morale rises and
// falls with results and nudges stamina and AI; skill points earned from
// results are spent on permanent upgrades between matches.
import { createLeague, playerFixture, recordResult, simulateRound, teamPosition } from './league.js';
import { clamp } from './random.js';

export const UPGRADES = [
  { key: 'speed', name: 'KECEPATAN', desc: '+6% lari & sprint per level', max: 5 },
  { key: 'shot', name: 'TEMBAKAN', desc: '+daya & akurasi tembakan per level', max: 5 },
  { key: 'stamina', name: 'STAMINA', desc: '+20 stamina & regen lebih cepat', max: 5 },
];

export function createCareer(seed) {
  return {
    seed,
    league: createLeague(seed),
    round: 0, // next round to play (the player's bye round is skipped over)
    matchIndex: 0, // 0..3 — the player's four league matches
    points: 0, // skill points to spend
    upgrades: { speed: 0, shot: 0, stamina: 0 },
    morale: 50, // 20..95; lifts stamina regen and team sharpness
    results: [], // {opponent, home, score:[h,a], outcome}
    champion: false,
    finished: false,
  };
}

export function nextFixture(career) {
  if (career.matchIndex >= 4) return null;
  for (let r = career.round; r < career.league.rounds.length; r++) {
    const fx = playerFixture(career.league, r);
    if (fx) return fx;
  }
  return null;
}

// Morale multiplier applied to the player's team: 0.90 at morale 20, 1.09 at 95.
export function moraleBoost(career) {
  return 0.86 + career.morale / 220;
}

// Apply a finished player match: table, morale, skill points, round sims.
export function applyMatchResult(career, fixture, homeGoals, awayGoals, rng) {
  const playerIsHome = fixture.home === 0;
  const pg = playerIsHome ? homeGoals : awayGoals;
  const og = playerIsHome ? awayGoals : homeGoals;
  const outcome = pg > og ? 'win' : pg < og ? 'loss' : 'draw';
  recordResult(career.league, fixture.home, fixture.away, homeGoals, awayGoals);
  simulateRound(career.league, fixture.round, rng, [fixture.home, fixture.away]);
  career.results.push({
    opponent: playerIsHome ? fixture.away : fixture.home,
    home: playerIsHome, score: [homeGoals, awayGoals], outcome,
  });
  if (outcome === 'win') { career.points += 3; career.morale = clamp(career.morale + 8, 20, 95); }
  else if (outcome === 'draw') { career.points += 1; career.morale = clamp(career.morale + 2, 20, 95); }
  else { career.morale = clamp(career.morale - 6, 20, 95); }
  career.matchIndex++;
  career.round = fixture.round + 1;
  if (career.matchIndex >= 4) {
    career.finished = true;
    career.champion = teamPosition(career.league, 'NUS') === 1;
  }
  return outcome;
}

export function buyUpgrade(career, key) {
  const def = UPGRADES.find((u) => u.key === key);
  if (!def || career.points < 1 || career.upgrades[key] >= def.max) return false;
  career.upgrades[key]++;
  career.points--;
  return true;
}
