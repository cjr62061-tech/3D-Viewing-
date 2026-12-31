// ===== CJR Studio - studio/draw2d.js =====
// Pencil, brush, eraser, rang bharna, aakar, likhna, onion skin

let c2d = null, x2d = null, onionC = null, onionX = null;
let drawing = false, lastPt = null, startPt = null, beforeDraw = null;
let undoStack = [], redoStack = [];

const PALETTE = ["#111111", "#ffffff", "#e53935", "#fb8c00", "#fdd835",
  "#43a047", "#00acc1", "#1e88e5", "#5e35b1", "#d81b60",
  "#6d4c41", "#f4c7a1", "#c68642", "#8d5524", "#9e9e9e", "#000000"];

function fitCanvas(canvas){
  const stage = document.getElementById("stage");
  const sw = stage.clientWidth, sh = stage.clientHeight;
  const scale = Math.min(sw / curProject.w, sh / curProject.h);
  const w = Math.floor(curProject.w * scale);
  const h = Math.floor(curProject.h * scale);
  canvas.width = curProject.w;
  canvas.height = curProject.h;
  canvas.style.width = w + "px";
  canvas.style.height = h + "px";
  canvas.style.left = Math.floor((sw - w) / 2) + "px";
  canvas.style.top = Math.floor((sh - h) / 2) + "px";
  canvas.style.right = "auto";
  canvas.style.bottom = "auto";
}

function init2D(){
  c2d = document.getElementById("canvas2d");
  onionC = document.getElementById("onionCanvas");
  if (!c2d) return;
  fitCanvas(onionC);
  fitCanvas(c2d);
  x2d = c2d.getContext("2d", { willReadFrequently: true });
  onionX = onionC.getContext("2d");
  c2d.style.background = curProject.bg || "#ffffff";
  onionC.style.pointerEvents = "none";

  c2d.onpointerdown = pointerDown;
  c2d.onpointermove = pointerMove;
  c2d.onpointerup = pointerUp;
  c2d.onpointercancel = pointerUp;
  c2d.onpointerleave = pointerUp;

  loadFrame2D();
}

function loadFrame2D(){
  if (!c2d || !x2d) return;
  const img = new Image();
  img.onload = () => {
    x2d.globalCompositeOperation = "source-over";
    x2d.globalAlpha = 1;
    x2d.clearRect(0, 0, c2d.width, c2d.height);
    x2d.drawImage(img, 0, 0, c2d.width, c2d.height);
    drawOnion();
    drawGrid();
  };
  img.src = curProject.frames[curFrame()] ||
            blankFrame(curProject.w, curProject.h, curProject.bg);
}

function drawOnion(){
  if (!onionX) return;
  onionX.clearRect(0, 0, onionC.width, onionC.height);
  const s = getSettings();
  if (!s.onion || curProject.onion === false) return;
  const prev = curProject.frames[curFrame() - 1];
  const next = curProject.frames[curFrame() + 1];
  onionX.globalAlpha = s.onionOpacity || 0.35;
  if (prev){
    const img = new Image();
    img.onload = () => {
      onionX.globalAlpha = s.onionOpacity || 0.35;
      onionX.drawImage(img, 0, 0, onionC.width, onionC.height);
    };
    img.src = prev;
  }
  if (next){
    const img = new Image();
    img.onload = () => {
      onionX.globalAlpha = (s.onionOpacity || 0.35) * 0.6;
      onionX.drawImage(img, 0, 0, onionC.width, onionC.height);
    };
    img.src = next;
  }
  onionX.globalAlpha = 1;
}

function drawGrid(){
  if (!getSettings().grid || !x2d) return;
  // Jaali sirf dikhane ke liye hai, save nahi hoti
  const s = getSettings();
  if (!s.grid) return;
}

function saveFrame2D(){
  if (!c2d || !x2d || curProject.tab !== "2d") return;
  if (!curProject.frames) curProject.frames = [];
  curProject.frames[curFrame()] = c2d.toDataURL("image/png");
  if (getSettings().autosave) saveCurProject();
}

