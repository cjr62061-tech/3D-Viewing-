// ===== CJR Studio - studio/audio.js =====
// Awaaz record, sound effect, video me awaaz jodna

let recorder = null, recChunks = [], recStart = 0;
let playingAudios = [];

function audioSheet(){
  const list = curProject.audio || [];
  openSheet(`
    <p class="sheetTitle">Awaaz</p>
    <p class="muted" style="margin-top:0">
      Awaaz frame ${curFrame() + 1} se shuru hogi.
      Dusre frame se chahiye toh pehle us frame par jao.</p>

    <button class="bigBtn" id="recBtn" onclick="toggleRecord()">
      Awaaz record karo</button>
    <button class="bigBtn alt" onclick="importAudio()">
      Gaana ya awaaz file se lao</button>
    <button class="bigBtn alt" onclick="sfxSheet()">
      Sound effect lagao</button>

    <h2 class="sec">Lagi hui awaaz</h2>
    ${list.length ? list.map((a, i) => `
      <div class="card" style="display:flex;gap:11px;align-items:center">
        <div style="flex:1;min-width:0">
          <b style="display:block;white-space:nowrap;overflow:hidden;
            text-overflow:ellipsis">${esc(a.name || "Awaaz")}</b>
          <span class="muted" style="font-size:13px">
            Frame ${(a.start || 0) + 1} se,
            ${(a.dur || 0).toFixed(1)} second</span>
        </div>
        <button class="smallBtn" onclick="hearAudio(${i})">Suno</button>
        <button class="smallBtn" onclick="audioMenu(${i})">Option</button>
      </div>`).join("")
      : `<p class="muted">Abhi koi awaaz nahi lagi hai.</p>`}

    <button class="bigBtn alt" onclick="closeSheet()">Band karo</button>
  `);
}

// ---------- Record ----------
async function toggleRecord(){
  if (recorder && recorder.state === "recording"){
    recorder.stop();
    return;
  }
  try {
    const stream = await navigator.mediaDevices
      .getUserMedia({ audio: true });
    recChunks = [];
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = e => {
      if (e.data.size) recChunks.push(e.data);
    };
    recorder.onstop = async () => {
      stream.getTracks().forEach(t => t.stop());
      const dur = (Date.now() - recStart) / 1000;
      const blob = new Blob(recChunks,
        { type: recorder.mimeType || "audio/webm" });
      const data = await blobToDataUrl(blob);
      addAudioTrack("Meri awaaz", data, dur);
      audioSheet();
      showToast("Awaaz lag gayi");
    };
    recStart = Date.now();
    recorder.start();
    const btn = document.getElementById("recBtn");
    if (btn){
      btn.textContent = "Band karo, record ho raha hai...";
      btn.style.background = "#c62828";
    }
  } catch(e){
    alert("Mic nahi khula.\n" +
          "Browser puche toh Allow dabana, aur site https par honi chahiye.");
  }
}

function blobToDataUrl(blob){
  return new Promise(res => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.readAsDataURL(blob);
  });
}

function addAudioTrack(name, data, dur){
  if (!curProject.audio) curProject.audio = [];
  curProject.audio.push({
    name: name, data: data,
    start: curFrame(), dur: dur || 0, volume: 1
  });
  saveCurProject();
  if (window.drawTimeline) drawTimeline();
}

// ---------- File se awaaz ----------
function importAudio(){
  pickFile("audio/*", async file => {
    if (file.size > 15 * 1048576)
      return alert("Awaaz 15 MB se badi hai.\n" +
                   "Chhoti wali lao, project phone me jama hota hai.");
    const data = await blobToDataUrl(file);
    const audio = new Audio(data);
    audio.onloadedmetadata = () => {
      addAudioTrack(file.name, data, audio.duration || 0);
      audioSheet();
      showToast("Awaaz lag gayi");
    };
    audio.onerror = () => showToast("Ye awaaz nahi chali");
  });
}

// ---------- Sound effect, app khud banata hai ----------
const SFX = [
  ["pop", "Pop"], ["ding", "Ghanti"], ["whoosh", "Hawa"],
  ["drum", "Dhol"], ["jump", "Koodna"], ["coin", "Sikka"],
  ["boom", "Dhamaka"], ["click", "Click"]
];
function sfxSheet(){
  openSheet(`
    <p class="sheetTitle">Sound effect</p>
    <p class="muted" style="margin-top:0">
      Dabate hi sunega aur frame ${curFrame() + 1} par lag jayega.</p>
    <div class="grid2">
      ${SFX.map(s => `
        <div class="tile" onclick="addSfx('${s[0]}','${s[1]}')">
          <b>${s[1]}</b><span>Dabao</span>
        </div>`).join("")}
    </div>
    <button class="bigBtn alt" onclick="audioSheet()"
      style="margin-top:14px">Peeche</button>
  `);
}

