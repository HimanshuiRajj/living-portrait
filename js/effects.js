// Background celebrations: confetti, fireworks, rain, petals, stars, sparkles
let particles = [], lastBurst = 0;
const rand = (a, b) => a + Math.random() * (b - a);
const PARTY = ["#ff5fc4", "#ffd75e", "#5ee7ff", "#8dff7a", "#ff7a59", "#ffffff"];
const pick = () => PARTY[Math.random() * PARTY.length | 0];

function firework(x, y) {
  const color = pick();
  for (let i = 0; i < 46; i++) {
    const a = i / 46 * Math.PI * 2, s = rand(1.5, 4.5);
    particles.push({ type: "spark", x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, color });
  }
}

function spawn(effect, t, beat) {
  if (particles.length > 500) return;
  const add = p => particles.push({ x: rand(0, W), y: -20, vx: 0, vy: 1, life: 1, ...p });
  if ((effect === "confetti" || effect === "party") && Math.random() < 0.5)
    add({ type: "confetti", vx: rand(-1, 1), vy: rand(1.5, 3.5), color: pick(), spin: rand(0, 6) });
  if ((effect === "fireworks" || effect === "party") && t - lastBurst > (beat > 0.6 ? 500 : 1500)) {
    firework(rand(W * 0.1, W * 0.9), rand(H * 0.08, H * 0.45));
    lastBurst = t;
  }
  if (effect === "rain") for (let i = 0; i < 3; i++) add({ type: "rain", vx: -1, vy: rand(9, 14), color: "#8fb8ff" });
  if (effect === "petals" && Math.random() < 0.15)
    add({ type: "petal", vx: rand(-0.5, 0.5), vy: rand(0.8, 1.8), color: CONFIG.heartColor, spin: rand(0, 6) });
  if (effect === "stars" && particles.length < 90) add({ type: "star", y: rand(0, H), vy: 0, color: "#fff", spin: rand(0, 6) });
  if (effect === "stars" && Math.random() < 0.006) add({ type: "shoot", y: rand(0, H * 0.4), vx: 12, vy: 4, color: "#fff" });
  if (effect === "sparkles" && Math.random() < 0.3) add({ type: "star", y: rand(0, H), vy: -0.4, color: "#ffe9a8", spin: rand(0, 6) });
}

function drawEffects(t, beat) {
  if (!frozen) spawn(CONFIG.effect, t, beat);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    if (!frozen) {
      p.x += p.vx; p.y += p.vy;
      if (p.type === "spark") { p.vy += 0.04; p.vx *= 0.98; p.life -= 0.014; }
      if (p.type === "star") p.life -= 0.002;
      if (p.type === "shoot") p.life -= 0.02;
    }
    if (p.life <= 0 || p.y > H + 30 || p.y < -40 || p.x < -40 || p.x > W + 40) { particles.splice(i, 1); continue; }
    ctx.fillStyle = ctx.strokeStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath();
    if (p.type === "confetti" || p.type === "petal") {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(t / 300 + p.spin);
      if (p.type === "confetti") ctx.fillRect(-4, -2, 8, 5);
      else { ctx.globalAlpha = 0.8; ctx.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    } else if (p.type === "rain" || p.type === "shoot") {
      ctx.globalAlpha *= 0.5; ctx.lineWidth = 1.5;
      ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 2, p.y - p.vy * 2); ctx.stroke();
    } else {
      if (p.type === "star") ctx.globalAlpha *= 0.35 + 0.65 * Math.abs(Math.sin(t / 500 + p.spin));
      ctx.arc(p.x, p.y, p.type === "star" ? 1.8 : 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// positions the symbols form during the intro
function introTargets(count) {
  const kind = CONFIG.intro;
  if (kind === "heart") return Array.from({ length: count }, randomInHeart);
  const size = 300, off = document.createElement("canvas");
  off.width = off.height = size;
  const o = off.getContext("2d", { willReadFrequently: true });
  o.textAlign = "center"; o.textBaseline = "middle";
  o.beginPath();
  if (kind === "text") {
    const lines = fillName(CONFIG.introText || "HELLO").split(/\n|\\n/);
    o.font = "900 90px system-ui, sans-serif";
    const widest = Math.max(...lines.map(l => o.measureText(l).width), 1);
    const font = Math.min(90, 90 * 285 / widest);
    o.font = `900 ${font}px system-ui, sans-serif`;
    lines.forEach((line, i) => o.fillText(line, size / 2, size / 2 + (i - (lines.length - 1) / 2) * font * 1.1));
  } else if (kind === "star") {
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 60 : 140;
      o.lineTo(150 + Math.cos(a) * r, 150 + Math.sin(a) * r);
    }
    o.fill();
  } else { o.arc(150, 150, 110, 0, Math.PI * 2); o.fill(); }
  const data = o.getImageData(0, 0, size, size).data, points = [];
  for (let y = 0; y < size; y += 2) for (let x = 0; x < size; x += 2)
    if (data[(y * size + x) * 4 + 3] > 128) points.push([(x - 150) / 125, (y - 150) / 125]);
  return Array.from({ length: count }, () => points.length ? points[Math.random() * points.length | 0] : [0, 0]);
}
