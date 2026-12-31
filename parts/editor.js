// ===== CJR Studio - parts/editor.js =====
// Editor ka dhancha: upar 2D 3D ke button, beech me stage,
// neeche tool aur timeline

let ed = {
  tool: "pencil",       // pencil, brush, eraser, fill, line, shape, text, move
  color: "#111111",
  size: 6,
  opacity: 1,
  shape: "rect",
  playing: false,
  playTimer: null
};

function drawEditor(){
  if (!curProject) return go("home");
  const page = document.getElementById("page");
  page.className = "noPad";

  document.getElementById("topBar").innerHTML = `
    <button class="iconBtn" onclick="leaveEditor()">&#8592;</button>
    <div class="title" onclick="renameCurProject()"
      style="cursor:pointer">${esc(curProject.name)}</div>
    <button class="iconBtn" onclick="undoStep()" title="Undo">&#8630;</button>
    <button class="iconBtn" onclick="redoStep()" title="Redo">&#8631;</button>
    <button class="smallBtn on" onclick="exportSheet()">Export</button>`;

  page.innerHTML = `
    <div class="tabs">
      <button id="tab2d" onclick="switchTab('2d')">2D</button>
      <button id="tab3d" onclick="switchTab('3d')">3D</button>
    </div>

    <div class="stage" id="stage">
      <canvas id="onionCanvas"></canvas>
      <canvas id="canvas2d"></canvas>
      <div id="stage3d" style="position:absolute;inset:0;display:none"></div>
      <div id="stageMsg" style="position:absolute;left:0;right:0;top:14px;
        text-align:center;color:#9aa3b2;font-size:14px;
        pointer-events:none;padding:0 20px"></div>
    </div>

    <div id="toolArea"></div>
    <div class="timeline" id="timeline"></div>
  `;

  switchTab(curProject.tab || curProject.type || "2d");
}

function switchTab(tab){
  if (window.saveFrame2D) saveFrame2D();
  stopPlay();
  curProject.tab = tab;

  document.getElementById("tab2d").className = tab === "2d" ? "on" : "";
  document.getElementById("tab3d").className = tab === "3d" ? "on" : "";

  const c2 = document.getElementById("canvas2d");
  const onion = document.getElementById("onionCanvas");
  const s3 = document.getElementById("stage3d");
  const msg = document.getElementById("stageMsg");

  if (tab === "2d"){
    c2.style.display = "block";
    onion.style.display = "block";
    s3.style.display = "none";
    msg.textContent = "";
    if (window.stop3D) stop3D();
    if (window.init2D) init2D();
    if (window.drawTools2D) drawTools2D();
  } else {
    c2.style.display = "none";
    onion.style.display = "none";
    s3.style.display = "block";
    msg.textContent = curProject.modelName
      ? "" : "Neeche GLB dabakar apna 3D model lao";
    if (window.init3D) init3D();
    else msg.textContent = "3D wala hissa load ho raha hai...";
    if (window.drawTools3D) drawTools3D();
  }

  if (window.drawTimeline) drawTimeline();
  saveCurProject();
}

function stageMsg(text){
  const m = document.getElementById("stageMsg");
  if (m) m.textContent = text || "";
}

function leaveEditor(){
  if (window.saveFrame2D) saveFrame2D();
  stopPlay();
  if (window.stop3D) stop3D();
  saveCurProject();
  showToast("Project save ho gaya");
  go("projects");
}

function renameCurProject(){
  const name = prompt("Project ka naam", curProject.name);
  if (!name) return;
  curProject.name = name.trim();
  saveCurProject();
  drawEditor();
}

// ---------- Play, timeline.js chalata hai ----------
function togglePlay(){
  if (ed.playing) stopPlay();
  else if (window.startPlay) startPlay();
}
function stopPlay(){
  ed.playing = false;
  if (ed.playTimer){ clearInterval(ed.playTimer); ed.playTimer = null; }
  if (window.stopAudioPlay) stopAudioPlay();
  const b = document.getElementById("playBtn");
  if (b) b.innerHTML = "&#9654;";
}