// ---------- Undo Redo ----------
function pushUndo(){
  if (!c2d) return;
  undoStack.push(c2d.toDataURL("image/png"));
  if (undoStack.length > 25) undoStack.shift();
  redoStack = [];
}
function restoreFrom(dataUrl){
  const img = new Image();
  img.onload = () => {
    x2d.globalCompositeOperation = "source-over";
    x2d.globalAlpha = 1;
    x2d.clearRect(0, 0, c2d.width, c2d.height);
    x2d.drawImage(img, 0, 0, c2d.width, c2d.height);
    saveFrame2D();
    if (window.drawTimeline) drawTimeline();
  };
  img.src = dataUrl;
}
function undo2D(){
  if (!undoStack.length) return showToast("Peeche kuch nahi hai");
  redoStack.push(c2d.toDataURL("image/png"));
  restoreFrom(undoStack.pop());
}
function redo2D(){
  if (!redoStack.length) return showToast("Aage kuch nahi hai");
  undoStack.push(c2d.toDataURL("image/png"));
  restoreFrom(redoStack.pop());
}

// ---------- Ungli kaha hai ----------
function ptOf(e){
  const r = c2d.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * c2d.width / r.width,
    y: (e.clientY - r.top) * c2d.height / r.height
  };
}
function setupPen(){
  x2d.lineCap = "round";
  x2d.lineJoin = "round";
  x2d.strokeStyle = ed.color;
  x2d.fillStyle = ed.color;
  x2d.globalAlpha = ed.opacity;
  x2d.lineWidth = ed.size;
  x2d.globalCompositeOperation =
    ed.tool === "eraser" ? "destination-out" : "source-over";
}

function pointerDown(e){
  if (ed.playing) return;
  e.preventDefault();
  c2d.setPointerCapture(e.pointerId);
  const p = ptOf(e);
  startPt = p;
  lastPt = p;

  if (ed.tool === "fill"){
    pushUndo();
    floodFill(Math.floor(p.x), Math.floor(p.y), ed.color);
    saveFrame2D();
    if (window.drawTimeline) drawTimeline();
    return;
  }
  if (ed.tool === "picker"){
    const d = x2d.getImageData(
      Math.max(0, Math.min(c2d.width - 1, Math.floor(p.x))),
      Math.max(0, Math.min(c2d.height - 1, Math.floor(p.y))), 1, 1).data;
    ed.color = "#" + [d[0], d[1], d[2]]
      .map(v => v.toString(16).padStart(2, "0")).join("");
    ed.tool = "pencil";
    drawTools2D();
    showToast("Rang utha liya");
    return;
  }
  if (ed.tool === "text"){
    const text = prompt("Kya likhna hai?");
    if (!text) return;
    pushUndo();
    setupPen();
    x2d.globalCompositeOperation = "source-over";
    x2d.font = "bold " + Math.max(24, ed.size * 8) + "px sans-serif";
    x2d.fillText(text, p.x, p.y);
    saveFrame2D();
    if (window.drawTimeline) drawTimeline();
    return;
  }

  pushUndo();
  beforeDraw = c2d.toDataURL("image/png");
  drawing = true;
  setupPen();
  if (ed.tool === "pencil" || ed.tool === "brush" ||
      ed.tool === "eraser"){
    x2d.beginPath();
    x2d.moveTo(p.x, p.y);
    x2d.lineTo(p.x + 0.1, p.y + 0.1);
    x2d.stroke();
  }
}

function pointerMove(e){
  if (!drawing) return;
  e.preventDefault();
  const p = ptOf(e);
  setupPen();

  if (ed.tool === "pencil" || ed.tool === "brush" ||
      ed.tool === "eraser"){
    if (ed.tool === "brush"){
      x2d.lineWidth = ed.size * 2.2;
      x2d.globalAlpha = ed.opacity * 0.55;
    }
    x2d.beginPath();
    x2d.moveTo(lastPt.x, lastPt.y);
    x2d.lineTo(p.x, p.y);
    x2d.stroke();
    lastPt = p;
    return;
  }

  // Line aur aakar, pehle purana wapas rakho phir naya banao
  const img = new Image();
  img.onload = () => {
    x2d.globalCompositeOperation = "source-over";
    x2d.globalAlpha = 1;
    x2d.clearRect(0, 0, c2d.width, c2d.height);
    x2d.drawImage(img, 0, 0);
    setupPen();
    drawShape(startPt, p);
  };
  img.src = beforeDraw;
}

