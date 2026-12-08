// main.js — the game loop, the HUD, and the screenshot set-ups.
// Wires every other file together. Runs on requestAnimationFrame; the
// match only advances while it is being played, so pausing the tab is safe.
//
// Deterministic screenshot set-ups (the starter kit does the same with
// shots.json): ?shot=cover | play | goal | end puts the real game into
// that state through the same functions a player would trigger.

const canvas = document.getElementById('pitch');
const ctx = canvas.getContext('2d');

const players = makeTeams();
const ball = makeBall();
const match = makeMatch();
const me = players[0];
const mate = players[1];

const elScoreHome = document.getElementById('score-home');
const elScoreAway = document.getElementById('score-away');
const elClock = document.getElementById('clock');
const elPeriod = document.getElementById('period');
const elBanner = document.getElementById('banner');
const elMenu = document.getElementById('menu');
const elFinal = document.getElementById('final');
const elStamina = document.getElementById('stamina-fill');

let prevShoot = false;
let lastTime = 0;

function showOverlay(which) {
  elMenu.classList.toggle('hidden', which !== 'menu');
  elFinal.classList.toggle('hidden', which !== 'fulltime');
  if (which === 'fulltime') {
    document.getElementById('final-title').textContent =
      match.scoreHome > match.scoreAway ? 'AZURE WIN!' :
      match.scoreAway > match.scoreHome ? 'ROVERS WIN' : 'FULL TIME — DRAW';
    document.getElementById('final-score').textContent =
      match.scoreHome + ' – ' + match.scoreAway;
    document.getElementById('final-note').textContent = match.resultText;
  }
}

function syncHud() {
  elScoreHome.textContent = match.scoreHome;
  elScoreAway.textContent = match.scoreAway;
  elClock.textContent = clockText(match);
  elPeriod.textContent = match.state === 'fulltime' ? 'FULL TIME' : '90-SECOND MATCH';
  elStamina.style.width = Math.round(me.stamina) + '%';
  elBanner.classList.toggle('hidden', match.state !== 'goal');
  if (match.state === 'goal') {
    elBanner.textContent = match.lastScorer === 'home' ? 'GOAL!' : 'CONCEDED…';
  }
}

function youHaveBall() {
  return dist(ball.x, ball.y, me.x, me.y) < PLAYER_R + BALL_R + 6;
}

function trapBall() {
  // A player running into a fast ball traps it: the ball slows and the
  // touch is recorded, so the next dribble or pass starts from them.
  for (const p of players) {
    if (dist(ball.x, ball.y, p.x, p.y) < PLAYER_R + BALL_R + 2) {
      const speed = len(ball.vx, ball.vy);
      if (speed > 3) {
        ball.vx *= 0.35;
        ball.vy *= 0.35;
        ball.lastTouch = p.team;
        ball.rise = 0;
      }
    }
  }
}

function update(dt) {
  if (match.state === 'playing') {
    // You, the controlled player.
    const mv = moveVector();
    me.sprinting = sprintHeld() && me.stamina > 0;
    movePlayer(me, mv.x, mv.y, dt);
    drainStamina(me, dt);

    // Charging a shot: hold SPACE while you have the ball.
    if (shootHeld() && youHaveBall()) {
      me.charge = Math.min(1, me.charge + dt / 0.8);
    } else if (prevShoot && me.charge > 0.12) {
      shootBall(ball, me, me.charge);
      soundKick(me.charge);
      me.charge = 0;
    } else {
      me.charge = 0;
    }
    prevShoot = shootHeld();

    // Everyone else plays themselves.
    for (const p of players) {
      if (p.controlled) continue;
      drainStamina(p, dt);
      const act = aiMove(p, players, ball, dt);
      if (act === 'shoot') {
        shootBall(ball, p, 0.45);
        soundKick(0.45);
      }
    }

    // Ball and bodies.
    trapBall();
    for (const p of players) dribbleBall(ball, p);
    const goal = stepBall(ball);
    if (goal) {
      onGoal(match, players, ball, goal);
      soundGoal();
    }
    if (ball.rise > 0) ball.rise = Math.max(0, ball.rise - dt * 0.9);
    for (let i = 0; i < players.length; i++) {
      for (let j = i + 1; j < players.length; j++) separatePlayers(players[i], players[j]);
    }
    stepMatch(match, players, ball, dt);
  } else if (match.state === 'goal') {
    stepMatch(match, players, ball, dt);
  }
}

function render(time) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawPitch(ctx, time, match.crowd);
  drawConfetti(ctx, match.confetti);
  // Ball first, then players, so the ball never hides behind a kit.
  drawBall(ctx, ball);
  for (const p of players) drawPlayer(ctx, p, time);
}

function frame(t) {
  const dt = Math.min(0.05, (t - lastTime) / 1000 || 0.016);
  lastTime = t;
  update(dt);
  render(t);
  syncHud();
  if (match.state === 'fulltime') showOverlay('fulltime');
  requestAnimationFrame(frame);
}

function startGame() {
  ensureAudio();
  startMatch(match, players, ball);
  showOverlay(null);
  soundWhistle(false);
}

// --- Screenshot set-ups: real states, driven by the game's own code. ---
function applyShotMode() {
  const shot = new URLSearchParams(location.search).get('shot');
  if (!shot) return;
  startMatch(match, players, ball);
  showOverlay(null);
  if (shot === 'cover') {
    // Kickoff: teams lined up, ball at the centre spot, 0–0, clock 01:30.
    // The game is live (state 'playing'), so this is the real opening frame.
  } else if (shot === 'play') {
    // Mid-match: 1–0 up, 72 seconds left, you on the ball at the edge of the box.
    match.scoreHome = 1;
    match.clock = 72;
    me.x = 700; me.y = 300;
    mate.x = 620; mate.y = 430;
    players[2].x = 640; players[2].y = 240;
    players[3].x = 780; players[3].y = 380;
    ball.x = 716; ball.y = 300; ball.lastTouch = 'home';
    me.stamina = 62;
  } else if (shot === 'goal') {
    // A rocket shot just went in: 2–1, the crowd is up, confetti falling.
    // onGoal adds the goal itself, so start one behind.
    match.scoreHome = 1;
    match.scoreAway = 1;
    match.clock = 41;
    onGoal(match, players, ball, 'home');
    ball.x = 940; ball.y = 300; ball.rise = 0.6;
    me.x = 700; me.y = 300; me.charge = 0;
    mate.x = 640; mate.y = 200;
    players[2].x = 560; players[2].y = 360;
    players[3].x = 800; players[3].y = 420;
  } else if (shot === 'end') {
    // Full time: 3–2, your win, the result screen up.
    match.scoreHome = 3;
    match.scoreAway = 2;
    match.clock = 0;
    endMatch(match);
    showOverlay('fulltime');
  }
}

bindInput({
  onPass: () => {
    if (match.state === 'playing' && youHaveBall()) {
      passBall(ball, me, mate);
      soundKick(0.2);
    }
  },
  onConfirm: () => {
    if (match.state === 'menu' || match.state === 'fulltime') startGame();
  },
});
document.getElementById('start-btn').addEventListener('click', startGame);
document.getElementById('again-btn').addEventListener('click', startGame);

applyShotMode();
if (!new URLSearchParams(location.search).get('shot')) showOverlay('menu');
syncHud();
requestAnimationFrame(frame);
