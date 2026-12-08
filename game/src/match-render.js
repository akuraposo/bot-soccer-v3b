// Match rendering: the pitch, the crowd, the players, the ball, the HUD
// (scoreboard + clock + morale + stamina) and the goal banner. Everything is
// drawn with canvas paths — no image assets, no network.
import { W, PITCH, GOAL, TEAMS, PALETTE, FONT, FONT_DISPLAY } from './config.js';
import { displayClock } from './match-core.js';
import { clamp } from './random.js';

export function drawCrowd(ctx, t, excite) {
  ctx.fillStyle = PALETTE.stand;
  ctx.fillRect(0, 0, W, PITCH.y - 14);
  ctx.fillRect(0, PITCH.y + PITCH.h + 14, W, 720 - (PITCH.y + PITCH.h) - 14);
  const jump = excite * 7;
  for (let i = 0; i < 260; i++) {
    const x = 14 + (i * 97) % (W - 28);
    const top = i % 2 === 0;
    const y = top ? 34 + ((i * 37) % 40) : PITCH.y + PITCH.h + 34 + ((i * 41) % 26);
    const bob = Math.sin(t * 6 + i * 1.7) * jump * (0.4 + ((i * 13) % 10) / 14);
    ctx.fillStyle = ['#ffd166', '#ef476f', '#8ecae6', '#f8f9fa', '#06d6a0'][(i * 7) % 5];
    ctx.beginPath();
    ctx.arc(x, y - bob, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  // Mow stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? PALETTE.pitchA : PALETTE.pitchB;
    ctx.fillRect(x + i * w / 10, y, w / 10, h);
  }
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 74, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 5, 0, Math.PI * 2); ctx.fillStyle = PALETTE.line; ctx.fill();
  // Penalty + six-yard boxes, both ends.
  for (const s of [0, 1]) {
    const gx = s === 0 ? x : x + w;
    const dir = s === 0 ? 1 : -1;
    ctx.strokeRect(s === 0 ? x : x + w - 150, y + h / 2 - 150, 150, 300);
    ctx.strokeRect(s === 0 ? x : x + w - 62, y + h / 2 - 88, 62, 176);
    ctx.beginPath(); ctx.arc(gx + dir * 108, y + h / 2, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Goals: white posts + net hatch.
  for (const s of [0, 1]) {
    const gx = s === 0 ? x - GOAL.depth : x + w;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(gx, GOAL.y0, GOAL.depth, GOAL.y1 - GOAL.y0);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
    ctx.strokeRect(gx, GOAL.y0, GOAL.depth, GOAL.y1 - GOAL.y0);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
    for (let yy = GOAL.y0 + 14; yy < GOAL.y1; yy += 14) {
      ctx.beginPath(); ctx.moveTo(gx, yy); ctx.lineTo(gx + GOAL.depth, yy); ctx.stroke();
    }
  }
}

function drawPlayer(ctx, p, team, controlled, t) {
  const isGk = p.role === 'GK';
  const r = isGk ? 17 : 15;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + r - 2, r, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = isGk ? '#ffd166' : team.color;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Facing tick so a pass direction reads at a glance.
  ctx.strokeStyle = team.kit; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.fx * (r + 7), p.y + p.fy * (r + 7)); ctx.stroke();
  ctx.fillStyle = team.kit;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  if (controlled) {
    const pulse = 3 + Math.sin(t * 5) * 1.5;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, r + 7 + pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(p.x - 7, p.y - r - 16); ctx.lineTo(p.x + 7, p.y - r - 16); ctx.lineTo(p.x, p.y - r - 7); ctx.closePath(); ctx.fill();
  }
  if (p.stamina < 30 && p.role !== 'GK') {
    ctx.fillStyle = 'rgba(255,209,102,0.9)';
    ctx.font = `bold 11px ${FONT}`;
    ctx.fillText('!', p.x, p.y - r - 12);
  }
}

export function drawBall(ctx, b, t) {
  const r = 10 + Math.min(b.z / 14, 5);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 9, 11, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  const y = b.y - b.z * 0.55;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1d3557'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(b.x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1d3557';
  ctx.beginPath(); ctx.arc(b.x - 3, y - 3, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x + 4, y + 3, 2.4, 0, Math.PI * 2); ctx.fill();
  // Motion streak when the ball flies.
  const sp = Math.hypot(b.vx, b.vy);
  if (sp > 380) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(b.x, y);
    ctx.lineTo(b.x - b.vx / sp * 34, y - b.vy / sp * 34); ctx.stroke();
  }
}

export function drawHUD(ctx, m, career) {
  const home = TEAMS[m.home]; const away = TEAMS[m.away];
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, 0, W, 88);
  ctx.fillStyle = PALETTE.hudEdge;
  ctx.fillRect(0, 88, W, 4);
  // Scoreboard.
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = `900 30px ${FONT_DISPLAY}`;
  ctx.fillStyle = home.color;
  ctx.fillText(home.short, 28, 34);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${m.score[0]}  -  ${m.score[1]}`, 150, 34);
  ctx.fillStyle = away.color;
  ctx.fillText(away.short, 290, 34);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 30px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText(displayClock(m), 640, 34);
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(m.ot ? 'GOLDEN GOAL' : `LAGA ${career ? career.matchIndex + 1 : 1}/4  ·  MUSIM PENUH`, 640, 64);
  // Morale + stamina bars, right side.
  const p = m.players[m.controlled];
  ctx.textAlign = 'right';
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  if (career) ctx.fillText(`MORAL ${career.morale}`, 1010, 26);
  ctx.fillText('STAMINA', 1010, 58);
  ctx.fillStyle = '#24382c';
  if (career) ctx.fillRect(1024, 14, 180, 16);
  ctx.fillRect(1024, 46, 180, 16);
  if (career) {
    ctx.fillStyle = career.morale >= 60 ? '#06d6a0' : career.morale >= 40 ? '#ffd166' : '#ef476f';
    ctx.fillRect(1024, 14, 180 * clamp(career.morale / 100, 0, 1), 16);
  }
  const st = p ? clamp(p.stamina / 120, 0, 1) : 1;
  ctx.fillStyle = st > 0.35 ? '#4cc9f0' : '#ef476f';
  ctx.fillRect(1024, 46, 180 * st, 16);
  // Controls hint.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `13px ${FONT}`;
  ctx.fillText('WASD gerak · X umpan · Spasi/J tembak · Shift sprint · P jeda', 28, 70);
}

export function drawBanner(ctx, m) {
  if (!m.banner) return;
  const b = m.banner;
  ctx.save();
  ctx.globalAlpha = clamp(b.t, 0, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 250, W, 150);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 84px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(b.text, W / 2, 310);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText(b.sub, W / 2, 368);
  ctx.restore();
}

export function drawMatch(ctx, m, career, t) {
  drawCrowd(ctx, t, m.crowd);
  drawPitch(ctx);
  for (let i = 0; i < m.players.length; i++) {
    drawPlayer(ctx, m.players[i], TEAMS[m.players[i].team === 0 ? m.home : m.away], i === m.controlled && m.phase === 'play', t);
  }
  drawBall(ctx, m.ball, t);
  drawHUD(ctx, m, career);
  drawBanner(ctx, m);
  if (m.phase === 'kickoff') {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 330, W, 60);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 34px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(m.ot ? 'GOLDEN GOAL — GOL BERIKUTNYA MENANG!' : 'KICK-OFF!', W / 2, 361);
  }
  if (m.phase === 'paused') {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, W, 720);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 54px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('JEDA', W / 2, 360);
  }
}
