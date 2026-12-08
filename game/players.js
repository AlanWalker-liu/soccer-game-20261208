// players.js — the four players: movement, stamina, shooting, passing and AI.
// You are No. 10 (blue, controlled). Your team-mate is No. 7 (blue, AI).
// The Rovers are No. 9 and No. 4 (red, AI).

const BASE_SPEED = 3.1;
const SPRINT_MULT = 1.65;
const STAMINA_MAX = 100;
const STAMINA_DRAIN = 34;   // per second while sprinting
const STAMINA_REGEN = 16;   // per second while not sprinting

function makePlayer(team, number, x, y, controlled) {
  return {
    team, number, x, y,
    vx: 0, vy: 0,
    dirX: team === 'home' ? 1 : -1, dirY: 0,   // facing: toward the other goal
    stamina: STAMINA_MAX,
    sprinting: false,
    charge: 0,          // shot charge 0..1 while holding SPACE
    controlled: !!controlled,
    home: { x, y },     // formation spot, used at kickoff
  };
}

function makeTeams() {
  return [
    makePlayer('home', 10, 380, 300, true),   // you
    makePlayer('home', 7, 300, 430, false),   // your team-mate
    makePlayer('away', 9, 580, 300, false),   // their striker
    makePlayer('away', 4, 660, 170, false),   // their defender
  ];
}

// A tired player runs slower. Stamina is the turbo meter in the HUD.
function playerSpeed(p) {
  let s = BASE_SPEED;
  if (p.sprinting && p.stamina > 0) s *= SPRINT_MULT;
  if (p.stamina < 25) s *= 0.85;
  return s;
}

function drainStamina(p, dt) {
  if (p.sprinting && p.stamina > 0) p.stamina = Math.max(0, p.stamina - STAMINA_DRAIN * dt);
  else p.stamina = Math.min(STAMINA_MAX, p.stamina + STAMINA_REGEN * dt);
}

function movePlayer(p, mx, my, dt) {
  const d = len(mx, my);
  if (d > 0.01) {
    const s = playerSpeed(p);
    p.vx = (mx / d) * s;
    p.vy = (my / d) * s;
    p.x += p.vx * dt * 60;
    p.y += p.vy * dt * 60;
    p.dirX = mx / d;
    p.dirY = my / d;
  } else {
    p.vx *= 0.8;
    p.vy *= 0.8;
    p.x += p.vx;
    p.y += p.vy;
  }
  clampPlayer(p);
}

// --- AI: one brain for every computer-controlled player. ---
// The nearest Rover presses the ball carrier; the other Rover holds the
// goal side. Your team-mate pushes up into space when you have the ball,
// and presses when the Rovers have it.
function aiMove(p, players, ball, dt) {
  const mates = players.filter((q) => q.team === p.team && q !== p);
  const foes = players.filter((q) => q.team !== p.team);
  const mate = mates[0];
  const myGoalX = p.team === 'home' ? PITCH.margin : PITCH.width - PITCH.margin;
  const theirGoalX = p.team === 'home' ? PITCH.width - PITCH.margin : PITCH.margin;
  const goalY = PITCH.height / 2;
  const ballNear = dist(p.x, p.y, ball.x, ball.y);

  // Am I the closest of my team to the ball?
  const closest = players
    .filter((q) => q.team === p.team)
    .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y))[0] === p;

  let tx, ty;
  if (ball.lastTouch === p.team || closest) {
    // Chase the ball, but curve in from the goal side so we do not get beaten.
    tx = ball.x + (ball.x > p.x ? -8 : 8);
    ty = ball.y;
    if (ballNear < 60) p.sprinting = p.stamina > 30;
  } else if (p.team === 'home') {
    // Team-mate: push up into the space ahead of the ball.
    tx = ball.x + (theirGoalX > ball.x ? 150 : -150);
    ty = ball.y < PITCH.height / 2 ? ball.y + 130 : ball.y - 130;
    p.sprinting = false;
  } else {
    // Second Rover: sit between the ball and our goal.
    tx = (ball.x + myGoalX) / 2;
    ty = (ball.y + goalY) / 2;
    p.sprinting = false;
  }
  // Never crowd the team-mate.
  if (mate && dist(tx, ty, mate.x, mate.y) < 60) { tx += 70; ty += 40; }

  movePlayer(p, tx - p.x, ty - p.y, dt);

  // Rovers shoot when close to your goal; your mate shoots when in range too.
  const goalDist = dist(p.x, p.y, theirGoalX, goalY);
  if (ball.lastTouch === p.team && ballNear < PLAYER_R + BALL_R + 4 && goalDist < 260) {
    return 'shoot';
  }
  return null;
}

// A shot from a player toward the other goal. Charge 0..1 sets the power;
// a full charge makes the ball rise (drawn bigger, shadow smaller).
function shootBall(ball, p, charge) {
  const power = 6 + charge * 9;
  const goalX = p.team === 'home' ? PITCH.width - PITCH.margin : PITCH.margin;
  const goalY = PITCH.height / 2 + (Math.random() - 0.5) * 70;
  const dx = goalX - ball.x, dy = goalY - ball.y;
  const d = len(dx, dy) || 1;
  ball.vx = (dx / d) * power;
  ball.vy = (dy / d) * power;
  ball.rise = charge;         // 0..1: how high the shot flies
  ball.lastTouch = p.team;
}

// A pass to the team-mate, led slightly ahead of where they are running.
function passBall(ball, p, mate) {
  const lead = 26;
  const dx = (mate.x + mate.vx * lead) - ball.x;
  const dy = (mate.y + mate.vy * lead) - ball.y;
  const d = len(dx, dy) || 1;
  const power = Math.min(11, 4 + d / 55);
  ball.vx = (dx / d) * power;
  ball.vy = (dy / d) * power;
  ball.rise = 0;
  ball.lastTouch = p.team;
}

function drawPlayer(ctx, p, time) {
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_R - 3, PLAYER_R - 2, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Kit circle.
  ctx.fillStyle = p.team === 'home' ? '#2563eb' : '#dc2626';
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = p.controlled ? '#ffd94d' : '#ffffff';
  ctx.stroke();
  // Number.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 1);
  // Charging a shot: the ring grows with the charge.
  if (p.charge > 0) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 6 + p.charge * 8, -Math.PI / 2, -Math.PI / 2 + p.charge * Math.PI * 2);
    ctx.stroke();
  }
  // Stamina tick under the player.
  const w = 34;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(p.x - w / 2, p.y + PLAYER_R + 5, w, 4);
  ctx.fillStyle = p.stamina < 25 ? '#ff5a4d' : '#ffd94d';
  ctx.fillRect(p.x - w / 2, p.y + PLAYER_R + 5, (w * p.stamina) / STAMINA_MAX, 4);
}

function drawBall(ctx, ball) {
  const rise = ball.rise || 0;
  // Shadow shrinks as the ball rises.
  const shScale = 1 - rise * 0.45;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL_R + 4, BALL_R * shScale, 4 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself grows as it rises, with a motion trail at speed.
  const speed = len(ball.vx, ball.vy);
  if (speed > 7) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.x - ball.vx * 1.6, ball.y - ball.vy * 1.6);
    ctx.lineTo(ball.x, ball.y);
    ctx.stroke();
  }
  const r = BALL_R * (1 + rise * 0.35);
  // A soft halo so the ball reads at speed and at small sizes.
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - rise * 14, r + 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - rise * 14, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#222';
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(ball.x - 2, ball.y - rise * 14 - 1, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 3, ball.y - rise * 14 + 3, 1.8, 0, Math.PI * 2);
  ctx.fill();
}