// ---------- Undo Redo, draw2d.js rakhta hai ----------
function undoStep(){
  if (curProject.tab === "3d"){
    if (window.undo3D) undo3D();
  } else if (window.undo2D) undo2D();
}
function redoStep(){
  if (curProject.tab === "3d"){
    if (window.redo3D) redo3D();
  } else if (window.redo2D) redo2D();
}

// ---------- Frame ki jaankari ----------
function frameCount(){
  return (curProject.frames || []).length || 1;
}
function curFrame(){
  return curProject.frame || 0;
}
function gotoFrame(i){
  if (window.saveFrame2D) saveFrame2D();
  const total = frameCount();
  curProject.frame = Math.max(0, Math.min(total - 1, i));
  if (curProject.tab === "2d"){
    if (window.loadFrame2D) loadFrame2D();
  } else if (window.applyKeysAtFrame) applyKeysAtFrame();
  if (window.drawTimeline) drawTimeline();
  const box = document.querySelector(
    '.frameBox[data-i="' + curProject.frame + '"]');
  if (box) box.scrollIntoView({ behavior: "smooth",
    inline: "center", block: "nearest" });
}

// ---------- FPS ----------
function fpsSheet(){
  openSheet(`
    <p class="sheetTitle">Speed, FPS</p>
    <p class="muted">Ek second me kitne frame chalenge.
      12 par cartoon jaisa lagega, 24 par bilkul smooth.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0">
      ${[6, 8, 12, 15, 24, 30].map(f => `
        <button class="smallBtn ${curProject.fps === f ? "on" : ""}"
          onclick="setFps(${f})">${f} FPS</button>`).join("")}
    </div>
    <div class="sliderRow">
      <label>Apni speed</label>
      <input type="range" min="1" max="30" value="${curProject.fps}"
        oninput="setFps(this.value,true)">
      <output id="fpsOut">${curProject.fps}</output>
    </div>
    <p class="muted" id="fpsInfo"></p>
    <button class="bigBtn" onclick="closeSheet()">Ho gaya</button>
  `);
  fpsInfo();
}
function setFps(f, keepOpen){
  curProject.fps = parseInt(f, 10) || 12;
  saveCurProject();
  const out = document.getElementById("fpsOut");
  if (out) out.textContent = curProject.fps;
  fpsInfo();
  if (window.drawTimeline) drawTimeline();
  if (!keepOpen) fpsSheet();
}
function fpsInfo(){
  const el = document.getElementById("fpsInfo");
  if (!el) return;
  const sec = (frameCount() / curProject.fps).toFixed(1);
  el.textContent = frameCount() + " frame, kul " + sec + " second ka video.";
}

// ---------- Canvas ka size ----------
function sizeSheet(){
  const sizes = [
    [1280, 720, "YouTube, 16:9"],
    [720, 1280, "Reels Shorts, 9:16"],
    [1080, 1080, "Chauras, 1:1"],
    [854, 480, "Chhota, jaldi bane"]
  ];
  openSheet(`
    <p class="sheetTitle">Video ka size</p>
    ${sizes.map(s => `
      <button class="bigBtn ${curProject.w === s[0] &&
        curProject.h === s[1] ? "" : "alt"}"
        onclick="setSize(${s[0]},${s[1]})">
        ${s[2]}<br><span style="font-size:13px;font-weight:500">
        ${s[0]} x ${s[1]}</span></button>`).join("")}
    <p class="muted">Size badalne se drawing mit ti nahi hai,
      naye size me fit ho jati hai.</p>
  `);
}
function setSize(w, h){
  if (window.saveFrame2D) saveFrame2D();
  const old = curProject.frames || [];
  curProject.w = w;
  curProject.h = h;
  let left = old.length;
  if (!left){ closeSheet(); drawEditor(); return; }
  curProject.frames = old.map(src => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const x = c.getContext("2d");
    x.fillStyle = curProject.bg || "#ffffff";
    x.fillRect(0, 0, w, h);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(w / img.width, h / img.height);
      const dw = img.width * scale, dh = img.height * scale;
      x.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      const i = old.indexOf(src);
      curProject.frames[i] = c.toDataURL("image/png");
      if (--left === 0){ saveCurProject(); drawEditor(); }
    };
    img.src = src;
    return src;
  });
  closeSheet();
  showToast("Size badal raha hai...");
}