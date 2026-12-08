// Staged screenshot scenes (?shot=...&seed=1). Each builds a real game state
// with the seeded RNG and draws one frame — never a composited image.
import { createCareer, applyMatchResult, nextFixture } from './career.js';
import { createMatch } from './match-core.js';
import { createRandom } from './random.js';
import { PITCH } from './config.js';
import { drawMatch } from './match-render.js';
import { drawLeague, drawChampions } from './screens.js';

function stagedCareer(seed, played) {
  const career = createCareer(seed);
  const rng = createRandom(seed);
  const scores = [[2, 1], [1, 1], [3, 0]];
  for (let i = 0; i < played; i++) {
    const fx = nextFixture(career);
    if (!fx) break;
    const homeFirst = fx.home === 0;
    const s = scores[i % scores.length];
    const hg = homeFirst ? s[0] : s[1];
    const ag = homeFirst ? s[1] : s[0];
    applyMatchResult(career, fx, hg, ag, rng);
  }
  return career;
}

function stagedMatch(seed, career, score, clock, banner) {
  const fx = nextFixture(career);
  const rng = createRandom(seed);
  const m = createMatch(fx.home, fx.away, career, rng, { autoplay: true });
  m.score = score;
  m.clock = clock;
  m.phase = 'play';
  if (banner) m.banner = banner;
  // Stage a live attack: the home forward carries the ball toward goal,
  // a defender closes in, the keeper sets. Everyone is mid-stride.
  const fw = m.players[4];
  fw.x = PITCH.x + PITCH.w * 0.82; fw.y = PITCH.y + PITCH.h * 0.42;
  fw.fx = 1; fw.fy = -0.2;
  m.carrier = 4;
  m.ball.x = fw.x + 20; m.ball.y = fw.y - 4;
  const df = m.players[6];
  df.x = fw.x + 60; df.y = fw.y + 40;
  const mf = m.players[3];
  mf.x = fw.x - 190; mf.y = fw.y + 120;
  const gk = m.players[5];
  gk.x = PITCH.x + PITCH.w - 30; gk.y = PITCH.y + PITCH.h * 0.46;
  m.crowd = banner ? 1 : 0.45;
  m.controlled = 4; // the ring sits on the ball-carrier, #9, in the shot
  return m;
}

export function runShot(ctx, name, seed) {
  const career = stagedCareer(seed, name === 'table' || name === 'champions' ? 3 : 2);
  if (name === 'table') {
    drawLeague(ctx, career, nextFixture(career));
  } else if (name === 'champions') {
    const c = stagedCareer(seed, 4);
    // Finish the season top of the table for the trophy scene.
    c.finished = true; c.champion = true;
    drawChampions(ctx, c, 1.2);
  } else if (name === 'goal') {
    const m = stagedMatch(seed, career, [3, 1], 104, { text: 'GOOOL!', sub: 'NUSANTARA STARS 3 - 1', t: 99 });
    m.ball.x = PITCH.x + PITCH.w - 8; m.ball.y = PITCH.y + PITCH.h / 2;
    m.carrier = null;
    drawMatch(ctx, m, career, 1.2);
  } else { // 'play' — the cover: live play, scoreboard, ball, action
    const m = stagedMatch(seed, career, [2, 1], 89.3, null);
    drawMatch(ctx, m, career, 1.2);
  }
  window.__shotReady = true;
}
