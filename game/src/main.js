// Road to Glory: Full Season — entry point and screen state machine.
// title -> league table -> match -> full-time -> (league | champions).
import { W, H, STEP } from './config.js';
import { createRandom } from './random.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE } from './input.js';
import { createSound } from './sound.js';
import { createCareer, nextFixture, applyMatchResult, buyUpgrade, UPGRADES } from './career.js';
import { createMatch, stepMatch } from './match-core.js';
import { drawMatch } from './match-render.js';
import { drawTitle, drawLeague, drawUpgrade, drawFulltime, drawChampions } from './screens.js';
import { runShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');
const autoplay = params.get('autoplay') === '1';
const speed = Math.max(1, Math.min(8, Number(params.get('speed') || 1)));

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const sound = createSound();
const status = document.getElementById('status');
function announce(msg) { status.textContent = msg; }

let career = createCareer(seed);
let screen = 'title';
let match = null;
let fixture = null;
let resultApplied = false;
let paused = false;
let titleT = 0;

function startMatch() {
  fixture = nextFixture(career);
  if (!fixture) { screen = 'champions'; return; }
  match = createMatch(fixture.home, fixture.away, career, createRandom(seed + career.matchIndex * 31), { autoplay });
  resultApplied = false;
  screen = 'match';
  announce(`Laga ${career.matchIndex + 1}. ${match.score[0]}-${match.score[1]}.`);
  sound.whistle(false);
}

function finishMatch() {
  if (resultApplied || !match || !fixture) return;
  resultApplied = true;
  applyMatchResult(career, fixture, match.score[0], match.score[1], createRandom(seed + 999 + career.matchIndex));
  screen = 'fulltime';
  announce(`Full-time ${match.score[0]}-${match.score[1]}.`);
}

function handleActions(actions, digit) {
  if (screen === 'title' && (actions & ACTION_CONFIRM)) {
    sound.click(); screen = 'league'; announce('Klasemen liga.');
  } else if (screen === 'league') {
    if (digit >= 1 && digit <= 3) {
      if (buyUpgrade(career, UPGRADES[digit - 1].key)) sound.click();
    } else if (actions & ACTION_CONFIRM) { sound.click(); startMatch(); }
  } else if (screen === 'upgrade') {
    if (digit >= 1 && digit <= 3) buyUpgrade(career, UPGRADES[digit - 1].key);
    if (actions & ACTION_CONFIRM) screen = 'league';
  } else if (screen === 'match') {
    if (actions & ACTION_PAUSE) { paused = !paused; announce(paused ? 'Jeda.' : 'Lanjut.'); }
  } else if (screen === 'fulltime' && (actions & ACTION_CONFIRM)) {
    sound.click();
    screen = career.finished ? 'champions' : 'league';
  } else if (screen === 'champions' && (actions & ACTION_CONFIRM)) {
    career = createCareer(seed + 1);
    screen = 'title';
  }
}

function step(dt, actions) {
  if (screen === 'match' && match && !paused) {
    stepMatch(match, dt, input, sound, actions);
    if (match.over) finishMatch();
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const t = now / 1000;
  const actions = input.takeActions();
  const digit = input.takeDigit();
  handleActions(actions, digit);
  // Autoplay drives the menus so a headless playtest reaches full-time alone.
  if (autoplay) {
    if (screen === 'title' && t > 0.6) screen = 'league';
    else if (screen === 'league' && t > 1.2) startMatch();
    else if (screen === 'fulltime' && t > 1.5 && !params.get('holdFulltime')) screen = career.finished ? 'champions' : 'league';
  }
  // Clear the whole canvas every frame: screens paint different regions,
  // and anything unpainted must not keep the previous screen's pixels.
  ctx.fillStyle = '#0a1a10';
  ctx.fillRect(0, 0, W, H);
  if (screen === 'title') titleT = t;
  for (let s = 0; s < speed; s++) step(STEP, s === 0 ? actions : 0);
  if (screen === 'title') drawTitle(ctx, titleT);
  else if (screen === 'league') drawLeague(ctx, career, nextFixture(career));
  else if (screen === 'upgrade') drawUpgrade(ctx, career);
  else if (screen === 'match' && match) drawMatch(ctx, match, career, t);
  else if (screen === 'fulltime' && match) drawFulltime(ctx, career, match);
  else if (screen === 'champions') drawChampions(ctx, career, t);
  window.__screen = screen;
  window.__career = career;
  window.__match = match;
  if (screen === 'champions') window.__playtestDone = true;
}

if (shot) {
  runShot(ctx, shot, seed);
} else {
  announce('Road to Glory Full Season. Tekan Spasi untuk mulai.');
  requestAnimationFrame(frame);
}
