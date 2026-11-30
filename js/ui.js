// Bottom bar, settings panel, themes and shortcuts
const $ = id => document.getElementById(id);
const panel = $("panel");
const DEFAULTS = { ...CONFIG };
const STORE = "living-portrait";
const REBUILD = ["columns", "spacingX", "spacingY", "scale", "moveX", "moveY", "brightness", "contrast", "detail"];
const EMOJIS = ["🎈", "🎉", "🎂", "🌼", "🥺", "💖", "❤️", "🌹", "🦋", "✨", "😘", "😍", "💍", "🧸", "🌸", "⭐", "🔥"];

// To add a control: ["configKey", "Label", min, max, step]  or  ["configKey", "Label", [choices]]
const TABS = {
  Style: [
    ["format", "Format", ["fill", "9:16", "1:1", "16:9"]],
    ["chars", "Symbols or name"],
    ["shape", "Shape", ["symbol", "heart", "circle", "square"]],
    ["columns", "Detail", 40, 220, 1],
    ["size", "Symbol size", 0.3, 3, 0.05],
    ["spacingX", "Spacing across", 0.6, 3, 0.05],
    ["spacingY", "Spacing down", 0.6, 3, 0.05],
    ["changeSpeed", "Symbol change", 0, 0.1, 0.001],
  ],
  Photo: [
    ["scale", "Size", 0.3, 2, 0.01],
    ["moveX", "Left / right", -600, 600, 5],
    ["moveY", "Up / down", -600, 600, 5],
    ["brightness", "Brightness", 0.3, 2.5, 0.01],
    ["contrast", "Contrast", 0.4, 3, 0.05],
    ["detail", "Face detail", 0, 4, 0.1],
    ["backGlow", "Fill strength", 0, 1, 0.01],
  ],
  Color: [
    ["color", "Symbols"],
    ["originalColors", "Use photo colors"],
    ["background", "Background"],
    ["glowColor", "Glow color"],
    ["glow", "Glow strength", 0, 1, 0.05],
  ],
  Love: [
    ["caption", "Caption"],
    ["subCaption", "Second line"],
    ["captionSize", "Caption size", 14, 80, 1],
    ["captionColor", "Caption color"],
    ["floatEmoji", "Floating items", ["hearts", ...EMOJIS, "none"]],
    ["heartCount", "Amount", 0, 150, 1],
    ["heartSize", "Size", 4, 50, 1],
    ["heartSpeed", "Speed", 0, 5, 0.1],
    ["heartColor", "Heart color"],
    ["heartIntro", "Heart intro (seconds)", 0, 10, 0.5],
  ],
  Music: [
    ["volume", "Volume", 0, 1, 0.05],
    ["songStart", "Start at (seconds)", 0, 220, 1],
    ["beatPower", "Beat strength", 0, 3, 0.1],
    ["beatDelay", "Beat timing", -0.5, 0.5, 0.02],
  ],
  Cursor: [
    ["cursorEmoji", "Emoji", [...EMOJIS, "none"]],
    ["cursorSize", "Emoji size", 12, 90, 1],
    ["cursorTrail", "Trail", 0, 40, 1],
    ["cursorShape", "Push shape", ["circle", "heart", "star", "square", "diamond"]],
    ["circleSize", "Shape size", 0, 300, 5],
    ["circleForce", "Push force", -10, 25, 0.5],
    ["showCircle", "Show outline"],
  ],
  Motion: [
    ["wave", "Wave", 0, 15, 0.1],
    ["zoom", "Breathing zoom", 0, 0.2, 0.005],
    ["returnSpeed", "Return speed", 0.005, 0.1, 0.005],
    ["friction", "Bounce", 0.5, 0.95, 0.01],
  ],
  Occasion: [
    ["personName", "Name"],
    ["effect", "Celebration effect", ["none", "confetti", "party", "fireworks", "rain", "petals", "stars", "sparkles"]],
    ["intro", "Intro shape", ["heart", "star", "circle", "text"]],
    ["introText", "Intro text (use \\n for a new line)"],
  ],
  Stickers: [],
  Studio: [],
};

const THEMES = {
  Romantic: { color: "#ff9ebb", background: "#14030a", glowColor: "#b0215a", heartColor: "#ff4d7e", originalColors: false, chars: "♥♡♥LOVE♥", floatEmoji: "hearts" },
  Mono:     { color: "#f2f2f2", background: "#000000", glowColor: "#222222", heartColor: "#ffffff", originalColors: false, chars: "01{}[]<>/\\|=+*#%@$&;:", floatEmoji: "none" },
  Matrix:   { color: "#4dff7c", background: "#000800", glowColor: "#06471c", heartColor: "#4dff7c", originalColors: false, chars: "01", floatEmoji: "none" },
  Sunset:   { color: "#ffc48a", background: "#170814", glowColor: "#c2461f", heartColor: "#ff7a59", originalColors: false, chars: "♥*+~:", floatEmoji: "✨" },
  Natural:  { color: "#ffffff", background: "#08080a", glowColor: "#33242c", heartColor: "#ff4d7e", originalColors: true, chars: "@#%&$*+=", floatEmoji: "hearts" },
};

