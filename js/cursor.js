// Cursor: emoji, falling trail and the shape that pushes symbols away
const trail = [];

// distance to the edge of the shape in a given direction (1 = shape size)
const heartEdge = Array.from({ length: 90 }, (_, i) => {
  const a = i / 90 * Math.PI * 2, c = Math.cos(a), s = -Math.sin(a);
  let lo = 0, hi = 2;
  for (let n = 0; n < 20; n++) {
    const r = (lo + hi) / 2, x = r * c, y = r * s + 0.1;
    if ((x*x + y*y - 1) ** 3 - x*x * y*y*y <= 0) lo = r; else hi = r;
  }
  return lo;
});
function shapeEdge(a) {
  switch (CONFIG.cursorShape) {
    case "heart": return heartEdge[Math.round((a / (Math.PI * 2) + 1) * 90) % 90];
    case "star": return 0.75 + 0.35 * Math.cos(5 * (a + Math.PI / 2));
    case "square": return 0.85 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    case "diamond": return 1.2 / (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)));
    default: return 1;
  }
}

function addTrail(x, y, burst) {
  if (CONFIG.cursorEmoji === "none") return;
  for (let i = 0; i < (burst ? CONFIG.cursorTrail : 1); i++) {
    trail.push({ x, y, vx: (Math.random() - 0.5) * (burst ? 9 : 1.5), vy: burst ? (Math.random() - 0.7) * 9 : 0.5, life: 1 });
  }
}

let lastTrail = 0;
canvas.addEventListener("pointermove", e => {
  if (CONFIG.cursorTrail > 0 && e.timeStamp - lastTrail > 600 / CONFIG.cursorTrail) {
    addTrail(e.offsetX, e.offsetY);
    lastTrail = e.timeStamp;
  }
});
canvas.addEventListener("pointerdown", e => addTrail(e.offsetX, e.offsetY, true));

function drawCursor(beat) {
  const emoji = CONFIG.cursorEmoji;
  canvas.classList.toggle("no-cursor", emoji !== "none");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";

  if (CONFIG.showCircle && mouse.x > -9999) {
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = CONFIG.heartColor;
    ctx.beginPath();
    for (let i = 0; i <= 90; i++) {
      const a = i / 90 * Math.PI * 2, r = CONFIG.circleSize * shapeEdge(a);
      ctx.lineTo(mouse.x + Math.cos(a) * r, mouse.y + Math.sin(a) * r);
    }
    ctx.stroke();
  }

  for (let i = trail.length - 1; i >= 0; i--) {
    const p = trail[i];
    p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.life -= 0.018;
    if (p.life <= 0 || emoji === "none") { trail.splice(i, 1); continue; }
    ctx.globalAlpha = p.life;
    ctx.font = `${CONFIG.cursorSize * 0.65 * p.life + 4}px serif`;
    ctx.fillText(emoji, p.x, p.y);
  }

  if (emoji !== "none" && mouse.x > -9999) {
    ctx.globalAlpha = 1;
    ctx.font = `${CONFIG.cursorSize * (1 + 0.35 * beat)}px serif`;
    ctx.fillText(emoji, mouse.x, mouse.y);
  }
}