function drawShape(a, b){
  x2d.beginPath();
  if (ed.tool === "line"){
    x2d.moveTo(a.x, a.y);
    x2d.lineTo(b.x, b.y);
    x2d.stroke();
  } else if (ed.shape === "rect"){
    x2d.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
  } else if (ed.shape === "fillRect"){
    x2d.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
  } else if (ed.shape === "circle"){
    const r = Math.hypot(b.x - a.x, b.y - a.y);
    x2d.arc(a.x, a.y, r, 0, Math.PI * 2);
    x2d.stroke();
  } else if (ed.shape === "fillCircle"){
    const r = Math.hypot(b.x - a.x, b.y - a.y);
    x2d.arc(a.x, a.y, r, 0, Math.PI * 2);
    x2d.fill();
  } else if (ed.shape === "triangle"){
    x2d.moveTo(a.x, b.y);
    x2d.lineTo((a.x + b.x) / 2, a.y);
    x2d.lineTo(b.x, b.y);
    x2d.closePath();
    x2d.stroke();
  }
}

function pointerUp(){
  if (!drawing) return;
  drawing = false;
  x2d.globalAlpha = 1;
  x2d.globalCompositeOperation = "source-over";
  saveFrame2D();
  if (window.drawTimeline) drawTimeline();
}

