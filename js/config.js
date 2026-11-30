// ===== ALL DEFAULT SETTINGS =====
// Change a value, save the file, refresh the page.
// Note: the app remembers panel changes in the browser. Use Studio > Reset to load this file again.
const CONFIG = {
  // Occasion
  mode: "love",
  personName: "",
  effect: "none",        // "none", "confetti", "party", "fireworks", "rain", "petals", "stars", "sparkles"
  intro: "heart",        // "heart", "star", "circle", "text"
  introText: "LOVE",
  stickerSize: 130,

  // Format
  format: "fill",        // "fill", "9:16", "1:1", "16:9"

  // Symbols
  chars: "♥♡♥LOVE♥",
  shape: "symbol",       // "symbol", "heart", "circle", "square"
  columns: 140,
  spacingX: 1,
  spacingY: 1,
  size: 1.3,
  changeSpeed: 0.004,

  // Photo
  scale: 0.82,
  moveX: 0,
  moveY: -50,
  brightness: 1.12,
  contrast: 1.15,
  detail: 1.2,
  backGlow: 0.38,

  // Colors
  color: "#ff9ebb",
  background: "#14030a",
  originalColors: false,
  glowColor: "#b0215a",
  glow: 0.45,

  // Love effects
  caption: "You & Me {name} ♥",
  subCaption: "every line of code is you",
  captionSize: 34,
  captionColor: "#ffffff",
  floatEmoji: "hearts",  // "hearts" or any emoji, "none" = off
  heartCount: 35,
  heartSize: 14,
  heartSpeed: 0.7,
  heartColor: "#ff4d7e",
  heartIntro: 3,         // seconds, 0 = off

  // Music
  songStart: 45,         // second where the default song begins
  volume: 0.9,
  beatPower: 1,
  beatDelay: 0,

  // Cursor
  cursorEmoji: "💖",
  cursorSize: 36,
  cursorTrail: 14,
  cursorShape: "heart",  // "circle", "heart", "star", "square", "diamond"
  circleSize: 70,
  circleForce: 6,
  showCircle: true,

  // Motion
  wave: 1.2,
  zoom: 0.025,
  returnSpeed: 0.02,
  friction: 0.85,
};
