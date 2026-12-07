// Staged states for the ?shot=…&seed=… screenshots. Each one is a
// real match state, built from the same code the player gets —
// kickoff for the cover, a live attack for the action shot, and a
// finished final for the result shot.
import { CONFIG } from './config.js';
import { spawnConfetti } from './match.js';

export function applyShot(match, params) {
  const shot = params.get('shot') || 'start';
  const seed = Number(params.get('seed') || '1') || 1;
  match.seed = seed;
  const p = CONFIG.pitch;
  const cx = p.x + p.width / 2;
  const cy = p.y + p.height / 2;
  if (shot === 'play') {
    // Mid-match: 1–1, just over a minute gone, the home forward
    // driving at the Teal box with the ball at his feet.
    match.phase = 'play';
    match.score = { home: 1, away: 1 };
    match.clock = 47;
    match.ball.x = cx + 250;
    match.ball.y = cy - 60;
    match.ball.vx = 220;
    match.ball.vy = 40;
    match.ball.z = 14;
    match.ball.vz = 60;
    match.ball.lastTouch = match.squads.home[4];
    const home = match.squads.home;
    home[4].x = cx + 210;
    home[4].y = cy - 70;
    home[3].x = cx + 60;
    home[3].y = cy + 90;
    home[2].x = cx - 40;
    home[2].y = cy - 140;
    const away = match.squads.away;
    away[4].x = cx + 330;
    away[4].y = cy - 40;
    away[1].x = cx + 380;
    away[1].y = cy + 40;
    away[0].x = p.x + p.width - 26;
    away[0].y = cy - 20;
    match.controlled = home[4];
    match.crowdExcitement = 0.35;
    match.message = '';
    match.messageTimer = 0;
  } else if (shot === 'end') {
    // Full time: the cup decided 3–2, confetti falling, crowd up.
    match.phase = 'fulltime';
    match.score = { home: 3, away: 2 };
    match.clock = 0;
    match.message = 'Full time!';
    match.messageTimer = 4;
    match.crowdExcitement = 1;
    match.ball.x = cx + 320;
    match.ball.y = cy + 120;
    match.ball.vx = 0;
    match.ball.vy = 0;
    spawnConfetti(match);
    for (const c of match.confetti) c.y = p.y + Math.random() * 260;
  } else {
    // Start: the title screen over a kickoff formation.
    match.phase = 'title';
    match.score = { home: 0, away: 0 };
    match.clock = CONFIG.matchSeconds;
    match.ball.x = cx;
    match.ball.y = cy;
  }
  return match;
}
