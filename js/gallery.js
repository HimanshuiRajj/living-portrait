// Sticker gallery: load ZIP packs or single files, tap one to put it on screen.
// Files stay in memory only, nothing is uploaded or saved.
const gallery = [];
const TYPES = { webm: "video/webm", webp: "image/webp", png: "image/png", gif: "image/gif", jpg: "image/jpeg" };

async function unzip(file) {
  const bytes = new Uint8Array(await file.arrayBuffer()), view = new DataView(bytes.buffer);
  let end = bytes.length - 22;                       // find the list of files at the end
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("not a zip");
  const files = [];
  let at = view.getUint32(end + 16, true);
  for (let i = 0; i < view.getUint16(end + 10, true); i++) {
    const method = view.getUint16(at + 10, true), size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true), local = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength));
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    const type = TYPES[name.split(".").pop().toLowerCase()];
    if (!type || (method !== 0 && method !== 8)) continue;
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    let data = new Blob([bytes.subarray(start, start + size)]);
    if (method === 8) data = await new Response(data.stream().pipeThrough(new DecompressionStream("deflate-raw"))).blob();
    files.push(new File([data], name.split("/").pop(), { type }));
  }
  return files;
}

async function loadIntoGallery(list) {
  let added = 0;
  for (const file of list) {
    try {
      const found = /\.zip$/i.test(file.name) ? await unzip(file) : [file];
      found.forEach(f => gallery.push({ file: f, url: URL.createObjectURL(f) }));
      added += found.length;
    } catch (e) { toast("Could not open " + file.name); }
  }
  toast(added ? added + " stickers loaded. Tap one to add it." : "No stickers found in that file.");
}

function galleryView() {
  const box = document.createElement("div");
  box.className = "thumbs";
  for (const item of gallery) {
    const isVideo = item.file.type.startsWith("video");
    const thumb = document.createElement(isVideo ? "video" : "img");
    thumb.src = item.url;
    if (isVideo) {
      Object.assign(thumb, { muted: true, loop: true, playsInline: true, preload: "metadata" });
      thumb.onpointerenter = () => thumb.play().catch(() => {});
      thumb.onpointerleave = () => thumb.pause();
    }
    thumb.onclick = () => addSticker(item.file);
    box.append(thumb);
  }
  return box;
}
