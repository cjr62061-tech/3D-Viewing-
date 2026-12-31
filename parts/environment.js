// ===== CJR Studio - parts/environment.js =====
// Aasman, zameen, dhund, suraj, background ka rang

const SKIES = [
  ["day",    "Din",        "#87b7e8"],
  ["sunset", "Shaam",      "#f2a65a"],
  ["night",  "Raat",       "#10162b"],
  ["cloudy", "Badal",      "#9aa5b1"],
  ["studio", "Studio",     "#2a2f3a"],
  ["green",  "Hara parda", "#00b140"],
  ["white",  "Safed",      "#ffffff"],
  ["black",  "Kaala",      "#000000"]
];

function env(){
  if (!curProject.env)
    curProject.env = { sky: "day", ground: true, fog: 0, sun: 1 };
  return curProject.env;
}
function skyColor(name){
  const s = SKIES.find(x => x[0] === name);
  return s ? s[2] : "#87b7e8";
}

function environmentSheet(){
  const e = env();
  openSheet(`
    <p class="sheetTitle">Mahol, Environment</p>

    <b>Aasman</b>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);
      gap:9px;margin:11px 0 18px">
      ${SKIES.map(s => `
        <button onclick="setSky('${s[0]}')"
          style="border:3px solid ${e.sky === s[0] ? "#4f7cff" : "#2c313d"};
          border-radius:13px;padding:0;overflow:hidden;background:#1a1e27;
          color:#e8eaed;font-size:12px;font-weight:700">
          <span style="display:block;height:42px;background:${s[2]}"></span>
          <span style="display:block;padding:6px 2px">${s[1]}</span>
        </button>`).join("")}
    </div>

    <button class="setRow" onclick="toggleGround()">
      <span class="info">Zameen
        <span>Model ke neeche zameen aur uski parchaai</span></span>
      <span class="switch ${e.ground ? "on" : ""}"></span>
    </button>

    <div class="sliderRow">
      <label>Suraj ki roshni</label>
      <input type="range" min="0" max="3" step="0.1" value="${e.sun}"
        oninput="setSun(this.value)">
      <output id="sunOut">${Number(e.sun).toFixed(1)}</output>
    </div>

    <div class="sliderRow">
      <label>Dhund</label>
      <input type="range" min="0" max="1" step="0.05" value="${e.fog}"
        oninput="setFog(this.value)">
      <output id="fogOut">${Math.round(e.fog * 100)}%</output>
    </div>

    <b style="display:block;margin:18px 0 4px">Apna rang</b>
    <p class="muted" style="margin:0 0 10px">
      Aasman ke liye jo rang chahiye wo chuno.</p>
    <input type="color" value="${skyColor(e.sky)}"
      style="width:100%;height:52px;border:0;border-radius:13px;
      background:#242a36;padding:5px"
      oninput="setSkyColor(this.value)">

    <button class="bigBtn" onclick="closeSheet()"
      style="margin-top:16px">Ho gaya</button>
  `);
}

function setSky(name){
  env().sky = name;
  env().custom = "";
  saveCurProject();
  if (window.applyEnv) applyEnv();
  environmentSheet();
}
function setSkyColor(color){
  env().custom = color;
  saveCurProject();
  if (window.applyEnv) applyEnv();
}
function toggleGround(){
  env().ground = !env().ground;
  saveCurProject();
  if (window.applyEnv) applyEnv();
  environmentSheet();
}
function setSun(v){
  env().sun = parseFloat(v);
  const out = document.getElementById("sunOut");
  if (out) out.textContent = env().sun.toFixed(1);
  if (window.applyEnv) applyEnv();
  saveCurProject();
}
function setFog(v){
  env().fog = parseFloat(v);
  const out = document.getElementById("fogOut");
  if (out) out.textContent = Math.round(env().fog * 100) + "%";
  if (window.applyEnv) applyEnv();
  saveCurProject();
}

// ---------- 2D ka background ----------
function backgroundSheet(){
  const colors = ["#ffffff", "#000000", "#87b7e8", "#f2a65a",
                  "#10162b", "#00b140", "#f5e6c8", "#ffd6e7"];
  openSheet(`
    <p class="sheetTitle">Background ka rang</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0">
      ${colors.map(c => `
        <button class="colorDot ${curProject.bg === c ? "on" : ""}"
          style="background:${c};width:46px;height:46px;
          border-color:${curProject.bg === c ? "#4f7cff" : "#3a4152"}"
          onclick="setBackground('${c}')"></button>`).join("")}
    </div>
    <input type="color" value="${curProject.bg || "#ffffff"}"
      style="width:100%;height:52px;border:0;border-radius:13px;
      background:#242a36;padding:5px"
      oninput="setBackground(this.value,true)">
    <p class="muted">Naya frame isi rang ka banega.
      Jo frame ban chuke hai unka rang badalna hai toh neeche wala
      dabao, par dhyaan rahe, safed par bani drawing ke peeche ka
      safed bhi badal jayega.</p>
    <button class="bigBtn alt" onclick="paintBgAllFrames()">
      Saare frame ka background badlo</button>
    <button class="bigBtn" onclick="closeSheet()">Ho gaya</button>
  `);
}
function setBackground(color, keepOpen){
  curProject.bg = color;
  saveCurProject();
  const c = document.getElementById("canvas2d");
  if (c) c.style.background = color;
  if (!keepOpen) backgroundSheet();
}
function paintBgAllFrames(){
  if (window.saveFrame2D) saveFrame2D();
  if (!confirm("Saare frame ka safed hissa is rang ka ho jayega. " +
               "Kar du?")) return;
  const color = curProject.bg || "#ffffff";
  const rgb = [parseInt(color.slice(1, 3), 16),
               parseInt(color.slice(3, 5), 16),
               parseInt(color.slice(5, 7), 16)];
  let left = curProject.frames.length;
  curProject.frames = curProject.frames.map((src, i) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.width; c.height = img.height;
      const x = c.getContext("2d");
      x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height);
      const px = d.data;
      for (let p = 0; p < px.length; p += 4){
        if (px[p] > 242 && px[p + 1] > 242 && px[p + 2] > 242){
          px[p] = rgb[0]; px[p + 1] = rgb[1]; px[p + 2] = rgb[2];
        }
      }
      x.putImageData(d, 0, 0);
      curProject.frames[i] = c.toDataURL("image/png");
      if (--left === 0){
        saveCurProject();
        if (window.loadFrame2D) loadFrame2D();
        if (window.drawTimeline) drawTimeline();
        closeSheet();
        showToast("Background badal gaya");
      }
    };
    img.src = src;
    return src;
  });
}