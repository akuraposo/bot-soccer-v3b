// Season screens: title, league table, between-match upgrades, full-time,
// and the champions celebration. All drawn on the same canvas as the match.
import { W, H, TEAMS, PALETTE, FONT, FONT_DISPLAY } from './config.js';
import { standings } from './league.js';
import { UPGRADES } from './career.js';
import { drawCrowd, drawPitch } from './match-render.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,26,18,0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
}

function title(ctx, text, y, size, color) {
  ctx.fillStyle = color;
  ctx.font = `900 ${size}px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, W / 2, y);
}

export function drawTitle(ctx, t) {
  drawCrowd(ctx, t, 0.25);
  drawPitch(ctx);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 120, W, 400);
  title(ctx, 'ROAD TO GLORY', 205, 76, PALETTE.gold);
  title(ctx, 'FULL SEASON', 275, 40, '#ffffff');
  ctx.fillStyle = '#e8f5e9';
  ctx.font = `bold 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Musim penuh · Liga 5 tim · 4 laga · Klasemen · Moral · Upgrade · Golden Goal', W / 2, 340);
  ctx.font = `19px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Bawa Nusantara Stars juara liga. Menang = +3 poin skill. Seri di laga akhir = golden goal.', W / 2, 378);
  const blink = Math.sin(t * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 28px ${FONT_DISPLAY}`;
    ctx.fillText('TEKAN SPASI / KLIK UNTUK MULAI', W / 2, 452);
  }
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('WASD gerak · X umpan · Spasi tembak · Shift sprint', W / 2, 500);
}

export function drawTableRows(ctx, league, y0, rowH, highlight) {
  const rows = standings(league);
  ctx.textBaseline = 'middle';
  const cols = [56, 300, 560, 640, 720, 800, 880, 990, 1080];
  const heads = ['#', 'TIM', 'M', 'W', 'D', 'L', 'GM', 'GK', 'PTS'];
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';
  heads.forEach((h, i) => ctx.fillText(h, cols[i], y0));
  rows.forEach((r, i) => {
    const y = y0 + (i + 1) * rowH;
    if (r.idx === highlight) {
      ctx.fillStyle = 'rgba(255,209,102,0.18)';
      ctx.fillRect(40, y - rowH / 2 + 2, 1200, rowH - 4);
    }
    ctx.fillStyle = r.idx === highlight ? PALETTE.gold : '#ffffff';
    ctx.font = `900 20px ${FONT}`;
    const vals = [String(i + 1), r.name, String(r.p), String(r.w), String(r.d), String(r.l), String(r.gf), String(r.ga), String(r.pts)];
    vals.forEach((v, j) => ctx.fillText(v, cols[j], y));
  });
}

export function drawLeague(ctx, career, fixture) {
  ctx.fillStyle = '#0e2418';
  ctx.fillRect(0, 0, W, H);
  drawCrowd(ctx, 0, 0);
  ctx.fillStyle = 'rgba(14,36,24,0.85)';
  ctx.fillRect(0, 34, W, 78); // clear band so the crowd never crosses the title
  title(ctx, 'KLASEMEN LIGA CAKRAWALA', 76, 44, PALETTE.gold);
  panel(ctx, 40, 110, 1200, 300);
  drawTableRows(ctx, career.league, 148, 48, 'NUS');
  const opp = fixture ? TEAMS[fixture.home === 0 ? fixture.away : fixture.home] : null;
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 24px ${FONT}`;
  ctx.textAlign = 'center';
  if (opp) {
    ctx.fillText(`LAGA ${career.matchIndex + 1}/4:  NUSANTARA STARS  vs  ${opp.name.toUpperCase()}`, W / 2, 460);
    ctx.font = `19px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Moral tim: ${career.morale}  ·  Poin skill: ${career.points}  ·  Tekan 1/2/3 untuk upgrade, Spasi untuk main`, W / 2, 496);
  } else {
    ctx.fillText('MUSIM SELESAI', W / 2, 460);
  }
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('SPASI: MAIN  ·  1 KECEPATAN  ·  2 TEMBAKAN  ·  3 STAMINA', W / 2, 560);
}

export function drawUpgrade(ctx, career) {
  ctx.fillStyle = '#0e2418';
  ctx.fillRect(0, 0, W, H);
  title(ctx, 'UPGRADE SKILL', 90, 48, PALETTE.gold);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 24px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`Poin skill tersedia: ${career.points}`, W / 2, 150);
  UPGRADES.forEach((u, i) => {
    const y = 210 + i * 110;
    panel(ctx, 240, y, 800, 88);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `900 26px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}. ${u.name}`, 270, y + 32);
    ctx.fillStyle = '#ffffff';
    ctx.font = `18px ${FONT}`;
    ctx.fillText(u.desc, 270, y + 62);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `900 26px ${FONT_DISPLAY}`;
    ctx.fillText('★'.repeat(career.upgrades[u.key]) + '☆'.repeat(u.max - career.upgrades[u.key]), 1010, y + 44);
  });
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `19px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Tekan 1 / 2 / 3 untuk membeli (1 poin) · Spasi untuk lanjut ke laga', W / 2, 580);
}

