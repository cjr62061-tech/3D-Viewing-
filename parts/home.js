// ===== CJR Studio - parts/home.js =====
// Home, New Project, My Projects, Profile
// Project phone me hi jama rahega

let curProject = null;

function loadProjects(){
  try { return JSON.parse(localStorage.getItem("cjr_projects") || "[]"); }
  catch(e){ return []; }
}
function saveProjects(list){
  try { localStorage.setItem("cjr_projects", JSON.stringify(list)); }
  catch(e){
    alert("Phone me jagah bhar gayi hai.\n" +
          "Kuch purane project mita do, ya video bana ke rakh lo.");
  }
}
function saveCurProject(){
  if (!curProject) return;
  curProject.updated = Date.now();
  const list = loadProjects();
  const i = list.findIndex(p => p.id === curProject.id);
  if (i >= 0) list[i] = curProject; else list.unshift(curProject);
  saveProjects(list);
}
function blankFrame(w, h, bg){
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const x = c.getContext("2d");
  x.fillStyle = bg || "#ffffff";
  x.fillRect(0, 0, w, h);
  return c.toDataURL("image/png");
}

// ---------- Home ----------
function drawHome(){
  const list = loadProjects();
  const recent = list.slice(0, 5);
  document.getElementById("page").innerHTML = `
    <div style="display:flex;gap:13px;align-items:center;margin-bottom:18px">
      ${dpHtml(myProfile.pic, myProfile.name, 56)}
      <div style="flex:1;min-width:0">
        <b style="font-size:19px">Namaste, ${esc(myProfile.name || "Dost")}</b>
        <div class="muted">Aaj kya bana rahe ho?</div>
      </div>
    </div>

    <div id="installBox" class="card"
      style="display:${(!isInstalled() && installPrompt) ? "block" : "none"};
      border-color:#4f7cff">
      <b>CJR Studio install karo</b>
      <p class="muted" style="margin:6px 0 12px">
        Phone ki home screen par aa jayega, bina browser ke khulega,
        login bhi raha karega.</p>
      <button class="bigBtn" onclick="installApp()">Install karo</button>
    </div>

    <div class="grid2">
      <div class="tile" onclick="createProject('2d')">
        <b>2D Animation</b>
        <span>Frame by frame drawing, onion skin ke saath</span>
      </div>
      <div class="tile" onclick="createProject('3d')">
        <b>3D Animation</b>
        <span>GLB model lao, ghumao, camera chalao</span>
      </div>
      <div class="tile" onclick="importGlbProject()">
        <b>GLB Import</b>
        <span>Apna 3D model file se lao</span>
      </div>
      <div class="tile" onclick="go('community')">
        <b>Community</b>
        <span>Sabka kaam dekho, apna dikhao, chat karo</span>
      </div>
    </div>

    <h2 class="sec">Haal ke Project</h2>
    ${recent.length
      ? recent.map(projectRow).join("") +
        `<button class="bigBtn alt" onclick="go('projects')">
           Saare Project dekho</button>`
      : `<div class="empty"><b>Abhi koi project nahi hai</b>
           Upar 2D ya 3D dabao, pehla animation banao.</div>`}
  `;
}

function projectRow(p){
  const thumb = p.frames && p.frames[0]
    ? `<img src="${p.frames[0]}" alt="">`
    : `<div class="thumb">${esc((p.type || "2d").toUpperCase())}</div>`;
  return `
    <div class="projRow" onclick="openProject('${p.id}')">
      ${thumb}
      <div class="info">
        <b>${esc(p.name)}</b>
        <span>${(p.frames || []).length} frame, ${p.fps || 12} FPS,
          ${timeAgo(p.updated)}</span>
      </div>
      <button class="iconBtn"
        onclick="event.stopPropagation();projectMenu('${p.id}')">
        &#8942;</button>
    </div>`;
}

