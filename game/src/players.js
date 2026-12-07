// The two squads: who they are, where they stand, how tired they
// get, and how the ones without the ball think. Each side is five
// players — a keeper and four outfielders — in its own colours.
import { CONFIG } from './config.js';
import { clamp, distance } from './physics.js';

const ROLES = ['GK', 'DF', 'MF', 'MF', 'FW'];

// Formation spots as fractions of the pitch, from the side's own
// goal backwards: the keeper hugs the line, the forward leads.
const SPOTS = {
  GK: [0.05, 0.5],
  DF: [0.28, 0.32],
  MF: [0.48, 0.62],
  FW: [0.68, 0.5],
};

export function makePlayer(side, index, x, y) {
  return {
    side,
    index,
    role: ROLES[index],
    number: index + 1,
    x,
    y,
    vx: 0,
    vy: 0,
    homeX: x,
    homeY: y,
    stamina: 100,
    sprinting: false,
    target: null,
    faceX: side === 'home' ? 1 : -1,
    faceY: 0,
  };
}

export function makeSquads() {
  const p = CONFIG.pitch;
  const squads = { home: [], away: [] };
  const spots = [
    [0.05, 0.5],
    [0.26, 0.3],
    [0.26, 0.7],
    [0.46, 0.66],
    // The forward takes the kickoff from just above the centre
    // spot, close enough to the ball to pass at once, and far
    // enough from the away forward to never squeeze the ball.
    [0.5, 0.44],
  ];
  for (let i = 0; i < 5; i++) {
    const [fx, fy] = spots[i];
    squads.home.push(makePlayer('home', i, p.x + p.width * fx, p.y + p.height * fy));
    // The away side mirrors the formation on both axes: it faces
    // the other way, so no two players ever start on the same spot.
    squads.away.push(makePlayer('away', i, p.x + p.width * (1 - fx), p.y + p.height * (1 - fy)));
  }
  return squads;
}

// Where a player wants to be when their side has the ball: spread
// out, push up, and give the carrier somewhere to pass to.
export function supportSpot(player, ball, hasBall) {
  const p = CONFIG.pitch;
  const [fx, fy] = SPOTS[player.role] || [0.5, 0.5];
  const direction = player.side === 'home' ? 1 : -1;
  const push = hasBall ? 0.14 : 0;
  const x = p.x + p.width * (player.side === 'home' ? fx + push : 1 - fx - push);
  const y = p.y + p.height * fy + (ball.y - (p.y + p.height / 2)) * 0.12;
  return { x, y };
}

export function moveToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    player.vx *= 0.8;
    player.vy *= 0.8;
    return;
  }
  const step = Math.min(speed, d / Math.max(dt, 0.001));
  player.vx = (dx / d) * step;
  player.vy = (dy / d) * step;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.faceX = dx / d;
  player.faceY = dy / d;
}

export function keepOnPitch(player) {
  const p = CONFIG.pitch;
  player.x = clamp(player.x, p.x + 14, p.x + p.width - 14);
  player.y = clamp(player.y, p.y + 14, p.y + p.height - 14);
}

// Stamina: sprinting drains it, jogging restores it, and an empty
// tank caps speed until it recovers past a third.
export function updateStamina(player, dt) {
  if (player.sprinting && player.stamina > 0) {
    player.stamina = Math.max(0, player.stamina - CONFIG.staminaDrain * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + CONFIG.staminaRegen * dt);
  }
}

export function speedOf(player, sprinting) {
  const base = player.sprinting && sprinting ? CONFIG.sprintSpeed : CONFIG.walkSpeed;
  const tired = player.stamina < 25 ? 0.72 : 1;
  return base * tired;
}

// The outfield AI: chase the loose ball when closest, press the
// carrier when second closest, hold a support spot otherwise.
// The keeper stays near the line and steps out when the ball
// comes close to the box.
export function updateAI(player, squads, ball, dt) {
  const mine = squads[player.side];
  const carrier = ball.lastTouch;
  const mySideHasBall = carrier && carrier.side === player.side;
  const p = CONFIG.pitch;
  const goalX = player.side === 'home' ? p.x : p.x + p.width;
  const goalY = p.y + p.height / 2;

  if (player.role === 'GK') {
    const danger = distance(ball.x, ball.y, goalX, goalY);
    const tx = goalX + (player.side === 'home' ? 26 : -26);
    const ty = clamp(ball.y, goalY - 90, goalY + 90);
    if (danger < 260) {
      moveToward(player, clamp(ball.x, goalX - 70, goalX + 70), ty, CONFIG.aiSpeed, dt);
    } else {
      moveToward(player, tx, ty, CONFIG.aiSpeed * 0.7, dt);
    }
    keepOnPitch(player);
    return;
  }

  const sorted = mine
    .filter((m) => m.role !== 'GK')
    .sort((a, b) => distance(a.x, a.y, ball.x, ball.y) - distance(b.x, b.y, ball.x, ball.y));
  const closest = sorted[0];
  const second = sorted[1];
  if (!mySideHasBall && player === closest) {
    // Chase the ball, but aim slightly ahead of it so the run cuts
    // the ball off instead of trailing behind it.
    const lead = 0.25;
    moveToward(player, ball.x + ball.vx * lead, ball.y + ball.vy * lead, CONFIG.aiSpeed, dt);
  } else if (!mySideHasBall && player === second && carrier) {
    // Press: stand between the carrier and our goal.
    const tx = carrier.x + (goalX - carrier.x) * 0.22;
    const ty = carrier.y + (goalY - carrier.y) * 0.22;
    moveToward(player, tx, ty, CONFIG.aiSpeed * 0.9, dt);
  } else {
    const spot = supportSpot(player, ball, mySideHasBall);
    moveToward(player, spot.x, spot.y, CONFIG.aiSpeed * 0.75, dt);
  }
  keepOnPitch(player);
  updateStamina(player, dt);
}

// Pick the teammate a pass should find: the one furthest along the
// direction the carrier is facing, so a pass travels up the pitch.
export function bestPassTarget(carrier, teammates) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate === carrier) continue;
    const dx = mate.x - carrier.x;
    const dy = mate.y - carrier.y;
    const d = Math.hypot(dx, dy) || 1;
    const forward = (dx * carrier.faceX + dy * carrier.faceY) / d;
    const score = forward * 2 + (1 - d / 900);
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}
