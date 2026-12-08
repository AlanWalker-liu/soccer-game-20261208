// match.js — the match itself: clock, score, kickoff, goals and full time.
// One match lasts 90 seconds. First to 3 goals wins early; otherwise the
// most goals at the whistle wins. States: menu, playing, goal, fulltime.

const MATCH_SECONDS = 90;
const WIN_GOALS = 3;
const GOAL_PAUSE = 2.4; // seconds the GOAL! banner stays up

function makeMatch() {
  return {
    state: 'menu',       // menu | playing | goal | fulltime
    scoreHome: 0,
    scoreAway: 0,
    clock: MATCH_SECONDS,
    goalTimer: 0,
    lastScorer: null,    // 'home' | 'away' | null
    crowd: 0,            // crowd excitement 0..1, decays over time
    confetti: [],
    resultText: '',
  };
}

function makeBall() {
  return { x: 480, y: 300, vx: 0, vy: 0, rise: 0, lastTouch: null };
}

// Line the teams up for kickoff. The conceding team restarts.
function kickoff(players, ball, match) {
  for (const p of players) {
    p.x = p.home.x; p.y = p.home.y;
    p.vx = 0; p.vy = 0;
    p.charge = 0;
    p.stamina = Math.min(STAMINA_MAX, p.stamina + 25);
  }
  ball.x = 480; ball.y = 300; ball.vx = 0; ball.vy = 0; ball.rise = 0;
  ball.lastTouch = match.lastScorer === 'away' ? 'home' : 'away';
  match.state = 'playing';
  match.goalTimer = 0;
  match.confetti = [];
}

function startMatch(match, players, ball) {
  match.scoreHome = 0;
  match.scoreAway = 0;
  match.clock = MATCH_SECONDS;
  match.lastScorer = null;
  match.crowd = 0;
  match.resultText = '';
  kickoff(players, ball, match);
}

function onGoal(match, players, ball, scorer) {
  if (scorer === 'home') match.scoreHome++;
  else match.scoreAway++;
  match.lastScorer = scorer;
  match.state = 'goal';
  match.goalTimer = GOAL_PAUSE;
  match.crowd = 1;
  spawnConfetti(match);
}

function spawnConfetti(match) {
  const colors = ['#ffd94d', '#ff5a4d', '#3b82f6', '#2f9e44', '#ffffff'];
  for (let i = 0; i < 90; i++) {
    match.confetti.push({
      x: 480 + (Math.random() - 0.5) * 420,
      y: 120 + Math.random() * 160,
      vy: 1 + Math.random() * 2.4,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.2,
      color: colors[i % colors.length],
    });
  }
}

function stepConfetti(match, dt) {
  for (const p of match.confetti) {
    p.y += p.vy * dt * 60;
    p.rot += p.vr * dt * 60;
  }
  match.confetti = match.confetti.filter((p) => p.y < 600);
}

function stepMatch(match, players, ball, dt) {
  if (match.state !== 'playing' && match.state !== 'goal') return;
  match.crowd = Math.max(0, match.crowd - dt * 0.35);
  stepConfetti(match, dt);

  if (match.state === 'goal') {
    match.goalTimer -= dt;
    if (match.goalTimer <= 0) {
      if (match.scoreHome >= WIN_GOALS || match.scoreAway >= WIN_GOALS) endMatch(match);
      else kickoff(players, ball, match);
    }
    return;
  }

  // Clock runs only while the ball is in play.
  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    endMatch(match);
  }
}

function endMatch(match) {
  match.state = 'fulltime';
  match.crowd = 0.6;
  const h = match.scoreHome, a = match.scoreAway;
  if (h > a) match.resultText = 'AZURE STRIKERS WIN ' + h + '–' + a + '! The turbo paid off.';
  else if (a > h) match.resultText = 'CRIMSON ROVERS WIN ' + a + '–' + h + '. Run it back — your turbo is waiting.';
  else match.resultText = 'DRAW ' + h + '–' + a + '. Dead even after 90 seconds — go again and settle it.';
}

function clockText(match) {
  const s = Math.max(0, Math.ceil(match.clock));
  return '0' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