// ---------- Naya Project ----------
function newProjectSheet(){
  openSheet(`
    <p class="sheetTitle">Naya Project</p>
    <button class="bigBtn" onclick="closeSheet();createProject('2d')">
      2D Animation</button>
    <button class="bigBtn alt" onclick="closeSheet();createProject('3d')">
      3D Animation</button>
    <button class="bigBtn alt" onclick="closeSheet();importGlbProject()">
      GLB file se shuru karo</button>
    <p class="muted">2D aur 3D ek hi project me bhi ho sakta hai.
      Editor me upar dono ke button rahenge.</p>
  `);
}

function createProject(type){
  const w = 1280, h = 720;
  curProject = {
    id: "p" + Date.now(),
    name: (type === "3d" ? "3D Animation " : "2D Animation ") +
          new Date().toLocaleDateString("hi-IN"),
    type: type,
    tab: type,
    w: w, h: h,
    fps: 12,
    frames: [blankFrame(w, h, "#ffffff")],
    frame: 0,
    bg: "#ffffff",
    onion: true,
    modelName: "",
    modelUrl: "",
    env: { sky: "day", ground: true, fog: 0, sun: 1 },
    camKeys: [],
    objKeys: [],
    audio: [],
    updated: Date.now()
  };
  saveCurProject();
  go("editor");
}

function importGlbProject(){
  pickFile(".glb,.gltf,model/gltf-binary", file => {
    createProject("3d");
    if (window.loadGlbFile) loadGlbFile(file);
    else showToast("3D wala hissa abhi taiyaar nahi hai");
  });
}

function openProject(id){
  const p = loadProjects().find(x => x.id === id);
  if (!p) return showToast("Project nahi mila");
  curProject = p;
  if (!curProject.frames || !curProject.frames.length)
    curProject.frames = [blankFrame(curProject.w || 1280,
                                    curProject.h || 720, "#ffffff")];
  curProject.frame = 0;
  go("editor");
}

function projectMenu(id){
  const p = loadProjects().find(x => x.id === id);
  if (!p) return;
  openSheet(`
    <p class="sheetTitle">${esc(p.name)}</p>
    <button class="bigBtn" onclick="closeSheet();openProject('${id}')">
      Kholo</button>
    <button class="bigBtn alt" onclick="renameProject('${id}')">
      Naam badlo</button>
    <button class="bigBtn alt" onclick="copyProject('${id}')">
      Dusri copy banao</button>
    <button class="bigBtn alt" onclick="shareProjectToCommunity('${id}')">
      Community me daalo</button>
    <button class="bigBtn danger" onclick="deleteProject('${id}')">
      Mita do</button>
  `);
}
function renameProject(id){
  const list = loadProjects();
  const p = list.find(x => x.id === id);
  if (!p) return;
  const name = prompt("Project ka naya naam", p.name);
  if (!name) return;
  p.name = name.trim();
  saveProjects(list);
  closeSheet();
  if (currentPage === "home") drawHome(); else drawProjects();
  showToast("Naam badal gaya");
}
function copyProject(id){
  const list = loadProjects();
  const p = list.find(x => x.id === id);
  if (!p) return;
  const copy = JSON.parse(JSON.stringify(p));
  copy.id = "p" + Date.now();
  copy.name = p.name + " copy";
  copy.updated = Date.now();
  list.unshift(copy);
  saveProjects(list);
  closeSheet();
  if (currentPage === "home") drawHome(); else drawProjects();
  showToast("Copy ban gayi");
}
function deleteProject(id){
  const p = loadProjects().find(x => x.id === id);
  if (!confirm('"' + (p ? p.name : "Project") +
      '" mita du? Ye wapas nahi aayega.')) return;
  saveProjects(loadProjects().filter(x => x.id !== id));
  closeSheet();
  if (currentPage === "home") drawHome(); else drawProjects();
  showToast("Project mit gaya");
}
function shareProjectToCommunity(id){
  const p = loadProjects().find(x => x.id === id);
  if (!p) return;
  closeSheet();
  go("community");
  setTimeout(() => {
    if (window.newPostSheet)
      newPostSheet(p.frames && p.frames[0] ? p.frames[0] : "", p.name);
  }, 350);
}

