// Draws and animates the portrait
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const image = new Image();
const mouse = { x: -9999, y: -9999 };
let dots = [], W = 0, H = 0, introStart = performance.now(), frozen = false;

const randomChar = () => {
  const list = Array.from(CONFIG.chars || "*");
  return list[Math.random() * list.length | 0];
};

const heartPoint = t => [
  Math.sin(t) ** 3,
  -(13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t)) / 16
];
const insideHeart = (x, y) => (x*x + y*y - 1) ** 3 - x*x * y*y*y <= 0;

function randomInHeart() {
  while (true) {
    const x = Math.random() * 2.4 - 1.2, y = Math.random() * 2.4 - 1.1;
    if (insideHeart(x, y)) return [x * 0.85, -(y - 0.1) * 0.85];
  }
}

function heartPath(x, y, s) {
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const [hx, hy] = heartPoint(i / 24 * Math.PI * 2);
    ctx.lineTo(x + hx * s, y + hy * s);
  }
  ctx.fill();
}

// set the canvas size from the chosen format
function resize() {
  let w = innerWidth, h = innerHeight;
  if (CONFIG.format !== "fill") {
    const [a, b] = CONFIG.format.split(":").map(Number);
    if (w / h > a / b) w = h * a / b; else h = w * b / a;
  }
  W = Math.round(w); H = Math.round(h);
  // fixed formats are drawn sharper (about 1080 px) for video
  const ratio = CONFIG.format === "fill" ? Math.min(devicePixelRatio || 1, 2) : Math.min(3, 1080 / Math.min(W, H));
  canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
  canvas.style.width = W + "px"; canvas.style.height = H + "px";
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

const fillName = text => text.replaceAll("{name}", CONFIG.personName).replace(/ +/g, " ").replace(/ ([?!])/g, "$1").trim();
let targets = [];

function build(keepPosition) {
  if (!image.width || !W) return;
  const fit = Math.min(W / image.width, H / image.height) * CONFIG.scale;
  const w = image.width * fit, h = image.height * fit;
  const cell = w / CONFIG.columns;
  const cols = Math.max(1, Math.round(CONFIG.columns / CONFIG.spacingX));
  const rows = Math.max(1, Math.round(h / cell / CONFIG.spacingY));
  const stepX = w / cols, stepY = h / rows;

  const off = document.createElement("canvas");
  off.width = cols; off.height = rows;
  const o = off.getContext("2d", { willReadFrequently: true });
  o.drawImage(image, 0, 0, cols, rows);
  const d = o.getImageData(0, 0, cols, rows).data;
  const lum = i => 0.299 * d[i] + 0.587 * d[i+1] + 0.114 * d[i+2];

  const left = (W - w) / 2 + CONFIG.moveX, top = (H - h) / 2 + CONFIG.moveY;
  const old = dots;
  dots = [];

  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = (y * cols + x) * 4;
    if (d[i+3] < 100) continue;
    let sum = 0, n = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= cols || yy >= rows) continue;
      const j = (yy * cols + xx) * 4;
      if (d[j+3] >= 100) { sum += lum(j); n++; }
    }
    let v = (lum(i) + (lum(i) - sum / n) * CONFIG.detail) * CONFIG.brightness;
    v = Math.pow(Math.max(0, Math.min(255, v)) / 255, CONFIG.contrast);

    const tx = left + x * stepX, ty = top + y * stepY;
    const prev = keepPosition && old.length ? old[dots.length % old.length] : null;
    dots.push({
      tx, ty,
      x: prev ? prev.x : Math.random() * W,
      y: prev ? prev.y : Math.random() * H,
      vx: 0, vy: 0,
      alpha: 0.08 + 0.92 * v,
      rgb: `rgb(${d[i]},${d[i+1]},${d[i+2]})`,
      ch: randomChar(),
      cell
    });
  }
  targets = introTargets(dots.length);
}

const floating = Array.from({ length: 150 }, () => ({
  x: Math.random(), y: Math.random(), s: 0.4 + Math.random(), phase: Math.random() * 7
}));
function drawFloating(t, beat) {
  if (CONFIG.floatEmoji === "none") return;
  ctx.fillStyle = CONFIG.heartColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const f of floating.slice(0, CONFIG.heartCount)) {
    if (!frozen) f.y -= CONFIG.heartSpeed * f.s / H;
    if (f.y < -0.05) { f.y = 1.05; f.x = Math.random(); }
    ctx.globalAlpha = 0.25 + 0.4 * Math.abs(Math.sin(t / 900 + f.phase));
    const x = f.x * W + Math.sin(t / 1000 + f.phase) * 18, y = f.y * H;
    const s = CONFIG.heartSize * f.s * (1 + 0.6 * beat);
    if (CONFIG.floatEmoji === "hearts") heartPath(x, y, s);
    else { ctx.font = `${s * 1.8}px serif`; ctx.fillText(CONFIG.floatEmoji, x, y); }
  }
}