let toastTimer;
function toast(message) {
  $("toast").textContent = message;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").hidden = true, 3000);
}

// remember settings in this browser
function remember() { try { localStorage.setItem(STORE, JSON.stringify(CONFIG)); } catch (e) {} }
function applySettings(values) {
  for (const key in DEFAULTS) if (typeof values[key] === typeof DEFAULTS[key]) CONFIG[key] = values[key];
}
function refresh() {
  player.volume = Math.max(0, Math.min(1, CONFIG.volume));
  resize(); build(true);
  dots.forEach(p => p.ch = randomChar());
}

function changed(key) {
  if (key === "format") { resize(); build(true); }
  else if (["intro", "introText", "personName"].includes(key)) targets = introTargets(dots.length);
  else if (REBUILD.includes(key)) build(true);
  if (key === "chars") dots.forEach(p => p.ch = randomChar());
  if (key === "volume") player.volume = CONFIG.volume;
  remember();
}

function control([key, label, ...extra]) {
  const row = document.createElement("label");
  const name = document.createElement("span");
  const value = document.createElement("b");
  name.append(label, value);
  let el;
  if (Array.isArray(extra[0])) {
    el = document.createElement("select");
    extra[0].forEach(v => el.add(new Option(v, v)));
  } else {
    el = document.createElement("input");
    if (extra.length) { el.type = "range"; [el.min, el.max, el.step] = extra; }
    else if (typeof DEFAULTS[key] === "boolean") el.type = "checkbox";
    else el.type = DEFAULTS[key].startsWith("#") ? "color" : "text";
  }
  el.id = key;
  el.value = CONFIG[key];
  if (el.type === "checkbox") el.checked = CONFIG[key];
  row.className = el.type === "checkbox" || el.type === "color" ? "row inline" : "row";
  const show = () => value.textContent = el.type === "range" ? CONFIG[key] : "";
  el.oninput = () => {
    CONFIG[key] = el.type === "checkbox" ? el.checked : el.type === "range" ? Number(el.value) : el.value;
    show(); changed(key);
  };
  show();
  row.append(name, el);
  return row;
}

function button(text, action) {
  const b = document.createElement("button");
  b.textContent = text;
  b.onclick = action;
  return b;
}
function filePicker(text, accept, action) {
  const label = document.createElement("label");
  label.className = "btn";
  label.textContent = text;
  const input = document.createElement("input");
  input.type = "file"; input.accept = accept; input.hidden = true;
  input.onchange = () => { if (input.files[0]) action(input.files[0]); input.value = ""; };
  label.append(input);
  return label;
}
function grid(...items) {
  const g = document.createElement("div");
  g.className = "grid";
  g.append(...items);
  return g;
}

