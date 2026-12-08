// Road to Glory: Full Season — every tuning number and colour in one place.
// Logical playfield is a fixed 1280x720; the renderer scales it to the window.
export const W = 1280;
export const H = 720;

// Pitch rectangle (below the HUD strip). Goals sit on the left/right edges.
export const PITCH = { x: 64, y: 104, w: 1152, h: 540 };
export const GOAL = { y0: 304, y1: 416, depth: 30 };
export const STEP = 1 / 60;

// A league match lasts 120 real seconds; the on-screen clock maps it to 90 minutes.
export const MATCH_SECONDS = 120;
export const OT_SECONDS = 30; // golden-goal overtime when a match is drawn
export const PLAYER_COUNT = 5;

// Five-team round-robin league. Team 0 is the player's club, Nusantara Stars.
export const TEAMS = [
  { name: 'Nusantara Stars', short: 'NUS', color: '#e63946', dark: '#8f1d27', attack: 52, kit: '#ffffff' },
  { name: 'Pelita Rovers', short: 'PEL', color: '#2a9d8f', dark: '#176052', attack: 50, kit: '#ffffff' },
  { name: 'Harimau United', short: 'HAR', color: '#f4a261', dark: '#9c5a1e', attack: 56, kit: '#222222' },
  { name: 'Rajawali FC', short: 'RAJ', color: '#4361ee', dark: '#1d2f7a', attack: 60, kit: '#ffffff' },
  { name: 'Samudra City', short: 'SAM', color: '#9b5de5', dark: '#552a8a', attack: 54, kit: '#ffffff' },
];

// Base formation spots (fractions of the pitch), home attacks right.
export const FORMATION = [
  { role: 'GK', x: 0.05, y: 0.5 },
  { role: 'DF', x: 0.26, y: 0.26 },
  { role: 'DF', x: 0.26, y: 0.74 },
  { role: 'MF', x: 0.48, y: 0.5 },
  { role: 'FW', x: 0.68, y: 0.5 },
];
export const NUMBERS = [1, 4, 5, 8, 9];

export const TUNE = {
  runSpeed: 168,
  sprintSpeed: 238,
  aiSpeed: 158,
  keeperSpeed: 205,
  staminaMax: 100,
  sprintDrain: 26,
  staminaRegen: 15,
  accel: 1500,
  ballFriction: 1.15,
  ballMaxSpeed: 780,
  dribbleOffset: 20,
  controlRadius: 26,
  tackleRadius: 24,
  tackleCooldown: 0.9,
  passSpeed: 520,
  shotPower: 640,
  shotRange: 330,
  goalieReach: 46,
};

export const PALETTE = {
  pitchA: '#2f9e44',
  pitchB: '#2b8f3d',
  line: 'rgba(255,255,255,0.85)',
  hud: '#10231a',
  hudEdge: '#1d4d33',
  text: '#f4f7f2',
  muted: '#b9c9bd',
  gold: '#ffd166',
  banner: '#e63946',
  panel: '#123524',
  panelEdge: '#2a7a4d',
  stand: '#1c2b22',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_DISPLAY = '"Arial Black", "Segoe UI", system-ui, sans-serif';
