// Everything the eye sees: the striped pitch and its markings, the
// two goals, the crowd in the stands, the players in their kits,
// the ball with its shadow and trail, and the scoreboard with the
// clock. Nothing here changes the match — it only shows it.
import { CONFIG } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx, time) {
  const p = CONFIG.pitch;
  // Mown stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e4f' : '#2a8f47';
    ctx.fillRect(p.x + (p.width / 10) * i, p.y, p.width / 10, p.height);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(p.x, p.y, p.width, p.height);
  // A pitch-side board carrying the cup's name, below the pitch.
  ctx.fillStyle = 'rgba(8,24,17,0.9)';
  ctx.fillRect(p.x, p.y + p.height + 6, p.width, 20);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HARBOUR LIGHTS CUP  •  CORAL STRIKERS  •  TEAL ROVERS  •  FIVE-A-SIDE UNDER THE LIGHTS', p.x + p.width / 2, p.y + p.height + 21);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(p.x + p.width / 2, p.y);
  ctx.lineTo(p.x + p.width / 2, p.y + p.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.x + p.width / 2, p.y + p.height / 2, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(p.x + p.width / 2, p.y + p.height / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes and penalty spots, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? p.x : p.x + p.width;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 168), p.y + 118, 168, p.height - 236);
    ctx.strokeRect(Math.min(x0, x0 + dir * 66), p.y + 208, 66, p.height - 416);
    ctx.beginPath();
    ctx.arc(x0 + dir * 118, p.y + p.height / 2, 5, 0, Math.PI * 2);
    ctx.fill();
  // Corner arcs: a quarter circle inside the pitch at each corner.
  const corners = [
    { cx: p.x, cy: p.y, a0: 0, a1: Math.PI / 2 },
    { cx: p.x + p.width, cy: p.y, a0: Math.PI / 2, a1: Math.PI },
    { cx: p.x, cy: p.y + p.height, a0: -Math.PI / 2, a1: 0 },
    { cx: p.x + p.width, cy: p.y + p.height, a0: Math.PI, a1: Math.PI * 1.5 },
  ];
  for (const c of corners) {
    ctx.beginPath();
    ctx.arc(c.cx, c.cy, 22, c.a0, c.a1);
    ctx.stroke();
  }
  }
  // Goals: white posts and a net drawn as a light grid.
  for (const side of [0, 1]) {
    const gx = side === 0 ? p.x - CONFIG.goalDepth : p.x + p.width;
    const cy = p.y + p.height / 2;
    const hw = CONFIG.goalHalfWidth;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, gx + (side === 0 ? CONFIG.goalDepth : -CONFIG.goalDepth)), cy - hw, CONFIG.goalDepth, hw * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeRect(Math.min(gx, gx + (side === 0 ? CONFIG.goalDepth : -CONFIG.goalDepth)), cy - hw, CONFIG.goalDepth, hw * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      const nx = Math.min(gx, gx + (side === 0 ? CONFIG.goalDepth : -CONFIG.goalDepth)) + (CONFIG.goalDepth / 5) * i;
      ctx.beginPath();
      ctx.moveTo(nx, cy - hw);
      ctx.lineTo(nx, cy + hw);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      const ny = cy - hw + ((hw * 2) / 6) * i;
      ctx.beginPath();
      ctx.moveTo(Math.min(gx, gx + (side === 0 ? CONFIG.goalDepth : -CONFIG.goalDepth)), ny);
      ctx.lineTo(Math.max(gx, gx + (side === 0 ? CONFIG.goalDepth : -CONFIG.goalDepth)), ny);
      ctx.stroke();
    }
  }
}