function studio() {
  return [
    grid(...Object.keys(THEMES).map(name => button(name, () => { Object.assign(CONFIG, THEMES[name]); refresh(); remember(); })),
      button("Surprise me", () => {
        const hue = Math.random() * 360 | 0;
        const hex = l => {
          const f = n => { const k = (n + hue / 30) % 12; return Math.round(255 * (l - 0.8 * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0"); };
          return "#" + f(0) + f(8) + f(4);
        };
        Object.assign(CONFIG, { color: hex(0.78), heartColor: hex(0.62), glowColor: hex(0.32), background: hex(0.05), originalColors: false });
        refresh(); remember();
      })),
    grid(
      filePicker("Upload photo", "image/*", file => { image.src = URL.createObjectURL(file); }),
      filePicker("Upload song", "audio/*", loadSong),
      button("Save image", () => canvas.toBlob(blob => download("portrait.png", blob))),
      button("Record video", toggleRecord),
      button("Freeze / move", () => frozen = !frozen),
      button("Blast", () => { frozen = false; blast(); }),
      button("Export settings", () => download("portrait-settings.json", new Blob([JSON.stringify(CONFIG, null, 2)], { type: "application/json" }))),
      filePicker("Import settings", ".json", async file => {
        try { applySettings(JSON.parse(await file.text())); refresh(); remember(); toast("Settings loaded"); }
        catch (e) { toast("That is not a valid settings file."); }
      }),
      button("Hide controls (H)", toggleClean),
      button("Reset all", () => { Object.assign(CONFIG, DEFAULTS); try { localStorage.removeItem(STORE); } catch (e) {} refresh(); toast("Reset done"); }),
    ),
  ];
}

function stickerTab() {
  const note = document.createElement("p");
  note.textContent = "Load a ZIP pack or sticker files, tap one to add it, then drag it. Stickers are cleared after a refresh.";
  const picker = filePicker("Load ZIP / files", ".zip,image/*,video/webm", () => {});
  const input = picker.querySelector("input");
  input.multiple = true;
  input.onchange = async () => { await loadIntoGallery([...input.files]); input.value = ""; drawPanel(); };
  return [note, grid(picker, button("Remove last", () => stickers.pop()), button("Remove all", () => stickers.length = 0)),
    control(["stickerSize", "Sticker size", 40, 320, 5]), galleryView()];
}

// the full screen mode picker
const picker = $("modes");
function setMode(key) {
  const { icon, title, ...values } = MODES[key];
  Object.assign(CONFIG, values, { mode: key, originalColors: false });
  particles = [];
  $("mode").textContent = icon;
  remember(); build(true); replay();
  picker.hidden = true;
  if (!panel.hidden) drawPanel();
}
function openModes() {
  panel.hidden = true;
  const box = document.createElement("div");
  box.className = "sheet glass";
  const head = document.createElement("h2");
  head.textContent = "Choose a mood";
  const name = document.createElement("input");
  name.type = "text"; name.placeholder = "Their name (optional)"; name.value = CONFIG.personName; name.maxLength = 24;
  name.oninput = () => { CONFIG.personName = name.value; remember(); };
  const cards = document.createElement("div");
  cards.className = "cards";
  for (const [key, m] of Object.entries(MODES)) {
    const card = button("", () => setMode(key));
    card.dataset.mode = key;
    card.style.setProperty("--card", m.glowColor);
    if (key === CONFIG.mode) card.className = "active";
    const icon = document.createElement("i"), label = document.createElement("span");
    icon.textContent = m.icon; label.textContent = m.title;
    card.append(icon, label);
    cards.append(card);
  }
  box.append(head, name, cards, button("Close", () => picker.hidden = true));
  picker.replaceChildren(box);
  picker.hidden = false;
}
$("mode").onclick = () => picker.hidden ? openModes() : picker.hidden = true;
picker.onclick = e => { if (e.target === picker) picker.hidden = true; };
addEventListener("keydown", e => { if (e.key === "Escape") { picker.hidden = true; panel.hidden = true; } });

let currentTab = "Style";
function drawPanel() {
  const tabs = document.createElement("div"), body = document.createElement("div");
  tabs.id = "tabs"; body.id = "body";
  for (const name of Object.keys(TABS)) {
    const b = button(name, () => { currentTab = name; drawPanel(); });
    if (name === currentTab) b.className = "active";
    tabs.append(b);
  }
  const special = { Studio: studio, Stickers: stickerTab };
  body.append(...(special[currentTab] ? special[currentTab]() : TABS[currentTab].map(control)));
  panel.replaceChildren(tabs, body);
}

function togglePanel() { panel.hidden = !panel.hidden; if (!panel.hidden) drawPanel(); }
function toggleClean() {
  const bar = $("bar");
  bar.hidden = !bar.hidden;
  panel.hidden = true;
  if (bar.hidden) toast("Press H or double-tap to bring controls back");
}
function toggleFull() {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
  else toast("Full screen is not supported here.");
}

$("play").onclick = togglePlay;
$("replay").onclick = replay;
$("record").onclick = toggleRecord;
$("full").onclick = toggleFull;
$("settings").onclick = togglePanel;
canvas.addEventListener("dblclick", () => $("bar").hidden = false);

const clock = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, "0")}`;
player.onplay = () => $("play").textContent = "❚❚";
player.onpause = () => $("play").textContent = "▶";
player.ontimeupdate = () => {
  $("seek").value = player.currentTime / player.duration * 100 || 0;
  $("time").textContent = clock(player.currentTime);
};
$("seek").oninput = e => { if (player.duration) player.currentTime = e.target.value / 100 * player.duration; };

addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT/.test(e.target.tagName)) return;
  const actions = { " ": togglePlay, r: replay, v: toggleRecord, f: toggleFull, s: togglePanel, h: toggleClean, m: openModes };
  const action = actions[e.key.toLowerCase()];
  if (action) { e.preventDefault(); if (document.activeElement.blur) document.activeElement.blur(); action(); }
});

// the bar fades out when you are not using it
let idleTimer;
function wake() {
  document.body.classList.remove("idle");
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { if (panel.hidden && !player.paused) document.body.classList.add("idle"); }, 3000);
}
["pointermove", "pointerdown", "keydown"].forEach(type => addEventListener(type, wake));
addEventListener("resize", () => { resize(); build(true); });

// start
try { applySettings(JSON.parse(localStorage.getItem(STORE)) || {}); } catch (e) {}
resize();
$("mode").textContent = (MODES[CONFIG.mode] || MODES.love).icon;
image.onload = () => { build(false); introStart = performance.now(); };
image.src = PHOTO;
requestAnimationFrame(frame);
