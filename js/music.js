// Music player and beat sync
const player = SONG ? new Audio(SONG) : new Audio();
player.loop = true;
let beats = SONG_BEATS;          // 50 values per second

// current beat strength
function beatNow() {
  if (player.paused) return 0;
  const i = Math.floor((player.currentTime + CONFIG.beatDelay) * 50);
  return (beats[i] || 0) / 99 * CONFIG.beatPower;
}

// find the beats of a song you upload
async function findBeats(file) {
  const audio = new AudioContext();
  const sound = await audio.decodeAudioData(await file.arrayBuffer());
  audio.close();
  const off = new OfflineAudioContext(1, Math.ceil(sound.duration * 8000), 8000);
  const source = off.createBufferSource(), low = off.createBiquadFilter();
  source.buffer = sound;
  low.type = "lowpass"; low.frequency.value = 150;       // bass and drums only
  source.connect(low).connect(off.destination);
  source.start();
  const data = (await off.startRendering()).getChannelData(0);
  const rms = [];
  for (let i = 0; i + 160 <= data.length; i += 160) {
    let sum = 0;
    for (let j = i; j < i + 160; j++) sum += data[j] * data[j];
    rms.push(Math.sqrt(sum / 160));
  }
  const rise = rms.map((v, i) => {
    const before = rms.slice(Math.max(0, i - 20), i);
    return before.length ? Math.max(0, v - before.reduce((a, b) => a + b) / before.length) : 0;
  });
  const top = [...rise].sort((a, b) => a - b)[Math.floor(rise.length * 0.97)] || 1;
  let level = 0;
  return rise.map(v => Math.round((level = Math.max(Math.min(1, v / top), level * 0.88)) * 99));
}

async function loadSong(file) {
  player.pause();
  beats = [];
  player.src = URL.createObjectURL(file);
  player.play().catch(() => toast("This audio file could not be played."));
  try { beats = await findBeats(file); toast("Beat sync ready"); }
  catch (e) { toast("Could not read the beats of this file. Try an MP3."); }
}

async function togglePlay() {
  if (!player.src) {                       // no song yet: ask for one
    const input = document.createElement("input");
    input.type = "file"; input.accept = "audio/*";
    input.onchange = () => { if (input.files[0]) { replay(); loadSong(input.files[0]); } };
    return input.click();
  }
  if (!player.paused) return player.pause();
  if (player.currentTime === 0) {
    replay();
    if (beats === SONG_BEATS) player.currentTime = CONFIG.songStart;
  }
  player.volume = CONFIG.volume;
  try { await player.play(); } catch (e) { toast("The song could not be played."); }
}