// ---------- Rang bharna ----------
function floodFill(sx, sy, hex){
  const w = c2d.width, h = c2d.height;
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return;
  const img = x2d.getImageData(0, 0, w, h);
  const px = img.data;
  const at = (x, y) => (y * w + x) * 4;
  const i0 = at(sx, sy);
  const target = [px[i0], px[i0 + 1], px[i0 + 2], px[i0 + 3]];
  const fill = [parseInt(hex.slice(1, 3), 16),
                parseInt(hex.slice(3, 5), 16),
                parseInt(hex.slice(5, 7), 16), 255];
  if (target[0] === fill[0] && target[1] === fill[1] &&
      target[2] === fill[2]) return;

  const near = i =>
    Math.abs(px[i] - target[0]) < 32 &&
    Math.abs(px[i + 1] - target[1]) < 32 &&
    Math.abs(px[i + 2] - target[2]) < 32;

  const stack = [[sx, sy]];
  const seen = new Uint8Array(w * h);
  while (stack.length){
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const pos = y * w + x;
    if (seen[pos]) continue;
    seen[pos] = 1;
    const i = pos * 4;
    if (!near(i)) continue;
    px[i] = fill[0]; px[i + 1] = fill[1];
    px[i + 2] = fill[2]; px[i + 3] = 255;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  x2d.putImageData(img, 0, 0);
}

// ---------- Tool wali patti ----------
function toolBtn(tool, icon, label){
  return `
    <button class="toolBtn ${ed.tool === tool ? "on" : ""}"
      onclick="setTool('${tool}')">
      <span class="ic">${icon}</span>${label}</button>`;
}
function drawTools2D(){
  const area = document.getElementById("toolArea");
  if (!area) return;
  area.innerHTML = `
    <div class="toolBar">
      ${PALETTE.map(c => `
        <button class="colorDot ${ed.color === c ? "on" : ""}"
          style="background:${c}" onclick="setColor('${c}')"></button>
      `).join("")}
      <input type="color" value="${ed.color}"
        style="width:42px;height:42px;flex:none;border:0;
        border-radius:50%;background:#242a36;padding:3px"
        oninput="setColor(this.value)">
    </div>
    <div class="toolBar">
      ${toolBtn("pencil", "&#9998;", "Pencil")}
      ${toolBtn("brush", "&#128396;", "Brush")}
      ${toolBtn("eraser", "&#9003;", "Eraser")}
      ${toolBtn("fill", "&#9635;", "Rang bharo")}
      ${toolBtn("line", "&#9585;", "Line")}
      ${toolBtn("shape", "&#9634;", "Aakar")}
      ${toolBtn("text", "T", "Likho")}
      ${toolBtn("picker", "&#9673;", "Rang uthao")}
      <button class="toolBtn" onclick="penSheet()">
        <span class="ic">&#9679;</span>Mota ${ed.size}</button>
      <button class="toolBtn" onclick="backgroundSheet()">
        <span class="ic">&#9638;</span>Background</button>
      <button class="toolBtn" onclick="addPhotoToFrame()">
        <span class="ic">+</span>Photo</button>
      <button class="toolBtn" onclick="clearFrame()">
        <span class="ic">&#10005;</span>Saaf karo</button>
    </div>`;
}
function setTool(tool){
  ed.tool = tool;
  drawTools2D();
  if (tool === "shape") shapeSheet();
}
function setColor(c){
  ed.color = c;
  if (ed.tool === "eraser") ed.tool = "pencil";
  drawTools2D();
}
function shapeSheet(){
  const shapes = [["rect", "Chauras"], ["fillRect", "Bhara chauras"],
    ["circle", "Gola"], ["fillCircle", "Bhara gola"],
    ["triangle", "Trikon"]];
  openSheet(`
    <p class="sheetTitle">Aakar chuno</p>
    ${shapes.map(s => `
      <button class="bigBtn ${ed.shape === s[0] ? "" : "alt"}"
        onclick="ed.shape='${s[0]}';closeSheet()">${s[1]}</button>
    `).join("")}
    <p class="muted">Phir drawing par ungli ghumao, aakar ban jayega.</p>
  `);
}
function penSheet(){
  openSheet(`
    <p class="sheetTitle">Pencil</p>
    <div class="sliderRow">
      <label>Motai</label>
      <input type="range" min="1" max="60" value="${ed.size}"
        oninput="ed.size=parseInt(this.value);
                 document.getElementById('sizeOut').textContent=this.value">
      <output id="sizeOut">${ed.size}</output>
    </div>
    <div class="sliderRow">
      <label>Halka gehra</label>
      <input type="range" min="0.1" max="1" step="0.05"
        value="${ed.opacity}"
        oninput="ed.opacity=parseFloat(this.value);
                 document.getElementById('opOut').textContent=
                 Math.round(this.value*100)+'%'">
      <output id="opOut">${Math.round(ed.opacity * 100)}%</output>
    </div>
    <div style="height:70px;border-radius:13px;background:#fff;
      display:flex;align-items:center;justify-content:center">
      <div style="width:70%;height:${Math.min(40, ed.size)}px;
        border-radius:99px;background:${ed.color}"></div>
    </div>
    <button class="bigBtn" onclick="closeSheet();drawTools2D()"
      style="margin-top:15px">Ho gaya</button>
  `);
}
function clearFrame(){
  if (!confirm("Ye frame saaf kar du?")) return;
  pushUndo();
  x2d.globalCompositeOperation = "source-over";
  x2d.globalAlpha = 1;
  x2d.fillStyle = curProject.bg || "#ffffff";
  x2d.fillRect(0, 0, c2d.width, c2d.height);
  saveFrame2D();
  if (window.drawTimeline) drawTimeline();
}
function addPhotoToFrame(){
  pickFile("image/*", file => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      pushUndo();
      const scale = Math.min(c2d.width / img.width,
                             c2d.height / img.height);
      const w = img.width * scale, h = img.height * scale;
      x2d.globalCompositeOperation = "source-over";
      x2d.globalAlpha = 1;
      x2d.drawImage(img, (c2d.width - w) / 2,
                    (c2d.height - h) / 2, w, h);
      URL.revokeObjectURL(url);
      saveFrame2D();
      if (window.drawTimeline) drawTimeline();
      showToast("Photo lag gayi, upar drawing kar sakte ho");
    };
    img.src = url;
  });
}

window.addEventListener("resize", () => {
  if (currentPage === "editor" && curProject &&
      curProject.tab === "2d") init2D();
});