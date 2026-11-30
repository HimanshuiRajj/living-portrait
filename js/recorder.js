// Records the canvas and the song into a video file
let recorder = null;
const recordButton = document.getElementById("record");

function download(name, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

async function toggleRecord() {
  if (recorder) return recorder.stop();
  if (!window.MediaRecorder || !canvas.captureStream) return toast("This browser cannot record. Use Chrome, or your screen recorder.");

  player.currentTime = SONG && beats === SONG_BEATS ? CONFIG.songStart : 0;
  player.volume = CONFIG.volume;
  if (player.src) player.play().catch(() => {});
  replay();

  const stream = canvas.captureStream(30);
  try {
    const capture = player.captureStream || player.mozCaptureStream;
    capture.call(player).getAudioTracks().forEach(track => stream.addTrack(track));
  } catch (e) { toast("Recording without sound."); }

  const type = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/webm;codecs=vp9,opus", "video/webm"]
    .find(t => MediaRecorder.isTypeSupported(t));
  const parts = [];
  recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8e6 });
  recorder.ondataavailable = e => parts.push(e.data);
  recorder.onstop = () => {
    download("portrait." + (type.includes("mp4") ? "mp4" : "webm"), new Blob(parts, { type }));
    recorder = null;
    recordButton.classList.remove("active");
    player.pause();
    toast("Video saved");
  };
  recorder.start(500);
  recordButton.classList.add("active");
  toast("Recording... press the red button to stop");
}
