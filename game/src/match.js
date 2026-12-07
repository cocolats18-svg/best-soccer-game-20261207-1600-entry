// The match itself: phases, the clock, goals, kickoffs, and the
// player's passes and shots. The player always controls the home
// outfielder nearest the ball; the away side is fully AI.
import { CONFIG } from './config.js';
import { makeBall, checkGoal, moveBall, collideBallWithPlayers, distance } from './physics.js';
import { makeSquads, updateAI, updateStamina, speedOf, moveToward, keepOnPitch, bestPassTarget } from './players.js';

export function createMatch(seed = 1) {
  const p = CONFIG.pitch;
  const match = {
    seed,
    phase: 'title', // title | play | goal | fulltime
    score: { home: 0, away: 0 },
    clock: CONFIG.matchSeconds,
    goalTimer: 0,
    lastScorer: null,
    message: '',
    messageTimer: 0,
    crowdExcitement: 0,
    confetti: [],
    squads: makeSquads(),
    ball: makeBall(p.x + p.width / 2, p.y + p.height / 2),
    controlled: null,
    passCooldown: 0,
    shootCooldown: 0,
    // Seconds after a kickoff during which the away side holds its
    // shape instead of charging the ball — the kickoff team gets
    // a clean first touch instead of a scrum on the centre spot.
    grace: 0,
    kicks: 0,
    shots: 0,
  };
  match.controlled = nearestOutfielder(match, 'home');
  return match;
}

export function nearestOutfielder(match, side) {
  const ball = match.ball;
  let best = null;
  let bestD = Infinity;
  for (const player of match.squads[side]) {
    if (player.role === 'GK') continue;
    const d = distance(player.x, player.y, ball.x, ball.y);
    if (d < bestD) {
      bestD = d;
      best = player;
    }
  }
  return best;
}

export function resetKickoff(match, concedingSide) {
  const p = CONFIG.pitch;
  match.squads = makeSquads();
  match.ball = makeBall(p.x + p.width / 2, p.y + p.height / 2);
  match.ball.lastTouch = null;
  // The side that conceded restarts from the centre spot.
  const restart = match.squads[concedingSide][4];
  restart.x = p.x + p.width / 2;
  restart.y = p.y + p.height / 2 - 26;
  match.controlled = nearestOutfielder(match, 'home');
  match.passCooldown = 0;
  match.shootCooldown = 0;
}

export function startMatch(match, sounds) {
  match.phase = 'play';
  match.grace = 1.2;
  match.message = 'Kick off!';
  match.messageTimer = 1.6;
  if (sounds) sounds.whistle(1);
}

export function doPass(match, sounds) {
  const carrier = match.controlled;
  if (!carrier || match.passCooldown > 0 || match.phase !== 'play') return;
  const ball = match.ball;
  if (distance(carrier.x, carrier.y, ball.x, ball.y) > 52) return;
  const target = bestPassTarget(carrier, match.squads.home);
  if (!target) return;
  const dx = target.x - ball.x;
  const dy = target.y - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * CONFIG.passSpeed;
  ball.vy = (dy / d) * CONFIG.passSpeed;
  ball.z = 0;
  ball.vz = 0;
  ball.lastTouch = carrier;
  match.passCooldown = 0.35;
  match.kicks += 1;
  if (sounds) sounds.pass();
}

export function doShoot(match, sounds) {
  const carrier = match.controlled;
  if (!carrier || match.shootCooldown > 0 || match.phase !== 'play') return;
  const ball = match.ball;
  if (distance(carrier.x, carrier.y, ball.x, ball.y) > 52) return;
  const p = CONFIG.pitch;
  const goalX = p.x + p.width;
  const goalY = p.y + p.height / 2 + (carrier.y > p.y + p.height / 2 ? -34 : 34);
  const dx = goalX - ball.x;
  const dy = goalY - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * CONFIG.shotSpeed;
  ball.vy = (dy / d) * CONFIG.shotSpeed;
  ball.z = 6;
  ball.vz = 150;
  ball.lastTouch = carrier;
  match.shootCooldown = 0.6;
  match.kicks += 1;
  match.shots += 1;
  if (sounds) sounds.kick(1);
}

function onGoal(match, side, sounds) {
  match.score[side] += 1;
  match.phase = 'goal';
  match.goalTimer = CONFIG.goalCelebrationSeconds;
  match.lastScorer = side;
  match.crowdExcitement = 1;
  match.message = side === 'home' ? 'GOAL! Coral Strikers score!' : 'GOAL! Teal Rovers score!';
  match.messageTimer = CONFIG.goalCelebrationSeconds;
  spawnConfetti(match);
  if (sounds) sounds.cheer();
  if (match.score[side] >= CONFIG.winGoals) {
    match.message = `${side === 'home' ? 'Coral Strikers' : 'Teal Rovers'} take the cup!`;
  }
}

export function spawnConfetti(match) {
  const p = CONFIG.pitch;
  for (let i = 0; i < 90; i++) {
    match.confetti.push({
      x: p.x + Math.random() * p.width,
      y: p.y + Math.random() * p.height * 0.4,
      vx: (Math.random() - 0.5) * 90,
      vy: 60 + Math.random() * 120,
      color: ['#ff6b4a', '#0fb5a3', '#ffd166', '#ffffff', '#7c5cff'][i % 5],
      size: 4 + Math.random() * 5,
      life: 2.4,
    });
  }
}

function updateConfetti(match, dt) {
  for (const c of match.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.life -= dt;
  }
  match.confetti = match.confetti.filter((c) => c.life > 0);
}

