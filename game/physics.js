// physics.js — ball and player movement, collisions and the goal test.
// Plain numbers, no library: the whole game is circles on a flat pitch.

const BALL_R = 11;
const PLAYER_R = 17;

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
function len(x, y) { return Math.hypot(x, y); }

// Move the ball one tick: friction, then wall bounces.
// The walls bounce everywhere except the goal mouths, where a goal is scored.
function stepBall(ball) {
  ball.x += ball.vx;
  ball.y += ball.vy;
  ball.vx *= 0.985;
  ball.vy *= 0.985;
  if (Math.abs(ball.vx) < 0.05) ball.vx = 0;
  if (Math.abs(ball.vy) < 0.05) ball.vy = 0;

  const m = PITCH.margin;
  const top = m + BALL_R, bottom = PITCH.height - m - BALL_R;
  const left = m + BALL_R, right = PITCH.width - m - BALL_R;
  const cy = PITCH.height / 2;
  const inMouth = Math.abs(ball.y - cy) < PITCH.goalHalf - 4;

  if (ball.y < top) { ball.y = top; ball.vy = Math.abs(ball.vy) * 0.72; }
  if (ball.y > bottom) { ball.y = bottom; ball.vy = -Math.abs(ball.vy) * 0.72; }
  if (ball.x < left && !inMouth) { ball.x = left; ball.vx = Math.abs(ball.vx) * 0.72; }
  if (ball.x > right && !inMouth) { ball.x = right; ball.vx = -Math.abs(ball.vx) * 0.72; }

  // A goal is scored when the ball crosses the goal line inside the mouth.
  if (ball.x < m - 6 && inMouth) return 'away'; // ball entered the left goal: away scores
  if (ball.x > PITCH.width - m + 6 && inMouth) return 'home';
  return null;
}

// Push the ball when a player touches it. The ball keeps most of the
// player's speed plus a kick along the player's facing direction.
function kickBall(ball, player, power) {
  const dx = ball.x - player.x, dy = ball.y - player.y;
  const d = len(dx, dy) || 1;
  const kx = dx / d, ky = dy / d;
  ball.vx = kx * power + player.vx * 0.6;
  ball.vy = ky * power + player.vy * 0.6;
  ball.lastTouch = player.team;
}

// Soft dribble: when the ball is slow and touching a player, it rides along.
function dribbleBall(ball, player) {
  const d = dist(ball.x, ball.y, player.x, player.y);
  if (d < PLAYER_R + BALL_R + 2 && len(ball.vx, ball.vy) < 2.2) {
    ball.x = player.x + ((ball.x - player.x) / (d || 1)) * (PLAYER_R + BALL_R);
    ball.y = player.y + ((ball.y - player.y) / (d || 1)) * (PLAYER_R + BALL_R);
    ball.vx = player.vx * 0.85;
    ball.vy = player.vy * 0.85;
  }
}

// Keep a player inside the pitch and out of the goal nets' side walls.
function clampPlayer(p) {
  const m = PITCH.margin;
  p.x = clamp(p.x, m + PLAYER_R, PITCH.width - m - PLAYER_R);
  p.y = clamp(p.y, m + PLAYER_R, PITCH.height - m - PLAYER_R);
}

// Separate two overlapping players so they cannot stand inside each other.
function separatePlayers(a, b) {
  const d = dist(a.x, a.y, b.x, b.y);
  const min = PLAYER_R * 2;
  if (d > 0 && d < min) {
    const push = (min - d) / 2;
    const nx = (b.x - a.x) / d, ny = (b.y - a.y) / d;
    a.x -= nx * push; a.y -= ny * push;
    b.x += nx * push; b.y += ny * push;
  }
}
