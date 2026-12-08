// pitch.js — draws the pitch, its markings, the goals and the crowd.
// The pitch is 960x600 on the canvas. Goals sit on the left and right edges.

const PITCH = {
  width: 960,
  height: 600,
  margin: 34,          // touchline inset from the canvas edge
  goalDepth: 26,
  goalHalf: 62,        // half the goal mouth height
  boxW: 120,           // penalty box depth
  boxH: 220,           // penalty box height
  arcR: 74,
};

// Crowd dots along the top and bottom stands. Each dot knows its seat;
// on a goal the crowd jumps (crowdExcitement 0..1, set by match.js).
const crowdDots = [];
(function seedCrowd() {
  let s = 1234567;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < 260; i++) {
    const top = i < 130;
    crowdDots.push({
      x: 20 + rnd() * 920,
      y: top ? 4 + rnd() * 14 : 582 + rnd() * 14,
      c: ['#f5d76e', '#e74c3c', '#3498db', '#ecf0f1', '#9b59b6', '#1abc9c'][i % 6],
      ph: rnd() * Math.PI * 2,
    });
  }
})();

function drawPitch(ctx, time, crowdExcitement) {
  const m = PITCH.margin;
  const w = PITCH.width - m * 2;
  const h = PITCH.height - m * 2;

  // Grass stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2a8f3d';
    ctx.fillRect(m + (w / 10) * i, m, w / 10, h);
  }

  // Touchlines and halfway line.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(m, m, w, h);
  ctx.beginPath();
  ctx.moveTo(PITCH.width / 2, m);
  ctx.lineTo(PITCH.width / 2, m + h);
  ctx.stroke();

  // Centre circle and spot.
  ctx.beginPath();
  ctx.arc(PITCH.width / 2, PITCH.height / 2, 70, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(PITCH.width / 2, PITCH.height / 2, 4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes and arcs, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? m : PITCH.width - m - PITCH.boxW;
    ctx.strokeRect(x0, PITCH.height / 2 - PITCH.boxH / 2, PITCH.boxW, PITCH.boxH);
    ctx.beginPath();
    if (side === 0) ctx.arc(m + PITCH.boxW, PITCH.height / 2, PITCH.arcR, -Math.PI / 3, Math.PI / 3);
    else ctx.arc(PITCH.width - m - PITCH.boxW, PITCH.height / 2, PITCH.arcR, Math.PI * 2 / 3, Math.PI * 4 / 3);
    ctx.stroke();
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(side === 0 ? m + 84 : PITCH.width - m - 84, PITCH.height / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    for (const cy of [m, m + h]) {
      ctx.beginPath();
      ctx.arc(side === 0 ? m : PITCH.width - m, cy, 12, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawGoals(ctx);
  drawCrowd(ctx, time, crowdExcitement);
}

function drawGoals(ctx) {
  const m = PITCH.margin;
  const cy = PITCH.height / 2;
  ctx.lineWidth = 5;
  for (const side of [0, 1]) {
    const gx = side === 0 ? m - PITCH.goalDepth : PITCH.width - m;
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(gx, cy - PITCH.goalHalf);
    ctx.lineTo(gx, cy + PITCH.goalHalf);
    ctx.stroke();
    // Net: light mesh behind the goal line.
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = cy - PITCH.goalHalf + (PITCH.goalHalf * 2 * i) / 4;
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + (side === 0 ? -PITCH.goalDepth : PITCH.goalDepth), y);
      ctx.stroke();
    }
    ctx.lineWidth = 5;
  }
}

function drawCrowd(ctx, time, excitement) {
  for (const d of crowdDots) {
    const jump = excitement > 0 ? Math.abs(Math.sin(time / 90 + d.ph)) * 10 * excitement : 0;
    ctx.fillStyle = d.c;
    ctx.beginPath();
    ctx.arc(d.x, d.y - jump, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Confetti pieces spawned by match.js on a goal.
function drawConfetti(ctx, pieces) {
  for (const p of pieces) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.fillRect(-4, -2.5, 8, 5);
    ctx.restore();
  }
}
