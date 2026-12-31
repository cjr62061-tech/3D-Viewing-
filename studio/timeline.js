// ===== CJR Studio - studio/timeline.js =====
// Frame ki patti, Play, frame jodna mitana, awaaz wali patti

function isKeyFrame(i){
  const cam = (curProject.camKeys || []).some(k => k.frame === i);
  const obj = (curProject.objKeys || []).some(k => k.frame === i);
  return cam || obj;
}

function drawTimeline(){
  const box = document.getElementById("timeline");
  if (!box || !curProject) return;
  const total = frameCount();
  const sec = (total / curProject.fps).toFixed(1);

  box.innerHTML = `
    <div class="tlHead">
      <button class="iconBtn" onclick="gotoFrame(0)">&#9198;</button>
      <button class="iconBtn" id="playBtn"
        onclick="togglePlay()">${ed.playing ? "&#10073;&#10073;" : "&#9654;"}</button>
      <button class="iconBtn"
        onclick="gotoFrame(${total - 1})">&#9197;</button>
      <span class="muted" style="font-size:13px">
        Frame ${curFrame() + 1} / ${total}, ${sec} second</span>
      <span class="grow"></span>
      <button class="smallBtn" onclick="fpsSheet()">
        ${curProject.fps} FPS</button>
    </div>

    <div class="frames" id="frameStrip">
      ${curProject.frames.map((src, i) => `
        <button class="frameBox ${i === curFrame() ? "on" : ""}
          ${isKeyFrame(i) ? "key" : ""}" data-i="${i}"
          onclick="gotoFrame(${i})"
          oncontextmenu="event.preventDefault();frameMenu(${i})">
          <img src="${src}" alt="">
          <span class="num">${i + 1}</span>
        </button>`).join("")}
      <button class="frameBox" onclick="addFrame()"
        style="background:#242a36;color:#fff;font-size:26px;
        border-style:dashed">+</button>
    </div>

    <div style="display:flex;gap:7px;margin-top:9px">
      <button class="smallBtn" style="flex:1" onclick="addFrame()">
        Naya frame</button>
      <button class="smallBtn" style="flex:1" onclick="copyFrame()">
        Copy</button>
      <button class="smallBtn" style="flex:1"
        onclick="frameMenu(${curFrame()})">Frame ke option</button>
      <button class="smallBtn" style="flex:1" onclick="audioSheet()">
        Awaaz</button>
    </div>

    ${audioTrackHtml()}
  `;
}

function audioTrackHtml(){
  const list = curProject.audio || [];
  if (!list.length)
    return `<div class="audioTrack" onclick="audioSheet()">
      Awaaz nahi hai, yaha dabakar record karo ya sound lagao</div>`;
  return list.map((a, i) => `
    <div class="audioTrack" onclick="audioMenu(${i})">
      <span style="flex:1;white-space:nowrap;overflow:hidden;
        text-overflow:ellipsis">
        ${esc(a.name || "Awaaz")}, frame ${(a.start || 0) + 1} se</span>
      <span>${(a.dur || 0).toFixed(1)} second</span>
    </div>`).join("");
}

// ---------- Play ----------
function startPlay(){
  if (window.saveFrame2D) saveFrame2D();
  ed.playing = true;
  const b = document.getElementById("playBtn");
  if (b) b.innerHTML = "&#10073;&#10073;";
  if (window.playAudioTracks) playAudioTracks();

  let i = curFrame();
  if (i >= frameCount() - 1) i = 0;
  showPlayFrame(i);

  ed.playTimer = setInterval(() => {
    i++;
    if (i >= frameCount()){
      stopPlay();
      gotoFrame(frameCount() - 1);
      return;
    }
    showPlayFrame(i);
  }, 1000 / curProject.fps);
}
function showPlayFrame(i){
  curProject.frame = i;
  if (curProject.tab === "2d"){
    if (window.loadFrame2D) loadFrame2D();
  } else {
    if (window.applyKeysAtFrame) applyKeysAtFrame();
    if (window.render3DOnce) render3DOnce();
  }
  drawTimeline();
  const box = document.querySelector('.frameBox[data-i="' + i + '"]');
  if (box) box.scrollIntoView({ inline: "center", block: "nearest" });
}