function drawGlow(t, beat) {
  const pulse = 1 + 0.06 * Math.sin(t / 450);
  const g = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, Math.max(W, H) * 0.6 * pulse);
  g.addColorStop(0, CONFIG.glowColor);
  g.addColorStop(1, CONFIG.background);
  ctx.globalAlpha = Math.min(1, CONFIG.glow + 0.45 * beat);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawCaption() {
  const big = Math.min(CONFIG.captionSize, W / 12);
  const base = H - 66;                    // stays above the bottom bar
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.shadowColor = CONFIG.heartColor;
  ctx.shadowBlur = 14;
  ctx.fillStyle = CONFIG.captionColor;
  ctx.globalAlpha = 1;
  ctx.font = `italic ${big}px "Dancing Script", "Segoe Script", cursive`;
  ctx.fillText(fillName(CONFIG.caption), W / 2, base - big * 0.7, W - 20);
  ctx.font = `italic ${big * 0.5}px Georgia, serif`;
  ctx.fillText(fillName(CONFIG.subCaption), W / 2, base, W - 20);
  ctx.shadowBlur = 0;
}

function blast() {
  dots.forEach(p => { p.vx = (Math.random() - 0.5) * 90; p.vy = (Math.random() - 0.5) * 90; });
}
function replay() {
  targets = introTargets(dots.length);
  introStart = performance.now();
  frozen = false;
  blast();
}

function frame(t) {
  const beat = beatNow();
  ctx.globalAlpha = 1;
  ctx.fillStyle = CONFIG.background;
  ctx.fillRect(0, 0, W, H);
  drawGlow(t, beat);
  drawFloating(t, beat);

  const intro = t - introStart < CONFIG.heartIntro * 1000;
  const cell = dots.length ? dots[0].cell : 4;
  const size = cell * CONFIG.size;
  ctx.font = `bold ${size}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const zoom = 1 + CONFIG.zoom * Math.sin(t / 1800) + 0.04 * beat;

  for (let n = 0; n < dots.length; n++) {
    const p = dots[n];
    if (!frozen) {
      let gx = W/2 + (p.tx - W/2) * zoom + Math.sin(t / 700 + p.ty / 25) * CONFIG.wave;
      let gy = H/2 + (p.ty - H/2) * zoom;
      if (intro) {
        const r = Math.min(W, H) * 0.36 * (1 + 0.05 * Math.sin(t / 200));
        const [ix, iy] = targets[n] || [0, 0];
        gx = W/2 + ix * r;
        gy = H/2 + iy * r;
      }
      p.vx += (gx - p.x) * CONFIG.returnSpeed;
      p.vy += (gy - p.y) * CONFIG.returnSpeed;
      const dx = p.x - mouse.x, dy = p.y - mouse.y, dist = Math.hypot(dx, dy);
      const reach = dist < CONFIG.circleSize * 1.7 ? CONFIG.circleSize * shapeEdge(Math.atan2(dy, dx)) : 0;
      if (!dragging && dist < reach && dist > 0) {
        const f = (1 - dist / reach) * CONFIG.circleForce;
        p.vx += dx / dist * f; p.vy += dy / dist * f;
      }
      p.vx *= CONFIG.friction; p.vy *= CONFIG.friction;
      p.x += p.vx; p.y += p.vy;
      if (Math.random() < CONFIG.changeSpeed + 0.03 * beat) p.ch = randomChar();
    }

    ctx.fillStyle = intro ? CONFIG.heartColor : CONFIG.originalColors ? p.rgb : CONFIG.color;
    if (CONFIG.backGlow > 0 && !intro) {
      ctx.globalAlpha = p.alpha * CONFIG.backGlow;
      ctx.fillRect(p.x, p.y, cell, cell);
    }
    ctx.globalAlpha = p.alpha;
    const cx = p.x + cell / 2, cy = p.y + cell / 2;
    if (CONFIG.shape === "heart") heartPath(cx, cy, size * 0.45);
    else if (CONFIG.shape === "circle") { ctx.beginPath(); ctx.arc(cx, cy, size * 0.4, 0, Math.PI * 2); ctx.fill(); }
    else if (CONFIG.shape === "square") ctx.fillRect(cx - size * 0.35, cy - size * 0.35, size * 0.7, size * 0.7);
    else ctx.fillText(p.ch, cx, cy);
  }

  drawEffects(t, beat);
  drawCaption();
  drawStickers(t, beat);
  drawCursor(beat);
  requestAnimationFrame(frame);
}

const move = e => { mouse.x = e.offsetX; mouse.y = e.offsetY; };
const leave = () => { mouse.x = mouse.y = -9999; };
canvas.addEventListener("pointermove", move);
canvas.addEventListener("pointerdown", move);
canvas.addEventListener("pointerup", e => { if (e.pointerType !== "mouse") leave(); });
canvas.addEventListener("pointercancel", leave);
canvas.addEventListener("pointerleave", leave);
canvas.addEventListener("dblclick", replay);