function updateClock(match, dt) {
  if (match.phase !== 'play') return;
  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    match.phase = 'fulltime';
    match.message = 'Full time!';
    match.messageTimer = 4;
    match.crowdExcitement = 0.8;
    spawnConfetti(match);
  }
}

export function updateMatch(match, input, sounds, dt) {
  match.passCooldown = Math.max(0, match.passCooldown - dt);
  match.shootCooldown = Math.max(0, match.shootCooldown - dt);
  match.messageTimer = Math.max(0, match.messageTimer - dt);
  match.crowdExcitement = Math.max(0, match.crowdExcitement - dt * 0.25);
  updateConfetti(match, dt);

  if (match.phase === 'title') {
    if (input.consume('enter') || input.consume(' ') || input.takeClick()) {
      startMatch(match, sounds);
    }
    return;
  }
  if (match.phase === 'fulltime') {
    if (input.consume('enter') || input.takeClick()) {
      const fresh = createMatch(match.seed + 1);
      Object.assign(match, fresh);
      startMatch(match, sounds);
    }
    return;
  }
  if (match.phase === 'goal') {
    match.goalTimer -= dt;
    moveBall(match.ball, dt);
    if (match.goalTimer <= 0) {
      if (match.score.home >= CONFIG.winGoals || match.score.away >= CONFIG.winGoals) {
        match.phase = 'fulltime';
        match.message = 'Full time!';
        match.messageTimer = 4;
      } else {
        resetKickoff(match, match.lastScorer === 'home' ? 'away' : 'home');
        match.phase = 'play';
        match.grace = 1.2;
        match.message = 'Play resumes';
        match.messageTimer = 1.2;
      }
    }
    return;
  }

  // Play: the clock runs, the controlled player moves, and the
  // away side plus the home AI think for themselves.
  updateClock(match, dt);
  if (match.phase !== 'play') return;

  const controlled = match.controlled;
  const click = input.takeClick();
  if (click) controlled.target = click;
  const axis = input.axis();
  if (axis.x !== 0 || axis.y !== 0) {
    controlled.target = null;
    const speed = speedOf(controlled, input.sprinting);
    controlled.sprinting = input.sprinting;
    const len = Math.hypot(axis.x, axis.y) || 1;
    controlled.vx = (axis.x / len) * speed;
    controlled.vy = (axis.y / len) * speed;
    controlled.x += controlled.vx * dt;
    controlled.y += controlled.vy * dt;
    controlled.faceX = axis.x / len;
    controlled.faceY = axis.y / len;
  } else if (controlled.target) {
    const speed = speedOf(controlled, false);
    controlled.sprinting = false;
    moveToward(controlled, controlled.target.x, controlled.target.y, speed, dt);
    if (distance(controlled.x, controlled.y, controlled.target.x, controlled.target.y) < 8) {
      controlled.target = null;
    }
  } else {
    controlled.vx *= 0.8;
    controlled.vy *= 0.8;
  }
  keepOnPitch(controlled);
  updateStamina(controlled, dt);

  // Everyone else plays AI, including the home players off the ball.
  // During the kickoff grace the away side holds its shape.
  match.grace = Math.max(0, (match.grace || 0) - dt);
  for (const side of ['home', 'away']) {
    for (const player of match.squads[side]) {
      if (player === controlled) continue;
      if (side === 'away' && match.grace > 0) continue;
      updateAI(player, match.squads, match.ball, dt);
    }
  }

  // The ball follows the carrier's feet when it is close and slow,
  // so dribbling feels attached instead of the ball rolling away.
  const ball = match.ball;
  const carrier = match.controlled;
  const carrierNear = distance(carrier.x, carrier.y, ball.x, ball.y) < 40;
  if (carrierNear && Math.hypot(ball.vx, ball.vy) < 130 && ball.z < 10) {
    ball.x += carrier.vx * dt * 0.9;
    ball.y += carrier.vy * dt * 0.9;
    ball.lastTouch = carrier;
  }

  if (input.consume('x') || input.consume('k')) doPass(match, sounds);
  if (input.consume(' ') || input.consume('j')) doShoot(match, sounds);

  moveBall(ball, dt);
  const allPlayers = [...match.squads.home, ...match.squads.away];
  collideBallWithPlayers(ball, allPlayers);

  // Away AI takes a shot when it gets a clear sight of goal.
  const awayForward = match.squads.away[4];
  const p = CONFIG.pitch;
  if (
    ball.lastTouch === awayForward &&
    distance(awayForward.x, awayForward.y, ball.x, ball.y) < 40 &&
    awayForward.x > p.x + p.width * 0.62 &&
    Math.random() < dt * 0.9
  ) {
    const goalY = p.y + p.height / 2 + (Math.random() - 0.5) * 90;
    const dx = p.x - ball.x;
    const dy = goalY - ball.y;
    const d = Math.hypot(dx, dy) || 1;
    ball.vx = (dx / d) * CONFIG.shotSpeed * 0.9;
    ball.vy = (dy / d) * CONFIG.shotSpeed * 0.9;
    ball.z = 6;
    ball.vz = 140;
    if (sounds) sounds.kick(0.9);
  }

  const scorer = checkGoal(ball);
  if (scorer) onGoal(match, scorer, sounds);

  // Re-pick the controlled player whenever the ball changes hands.
  const next = nearestOutfielder(match, 'home');
  if (next && next !== match.controlled) match.controlled = next;
}
