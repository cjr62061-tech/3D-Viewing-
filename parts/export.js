// ===== CJR Studio - parts/export.js =====
// Video banana, photo, share, Community me daalna

let lastVideoBlob = null;
let lastVideoUrl = "";

function exportSheet(){
  const sec = (frameCount() / curProject.fps).toFixed(1);
  openSheet(`
    <p class="sheetTitle">Export</p>
    <p class="muted" style="margin-top:0">
      ${frameCount()} frame, ${curProject.fps} FPS, kul ${sec} second.
      ${curProject.tab === "3d" ? "3D wala hissa record hoga."
                                : "2D wala hissa record hoga."}</p>

    <button class="bigBtn" onclick="makeVideo()">Video banao</button>
    <button class="bigBtn alt" onclick="savePhoto()">
      Is frame ki photo rakho</button>
    <button class="bigBtn alt" onclick="closeSheet();sizeSheet()">
      Video ka size badlo</button>
    <button class="bigBtn alt" onclick="closeSheet();fpsSheet()">
      Speed, FPS badlo</button>

    <div id="exportBox" style="margin-top:14px"></div>
  `);
}

function videoMime(){
  const list = [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/mp4",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm"
  ];
  for (const m of list)
    if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m;
  return "";
}

// ---------- Video banana ----------
async function makeVideo(){
  if (!window.MediaRecorder)
    return alert("Is browser me video nahi ban payega.\n" +
                 "Chrome me kholo, waha banega.");
  if (window.saveFrame2D) saveFrame2D();
  stopPlay();

  const box = document.getElementById("exportBox");
  const mime = videoMime();
  const ext = mime.includes("mp4") ? "mp4" : "webm";

  const out = document.createElement("canvas");
  out.width = curProject.w;
  out.height = curProject.h;
  const ctx = out.getContext("2d");

  const stream = out.captureStream(curProject.fps);

  // Awaaz jodo, audio.js dega
  if (window.buildAudioStream){
    try {
      const audioStream = await buildAudioStream(
        frameCount() / curProject.fps);
      if (audioStream)
        audioStream.getAudioTracks().forEach(t => stream.addTrack(t));
    } catch(e){}
  }

  const chunks = [];
  const rec = new MediaRecorder(stream, {
    mimeType: mime || undefined,
    videoBitsPerSecond: 6000000
  });
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };

  const done = new Promise(res => rec.onstop = res);
  rec.start(200);

  const total = frameCount();
  const wait = 1000 / curProject.fps;

  for (let i = 0; i < total; i++){
    box.innerHTML = `
      <p class="muted">Video ban raha hai, frame ${i + 1} / ${total}</p>
      <div style="height:9px;border-radius:99px;background:#242a36">
        <div style="height:9px;border-radius:99px;background:#4f7cff;
          width:${Math.round((i + 1) / total * 100)}%"></div>
      </div>`;
    await drawExportFrame(ctx, i);
    await new Promise(r => setTimeout(r, wait));
  }

  // Aakhiri frame thodi der ruke
  await new Promise(r => setTimeout(r, 250));
  rec.stop();
  await done;
  if (window.stopAudioPlay) stopAudioPlay();

  lastVideoBlob = new Blob(chunks, { type: mime || "video/webm" });
  if (lastVideoUrl) URL.revokeObjectURL(lastVideoUrl);
  lastVideoUrl = URL.createObjectURL(lastVideoBlob);
  const mb = (lastVideoBlob.size / 1048576).toFixed(1);

  box.innerHTML = `
    <video src="${lastVideoUrl}" controls playsinline
      style="width:100%;border-radius:14px;background:#000"></video>
    <p class="muted">Video taiyaar hai, ${mb} MB, ${ext.toUpperCase()} file.
      ${ext === "webm"
        ? "WhatsApp par bhejne me dikkat aaye toh Community me daal do, waha chalega."
        : ""}</p>
    <button class="bigBtn" onclick="downloadVideo('${ext}')">
      Phone me rakho</button>
    <button class="bigBtn alt" onclick="shareVideo('${ext}')">
      Share karo</button>
    <button class="bigBtn alt" onclick="postVideoToCommunity('${ext}')">
      Community me daalo</button>
  `;
  gotoFrame(0);
}

function drawExportFrame(ctx, i){
  return new Promise(res => {
    ctx.fillStyle = curProject.tab === "3d"
      ? skyColor(env().sky) : (curProject.bg || "#ffffff");
    if (env().custom) ctx.fillStyle = env().custom;
    ctx.fillRect(0, 0, curProject.w, curProject.h);

    if (curProject.tab === "3d"){
      curProject.frame = i;
      if (window.applyKeysAtFrame) applyKeysAtFrame();
      if (window.render3DOnce) render3DOnce();
      const src = window.get3DCanvas ? get3DCanvas() : null;
      if (src) ctx.drawImage(src, 0, 0, curProject.w, curProject.h);
      if (window.drawTimeline) drawTimeline();
      res();
      return;
    }
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, curProject.w, curProject.h);
      curProject.frame = i;
      if (window.loadFrame2D) loadFrame2D();
      if (window.drawTimeline) drawTimeline();
      res();
    };
    img.onerror = () => res();
    img.src = curProject.frames[i];
  });
}

function safeName(){
  return (curProject.name || "cjr-studio")
    .replace(/[^\w\- ]/g, "").trim().replace(/\s+/g, "-") || "cjr-studio";
}
function downloadVideo(ext){
  if (!lastVideoBlob) return;
  const a = document.createElement("a");
  a.href = lastVideoUrl;
  a.download = safeName() + "." + ext;
  a.click();
  showToast("Video phone me ja raha hai");
}
async function shareVideo(ext){
  if (!lastVideoBlob) return;
  const file = new File([lastVideoBlob], safeName() + "." + ext,
    { type: lastVideoBlob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })){
    try {
      await navigator.share({ files: [file],
        title: curProject.name,
        text: "CJR Studio me banaya hai" });
    } catch(e){}
  } else {
    downloadVideo(ext);
    showToast("Share nahi hua, video download kar diya");
  }
}

// ---------- Photo ----------
async function savePhoto(){
  if (window.saveFrame2D) saveFrame2D();
  const out = document.createElement("canvas");
  out.width = curProject.w;
  out.height = curProject.h;
  await drawExportFrame(out.getContext("2d"), curFrame());
  const a = document.createElement("a");
  a.href = out.toDataURL("image/png");
  a.download = safeName() + "-frame" + (curFrame() + 1) + ".png";
  a.click();
  showToast("Photo phone me ja rahi hai");
}

// ---------- Community me daalna ----------
async function postVideoToCommunity(ext){
  if (!lastVideoBlob) return;
  if (lastVideoBlob.size > 40 * 1048576)
    return alert("Video 40 MB se bada hai.\n" +
                 "Frame kam karo ya size chhota karo, phir banao.");
  const box = document.getElementById("exportBox");
  box.innerHTML = `<p class="muted">Community me ja raha hai, ruko...</p>`;
  try {
    const url = await uploadBlobToStorage(
      lastVideoBlob, safeName() + "." + ext, "posts");
    const thumb = curProject.frames && curProject.frames[0]
      ? curProject.frames[0] : "";
    closeSheet();
    go("community");
    setTimeout(() => {
      if (window.newPostSheet)
        newPostSheet(thumb, curProject.name, url, "video");
    }, 350);
  } catch(e){
    box.innerHTML = `<p class="muted">
      Video nahi gaya. Internet dekho, aur Firebase me
      Storage chalu hai ya nahi ye bhi dekho.</p>`;
  }
}