function drawCrowd(ctx, match, time) {
  // Two stands, top and bottom, full of dots that bounce when the
  // crowd is excited — a goal makes the whole stand jump.
  const excitement = match.crowdExcitement;
  const colours = ['#ffd166', '#ef476f', '#8ecae6', '#ffffff', '#ffb703', '#90be6d'];
  for (let row = 0; row < 2; row++) {
    const yBase = row === 0 ? 34 : CONFIG.canvasHeight - 34;
    for (let i = 0; i < 170; i++) {
      const x = 30 + i * 7.1;
      const bounce = excitement > 0 ? Math.abs(Math.sin(time * 9 + i * 0.7)) * 10 * excitement : Math.sin(time * 1.4 + i) * 1.2;
      ctx.fillStyle = colours[(i + row * 3) % colours.length];
      ctx.beginPath();
      ctx.arc(x, yBase - bounce, 4.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPlayer(ctx, player, match, time) {
  const team = CONFIG.teams[player.side];
  const isControlled = match.controlled === player;
  // Ring under the player you control, so switching is readable.
  if (isControlled && match.phase === 'play') {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, CONFIG.playerRadius + 7 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(player.x + 3, player.y + 13, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Shirt, shorts and head.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(player.x, player.y, CONFIG.playerRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.shorts;
  ctx.fillRect(player.x - 9, player.y + 8, 18, 9);
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(player.x + player.faceX * 3, player.y - 20 + player.faceY * 2, 8, 0, Math.PI * 2);
  ctx.fill();
  // Number on the shirt.
  ctx.fillStyle = team.trim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 1);
  ctx.textBaseline = 'alphabetic';
  // Tired legs: a thin stamina ring that drains as the player runs.
  if (player.stamina < 55) {
    ctx.strokeStyle = player.stamina < 25 ? '#ff5252' : '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, CONFIG.playerRadius + 3, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * player.stamina) / 100);
    ctx.stroke();
  }
}

function drawBall(ctx, ball) {
  // Shadow shrinks as the ball rises; the ball itself lifts with z.
  const shrink = Math.max(0.35, 1 - ball.z / 160);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 8, 12 * shrink, 5 * shrink, 0, 0, Math.PI * 2);
  ctx.fill();
  const y = ball.y - ball.z;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, y, CONFIG.ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Pentagons that spin with the ball, so it reads at speed.
  ctx.fillStyle = '#222222';
  ctx.save();
  ctx.translate(ball.x, y);
  ctx.rotate(ball.spin);
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 8, Math.sin(a) * 8, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawScoreboard(ctx, match) {
  const cx = CONFIG.canvasWidth / 2;
  const home = CONFIG.teams.home;
  const away = CONFIG.teams.away;
  ctx.fillStyle = 'rgba(10,20,16,0.85)';
  roundRect(ctx, cx - 300, 8, 600, 62, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, cx - 300, 8, 600, 62, 12);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = home.shirt;
  ctx.fillText(home.short, cx - 210, 32);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${match.score.home}  –  ${match.score.away}`, cx, 32);
  ctx.fillStyle = away.shirt;
  ctx.fillText(away.short, cx + 210, 32);
  // Clock.
  const seconds = Math.max(0, Math.ceil(match.clock));
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`${mm}:${ss}`, cx, 58);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`First to ${CONFIG.winGoals} or 2:00  •  ${match.phase === 'fulltime' ? 'FULL TIME' : match.phase === 'goal' ? 'GOAL!' : match.phase === 'title' ? 'KICK OFF' : 'LIVE'}`, cx, 86);
  ctx.textBaseline = 'alphabetic';
}

function drawHud(ctx, match) {
  ctx.textAlign = 'left';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Move: WASD / arrows / click   •   Pass: X   •   Shoot: Space   •   Sprint: Shift', 48, CONFIG.canvasHeight - 8);
  ctx.textAlign = 'right';
  const controlled = match.controlled;
  ctx.fillText(`Stamina: ${controlled ? Math.round(controlled.stamina) : 100}%   •   Shots: ${match.shots}`, CONFIG.canvasWidth - 48, CONFIG.canvasHeight - 8);
  ctx.textAlign = 'center';
  // Stamina bar for the controlled player.
  if (controlled && match.phase === 'play') {
    const w = 160;
    const x = CONFIG.canvasWidth / 2 - w / 2;
    const y = CONFIG.canvasHeight - 26;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, x, y, w, 9, 4);
    ctx.fill();
    ctx.fillStyle = controlled.stamina < 25 ? '#ff5252' : '#7ee081';
    roundRect(ctx, x, y, (w * controlled.stamina) / 100, 9, 4);
    ctx.fill();
  }
}

function drawOverlay(ctx, match) {
  const cx = CONFIG.canvasWidth / 2;
  const cy = CONFIG.canvasHeight / 2;
  if (match.phase === 'title') {
    ctx.fillStyle = 'rgba(6,18,12,0.72)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText('HARBOUR LIGHTS CUP', cx, cy - 96);
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText('Coral Strikers  vs  Teal Rovers', cx, cy - 52);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText('Five-a-side under the lights. First to 3 goals, or the best of two minutes.', cx, cy - 14);
    ctx.fillText('Pass with X, shoot with Space, sprint with Shift — or click where to run.', cx, cy + 14);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Press Enter or click to kick off', cx, cy + 62);
  } else if (match.phase === 'goal' && match.messageTimer > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(6,18,12,0.55)';
    roundRect(ctx, cx - 320, cy - 120, 640, 84, 14);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('GOAL!', cx, cy - 88);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(match.message, cx, cy - 52);
  } else if (match.phase === 'fulltime') {
    ctx.fillStyle = 'rgba(6,18,12,0.72)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('FULL TIME', cx, cy - 70);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px system-ui, sans-serif';
    const winner = match.score.home === match.score.away ? 'It ends level!' : match.score.home > match.score.away ? 'Coral Strikers win the cup!' : 'Teal Rovers win the cup!';
    ctx.fillText(`${CONFIG.teams.home.short} ${match.score.home} – ${match.score.away} ${CONFIG.teams.away.short}`, cx, cy - 12);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText(winner, cx, cy + 32);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText('Press Enter or click to play again', cx, cy + 78);
  }
}

export function render(ctx, match, time) {
  ctx.fillStyle = '#123524';
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  drawCrowd(ctx, match, time);
  drawPitch(ctx, time);
  // Players sorted by y so nearer ones draw on top.
  const players = [...match.squads.home, ...match.squads.away].sort((a, b) => a.y - b.y);
  for (const player of players) drawPlayer(ctx, player, match, time);
  drawBall(ctx, match.ball);
  // Confetti on top of the play, under the scoreboard.
  for (const c of match.confetti) {
    ctx.fillStyle = c.color;
    ctx.fillRect(c.x, c.y, c.size, c.size * 0.6);
  }
  drawScoreboard(ctx, match);
  drawHud(ctx, match);
  drawOverlay(ctx, match);
}