export function drawFulltime(ctx, career, match) {
  ctx.fillStyle = 'rgba(8,20,13,0.94)';
  ctx.fillRect(0, 0, W, H);
  const outcome = match.outcome;
  title(ctx, outcome === 'win' ? 'MENANG!' : outcome === 'loss' ? 'KALAH' : 'SERI', 130, 64,
    outcome === 'win' ? '#06d6a0' : outcome === 'loss' ? '#ef476f' : PALETTE.gold);
  const home = TEAMS[match.home]; const away = TEAMS[match.away];
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 40px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${home.short}  ${match.score[0]} - ${match.score[1]}  ${away.short}`, W / 2, 220);
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`Tembakan ${match.stats.shots[0]} - ${match.stats.shots[1]}  ·  Umpan ${match.stats.passes[0]} - ${match.stats.passes[1]}`, W / 2, 270);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 22px ${FONT}`;
  const gain = outcome === 'win' ? '+3 poin skill' : outcome === 'draw' ? '+1 poin skill' : 'tanpa poin skill';
  ctx.fillText(`Hasil: ${gain}  ·  Moral tim sekarang ${career.morale}`, W / 2, 320);
  panel(ctx, 40, 356, 1200, 216);
  drawTableRows(ctx, career.league, 384, 34, 'NUS');
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 24px ${FONT_DISPLAY}`;
  ctx.fillText('SPASI: LANJUT', W / 2, 620);
}

export function drawChampions(ctx, career, t) {
  drawCrowd(ctx, t, 1);
  drawPitch(ctx);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, 90, W, 480);
  // Trophy, drawn from paths.
  const cx = W / 2; const cy = 300;
  ctx.fillStyle = PALETTE.gold;
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 70, cy - 90); ctx.lineTo(cx + 70, cy - 90);
  ctx.quadraticCurveTo(cx + 70, cy + 10, cx, cy + 10);
  ctx.quadraticCurveTo(cx - 70, cy + 10, cx - 70, cy - 90);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx - 82, cy - 55, 26, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx + 82, cy - 55, 26, Math.PI * -0.5, Math.PI * 0.5); ctx.stroke();
  ctx.fillRect(cx - 14, cy + 10, 28, 46);
  ctx.fillRect(cx - 52, cy + 56, 104, 16);
  ctx.fillRect(cx - 70, cy + 72, 140, 14);
  title(ctx, career.champion ? 'JUARA LIGA CAKRAWALA!' : 'MUSIM BERAKHIR', 150, 56, PALETTE.gold);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 26px ${FONT}`;
  ctx.textAlign = 'center';
  const pos = standings(career.league).findIndex((r) => r.idx === 'NUS') + 1;
  ctx.fillText(career.champion
    ? 'Nusantara Stars menjuarai musim penuh! Trofi ini milik kalian.'
    : `Nusantara Stars finis peringkat ${pos}. Musim depan, trofi itu milik kita.`, W / 2, 440);
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  const r = career.results.map((x) => (x.outcome === 'win' ? 'M' : x.outcome === 'draw' ? 'S' : 'K')).join('  ');
  ctx.fillText(`Hasil laga: ${r}   ·   Tekan Spasi untuk main lagi`, W / 2, 500);
}
