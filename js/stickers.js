// Your own stickers: PNG, GIF, WebP or WebM files. Drag them to move.
const stickers = [];
let dragging = null;

async function addSticker(file) {
  const sticker = { x: 0.15 + (stickers.length % 4) * 0.23, y: 0.2, w: 1, h: 1, source: null };
  const url = URL.createObjectURL(file);
  try {
    if (file.type.startsWith("video") || /\.webm$/i.test(file.name)) {
      const v = document.createElement("video");
      Object.assign(v, { src: url, muted: true, loop: true, playsInline: true });
      await new Promise((ok, fail) => { v.onloadeddata = ok; v.onerror = fail; });
      await v.play();
      sticker.w = v.videoWidth; sticker.h = v.videoHeight;
      sticker.source = () => v;
    } else {
      const img = new Image();
      img.src = url;
      await img.decode();
      sticker.w = img.naturalWidth || 200; sticker.h = img.naturalHeight || 200;
      sticker.source = () => img;
      // animated GIF / WebP need to be split into frames
      if (window.ImageDecoder && /gif|webp/.test(file.type)) {
        const decoder = new ImageDecoder({ data: await file.arrayBuffer(), type: file.type });
        await decoder.completed;
        await decoder.tracks.ready;
        const count = Math.min(decoder.tracks.selectedTrack.frameCount, 120), frames = [];
        let total = 0;
        for (let i = 0; i < count; i++) {
          const { image: frame } = await decoder.decode({ frameIndex: i });
          total += (frame.duration || 100000) / 1000;
          frames.push({ picture: await createImageBitmap(frame), end: total });
          frame.close();
        }
        if (frames.length > 1) sticker.source = t => frames.find(f => f.end > t % total).picture;
      }
    }
    stickers.push(sticker);
    toast("Sticker added. Drag it to move.");
  } catch (e) {
    toast("Could not open " + file.name + ". Use PNG, GIF, WebP or WebM.");
  }
}

const stickerBox = s => {
  const size = CONFIG.stickerSize, k = size / Math.max(s.w, s.h);
  return { x: s.x * W, y: s.y * H, w: s.w * k, h: s.h * k };
};

function drawStickers(t, beat) {
  ctx.globalAlpha = 1;
  stickers.forEach((s, i) => {
    const b = stickerBox(s), grow = 1 + 0.12 * beat;
    const bob = s === dragging ? 0 : Math.sin(t / 600 + i) * 6;
    ctx.drawImage(s.source(t), b.x - b.w * grow / 2, b.y + bob - b.h * grow / 2, b.w * grow, b.h * grow);
  });
}

canvas.addEventListener("pointerdown", e => {
  dragging = [...stickers].reverse().find(s => {
    const b = stickerBox(s);
    return Math.abs(e.offsetX - b.x) < b.w / 2 && Math.abs(e.offsetY - b.y) < b.h / 2;
  }) || null;
  if (dragging) canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", e => {
  if (dragging) { dragging.x = e.offsetX / W; dragging.y = e.offsetY / H; }
});
["pointerup", "pointercancel"].forEach(type => canvas.addEventListener(type, () => dragging = null));