// ---------- My Projects ----------
function drawProjects(){
  const list = loadProjects();
  document.getElementById("page").innerHTML = `
    <button class="bigBtn" onclick="newProjectSheet()">Naya Project</button>
    <h2 class="sec">Saare Project (${list.length})</h2>
    ${list.length ? list.map(projectRow).join("")
      : `<div class="empty"><b>Koi project nahi hai</b>
           Naya Project dabakar shuru karo.</div>`}
    <p class="muted">Project is phone me jama rehta hai.
      Video bana kar Community me daal doge toh sab dekh payenge
      aur waha safe bhi rahega.</p>
  `;
}

// ---------- Profile ----------
function drawProfile(){
  document.getElementById("page").innerHTML = `
    <div style="text-align:center;padding:10px 0 4px">
      <div style="display:flex;justify-content:center">
        ${dpHtml(myProfile.pic, myProfile.name, 104)}</div>
      <h2 style="margin:13px 0 3px">${esc(myProfile.name || "Dost")}</h2>
      <div class="muted">${esc(myProfile.email || "")}</div>
      ${myProfile.bio
        ? `<p class="muted" style="margin:9px 0 0">${esc(myProfile.bio)}</p>`
        : ""}
      ${myProfile.isAdmin
        ? `<p style="color:#ffb300;font-weight:800;margin:9px 0 0">Admin</p>`
        : ""}
    </div>

    <button class="bigBtn alt" onclick="changeDp()">DP badlo</button>
    <button class="bigBtn alt" onclick="editProfileSheet()">
      Naam aur bio badlo</button>
    <button class="bigBtn" onclick="newProjectSheet()">Naya Project</button>

    <h2 class="sec">Meri Community Post</h2>
    <div id="myPosts"><p class="muted">Aa rahi hai...</p></div>

    <button class="bigBtn danger" onclick="confirmLogout()"
      style="margin-top:20px">Logout</button>
  `;
  if (window.watchMyPosts){
    if (window._myPostsOff) window._myPostsOff();
    window._myPostsOff = watchMyPosts(list => {
      const box = document.getElementById("myPosts");
      if (!box) return;
      box.innerHTML = list.length && window.postCard
        ? list.map(postCard).join("")
        : `<div class="empty"><b>Abhi kuch nahi dala</b>
             Community me apna pehla animation daalo.</div>`;
    });
  }
}

function changeDp(){
  pickFile("image/*", async file => {
    showToast("DP lag rahi hai...");
    try {
      const url = await uploadToStorage(file, "dp");
      myProfile.pic = url;
      await saveProfileToFirebase();
      drawProfile();
      showToast("DP badal gayi");
    } catch(e){
      showToast("DP nahi lagi, internet dekho");
    }
  });
}
function editProfileSheet(){
  openSheet(`
    <p class="sheetTitle">Naam aur bio</p>
    <input id="pfName" class="textInput" placeholder="Naam"
      value="${esc(myProfile.name || "")}" style="margin-bottom:11px">
    <input id="pfBio" class="textInput" placeholder="Apne baare me ek line"
      value="${esc(myProfile.bio || "")}">
    <button class="bigBtn" onclick="saveProfileSheet()"
      style="margin-top:15px">Save karo</button>
  `);
}
async function saveProfileSheet(){
  myProfile.name = document.getElementById("pfName").value.trim() ||
                   myProfile.name;
  myProfile.bio = document.getElementById("pfBio").value.trim();
  closeSheet();
  drawProfile();
  if (window.saveProfileToFirebase) await saveProfileToFirebase();
  showToast("Save ho gaya");
}
function confirmLogout(){
  if (!confirm("Logout kar du? Project phone me raha karega.")) return;
  if (window.logout) logout();
}