// ---------- Frame jodna, copy, mitana ----------
function addFrame(after){
  if (window.saveFrame2D) saveFrame2D();
  const at = after === undefined ? curFrame() : after;
  curProject.frames.splice(at + 1, 0,
    blankFrame(curProject.w, curProject.h, curProject.bg));
  shiftKeys(at + 1, 1);
  saveCurProject();
  gotoFrame(at + 1);
  showToast("Naya frame ban gaya");
}
function copyFrame(i){
  if (window.saveFrame2D) saveFrame2D();
  const at = i === undefined ? curFrame() : i;
  curProject.frames.splice(at + 1, 0, curProject.frames[at]);
  shiftKeys(at + 1, 1);
  saveCurProject();
  gotoFrame(at + 1);
  showToast("Frame copy ho gaya");
}
function deleteFrame(i){
  const at = i === undefined ? curFrame() : i;
  if (frameCount() <= 1)
    return showToast("Ek frame toh rehna chahiye");
  if (!confirm("Frame " + (at + 1) + " mita du?")) return;
  curProject.frames.splice(at, 1);
  curProject.camKeys = (curProject.camKeys || [])
    .filter(k => k.frame !== at);
  curProject.objKeys = (curProject.objKeys || [])
    .filter(k => k.frame !== at);
  shiftKeys(at, -1);
  saveCurProject();
  closeSheet();
  gotoFrame(Math.min(at, frameCount() - 1));
  showToast("Frame mit gaya");
}
function shiftKeys(from, by){
  ["camKeys", "objKeys"].forEach(name => {
    (curProject[name] || []).forEach(k => {
      if (k.frame >= from) k.frame += by;
    });
  });
}
function moveFrame(i, dir){
  const j = i + dir;
  if (j < 0 || j >= frameCount()) return;
  if (window.saveFrame2D) saveFrame2D();
  const list = curProject.frames;
  const tmp = list[i];
  list[i] = list[j];
  list[j] = tmp;
  ["camKeys", "objKeys"].forEach(name => {
    (curProject[name] || []).forEach(k => {
      if (k.frame === i) k.frame = j;
      else if (k.frame === j) k.frame = i;
    });
  });
  saveCurProject();
  closeSheet();
  gotoFrame(j);
}

function frameMenu(i){
  openSheet(`
    <p class="sheetTitle">Frame ${i + 1}</p>
    ${isKeyFrame(i)
      ? `<p class="muted" style="color:#ffb300">
           Is frame par 3D ki Key lagi hai.</p>` : ""}
    <button class="bigBtn" onclick="closeSheet();gotoFrame(${i})">
      Is frame par jao</button>
    <button class="bigBtn alt" onclick="closeSheet();addFrame(${i})">
      Iske baad naya frame</button>
    <button class="bigBtn alt" onclick="closeSheet();copyFrame(${i})">
      Is frame ki copy</button>
    <button class="bigBtn alt" onclick="moveFrame(${i},-1)">
      Peeche le jao</button>
    <button class="bigBtn alt" onclick="moveFrame(${i},1)">
      Aage le jao</button>
    ${curProject.tab === "3d" ? `
      <button class="bigBtn alt" onclick="closeSheet();setKeyHere()">
        Yaha Key lagao</button>
      <button class="bigBtn alt" onclick="closeSheet();removeKeyHere()">
        Yaha ki Key hatao</button>` : ""}
    <button class="bigBtn danger" onclick="deleteFrame(${i})">
      Ye frame mita do</button>
  `);
}

// ---------- Ek saath bahut frame ----------
function addManyFrames(){
  const n = parseInt(prompt("Kitne frame jodu?", "12"), 10);
  if (!n || n < 1) return;
  if (window.saveFrame2D) saveFrame2D();
  for (let k = 0; k < Math.min(n, 200); k++)
    curProject.frames.push(
      blankFrame(curProject.w, curProject.h, curProject.bg));
  saveCurProject();
  drawTimeline();
  showToast(n + " frame jud gaye");
}