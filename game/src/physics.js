// Ball physics: friction, wall bounces, player contact, and goal
// detection. The ball also carries a height (z) so a shot can rise
// and fall back to the grass; the renderer draws its shadow from z.
import { CONFIG } from './config.js';

export function makeBall(x, y) {
  return { x, y, vx: 0, vy: 0, z: 0, vz: 0, spin: 0, lastTouch: null };
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function moveBall(ball, dt) {
  const p = CONFIG.pitch;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const drag = Math.pow(CONFIG.ballFriction, dt * 60);
  ball.vx *= drag;
  ball.vy *= drag;
  if (Math.hypot(ball.vx, ball.vy) < 4) {
    ball.vx = 0;
    ball.vy = 0;
  }
  // Height: a shot rises, gravity brings it back down.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 520 * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.02;
  // Top and bottom touchlines bounce; the goal lines bounce except
  // inside the goal mouth, where the ball may cross into the net.
  const inMouth =
    Math.abs(ball.y - (p.y + p.height / 2)) < CONFIG.goalHalfWidth && ball.z < 46;
  if (ball.y < p.y + CONFIG.ballRadius) {
    ball.y = p.y + CONFIG.ballRadius;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y > p.y + p.height - CONFIG.ballRadius) {
    ball.y = p.y + p.height - CONFIG.ballRadius;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  if (!inMouth) {
    if (ball.x < p.x + CONFIG.ballRadius) {
      ball.x = p.x + CONFIG.ballRadius;
      ball.vx = Math.abs(ball.vx) * 0.55;
    }
    if (ball.x > p.x + p.width - CONFIG.ballRadius) {
      ball.x = p.x + p.width - CONFIG.ballRadius;
      ball.vx = -Math.abs(ball.vx) * 0.55;
    }
  }
  // Inside the net the ball is caught softly instead of flying on.
  const netLeft = p.x - CONFIG.goalDepth;
  const netRight = p.x + p.width + CONFIG.goalDepth;
  if (ball.x < netLeft + 4) {
    ball.x = netLeft + 4;
    ball.vx = Math.abs(ball.vx) * 0.2;
  }
  if (ball.x > netRight - 4) {
    ball.x = netRight - 4;
    ball.vx = -Math.abs(ball.vx) * 0.2;
  }
}

// Returns 'home' when the away goal (right) is scored on, 'away'
// for the home goal (left), and null otherwise. Home attacks
// to the right, away attacks to the left.
export function checkGoal(ball) {
  const p = CONFIG.pitch;
  const cy = p.y + p.height / 2;
  if (ball.z >= 46) return null;
  if (ball.x < p.x - 2 && Math.abs(ball.y - cy) < CONFIG.goalHalfWidth) return 'away';
  if (ball.x > p.x + p.width + 2 && Math.abs(ball.y - cy) < CONFIG.goalHalfWidth) return 'home';
  return null;
}

export function collideBallWithPlayers(ball, players) {
  for (const player of players) {
    const dx = ball.x - player.x;
    const dy = ball.y - player.y;
    const d = Math.hypot(dx, dy);
    const min = CONFIG.ballRadius + CONFIG.playerRadius - 2;
    if (d > 0 && d < min && ball.z < 26) {
      const nx = dx / d;
      const ny = dy / d;
      ball.x = player.x + nx * min;
      ball.y = player.y + ny * min;
      // The ball inherits only the part of the player's motion that
      // is actually heading into it. A flat shove here would let two
      // standing players squeeze the ball out like a seed, so a
      // stationary body just separates the ball, never launches it.
      const into = Math.max(0, player.vx * nx + player.vy * ny);
      const push = 18 + into * 0.5;
      ball.vx += nx * push;
      ball.vy += ny * push;
      const speed = Math.hypot(ball.vx, ball.vy);
      if (speed > CONFIG.ballMaxSpeed) {
        ball.vx = (ball.vx / speed) * CONFIG.ballMaxSpeed;
        ball.vy = (ball.vy / speed) * CONFIG.ballMaxSpeed;
      }
      ball.lastTouch = player;
    }
  }
}