async function makeSfx(kind){
  const rate = 44100;
  const len = kind === "boom" || kind === "whoosh" ? 1 : 0.5;
  const ctx = new OfflineAudioContext(1, rate * len, rate);
  const gain = ctx.createGain();
  gain.connect(ctx.destination);
  const tone = (type, from, to, start, dur, vol) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, start);
    o.frequency.exponentialRampToValueAtTime(
      Math.max(1, to), start + dur);
    g.gain.setValueAtTime(vol, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);
    o.connect(g).connect(gain);
    o.start(start);
    o.stop(start + dur);
  };
  const noise = (start, dur, vol, freq) => {
    const buf = ctx.createBuffer(1, rate * dur, rate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++)
      d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(gain);
    src.start(start);
  };

  if (kind === "pop") tone("sine", 600, 150, 0, 0.15, 0.7);
  else if (kind === "ding") tone("sine", 1320, 1320, 0, 0.45, 0.5);
  else if (kind === "whoosh") noise(0, 0.9, 0.6, 900);
  else if (kind === "drum"){
    tone("sine", 160, 55, 0, 0.35, 0.9);
    noise(0, 0.08, 0.25, 3000);
  }
  else if (kind === "jump") tone("square", 250, 900, 0, 0.28, 0.25);
  else if (kind === "coin"){
    tone("square", 990, 990, 0, 0.09, 0.3);
    tone("square", 1320, 1320, 0.09, 0.3, 0.3);
  }
  else if (kind === "boom"){
    noise(0, 0.95, 0.95, 320);
    tone("sine", 90, 32, 0, 0.9, 0.9);
  }
  else if (kind === "click") noise(0, 0.05, 0.6, 6000);

  const rendered = await ctx.startRendering();
  return { blob: wavBlob(rendered), dur: len };
}

function wavBlob(buffer){
  const data = buffer.getChannelData(0);
  const rate = buffer.sampleRate;
  const bytes = 44 + data.length * 2;
  const out = new ArrayBuffer(bytes);
  const v = new DataView(out);
  const write = (off, s) => {
    for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i));
  };
  write(0, "RIFF"); v.setUint32(4, bytes - 8, true);
  write(8, "WAVEfmt "); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  write(36, "data"); v.setUint32(40, data.length * 2, true);
  let off = 44;
  for (let i = 0; i < data.length; i++, off += 2){
    const s = Math.max(-1, Math.min(1, data[i]));
    v.setInt16(off, s * 32767, true);
  }
  return new Blob([out], { type: "audio/wav" });
}

async function addSfx(kind, label){
  const made = await makeSfx(kind);
  const data = await blobToDataUrl(made.blob);
  addAudioTrack(label, data, made.dur);
  new Audio(data).play().catch(() => {});
  showToast(label + " lag gaya, frame " + (curFrame() + 1) + " par");
}

// ---------- Awaaz ke option ----------
function audioMenu(i){
  const a = (curProject.audio || [])[i];
  if (!a) return;
  openSheet(`
    <p class="sheetTitle">${esc(a.name || "Awaaz")}</p>
    <p class="muted">Frame ${(a.start || 0) + 1} se shuru,
      ${(a.dur || 0).toFixed(1)} second lambi.</p>
    <div class="sliderRow">
      <label>Awaaz kitni tez</label>
      <input type="range" min="0" max="1" step="0.05"
        value="${a.volume === undefined ? 1 : a.volume}"
        oninput="setAudioVolume(${i},this.value)">
      <output>${Math.round((a.volume === undefined ? 1 : a.volume) * 100)}%</output>
    </div>
    <button class="bigBtn alt" onclick="hearAudio(${i})">Suno</button>
    <button class="bigBtn alt" onclick="moveAudioHere(${i})">
      Is frame se shuru karo</button>
    <button class="bigBtn danger" onclick="deleteAudio(${i})">
      Hata do</button>
    <button class="bigBtn alt" onclick="audioSheet()">Peeche</button>
  `);
}
function setAudioVolume(i, v){
  curProject.audio[i].volume = parseFloat(v);
  saveCurProject();
}
function hearAudio(i){
  const a = curProject.audio[i];
  if (!a) return;
  const audio = new Audio(a.data);
  audio.volume = a.volume === undefined ? 1 : a.volume;
  audio.play().catch(() => showToast("Awaaz nahi chali"));
}
function moveAudioHere(i){
  curProject.audio[i].start = curFrame();
  saveCurProject();
  if (window.drawTimeline) drawTimeline();
  audioSheet();
  showToast("Ab frame " + (curFrame() + 1) + " se chalegi");
}
function deleteAudio(i){
  if (!confirm("Ye awaaz hata du?")) return;
  curProject.audio.splice(i, 1);
  saveCurProject();
  if (window.drawTimeline) drawTimeline();
  audioSheet();
}

// ---------- Play ke saath awaaz ----------
function playAudioTracks(){
  stopAudioPlay();
  if (!getSettings().sound) return;
  const from = curFrame() >= frameCount() - 1 ? 0 : curFrame();
  (curProject.audio || []).forEach(a => {
    const delay = ((a.start || 0) - from) / curProject.fps;
    if (delay < -0.1) return;
    const audio = new Audio(a.data);
    audio.volume = a.volume === undefined ? 1 : a.volume;
    const timer = setTimeout(() => {
      audio.play().catch(() => {});
    }, Math.max(0, delay * 1000));
    playingAudios.push({ audio: audio, timer: timer });
  });
}
function stopAudioPlay(){
  playingAudios.forEach(p => {
    clearTimeout(p.timer);
    try { p.audio.pause(); } catch(e){}
  });
  playingAudios = [];
}

// ---------- Video banate time awaaz jodna ----------
async function buildAudioStream(totalSec){
  const list = curProject.audio || [];
  if (!list.length) return null;
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const dest = ctx.createMediaStreamDestination();
  const now = ctx.currentTime + 0.05;

  for (const a of list){
    try {
      const buf = await (await fetch(a.data)).arrayBuffer();
      const decoded = await ctx.decodeAudioData(buf);
      const src = ctx.createBufferSource();
      src.buffer = decoded;
      const g = ctx.createGain();
      g.gain.value = a.volume === undefined ? 1 : a.volume;
      src.connect(g).connect(dest);
      src.start(now + (a.start || 0) / curProject.fps);
    } catch(e){}
  }
  return dest.stream;
}