// ===== CJR Studio - parts/settings.js =====
// Settings aur app ki pasand

function getSettings(){
  try {
    return Object.assign({
      onion: true,
      onionOpacity: 0.35,
      autosave: true,
      sound: true,
      quality: "high",
      grid: false
    }, JSON.parse(localStorage.getItem("cjr_settings") || "{}"));
  } catch(e){ return { onion: true, onionOpacity: 0.35,
                       autosave: true, sound: true,
                       quality: "high", grid: false }; }
}
function setSetting(key, value){
  const s = getSettings();
  s[key] = value;
  localStorage.setItem("cjr_settings", JSON.stringify(s));
  if (window.loadFrame2D && currentPage === "editor") loadFrame2D();
}

function switchRow(title, sub, key){
  const on = !!getSettings()[key];
  return `
    <button class="setRow" onclick="toggleSetting('${key}')">
      <span class="info">${esc(title)}
        <span>${esc(sub)}</span></span>
      <span class="switch ${on ? "on" : ""}"></span>
    </button>`;
}
function toggleSetting(key){
  setSetting(key, !getSettings()[key]);
  drawSettings();
}

function drawSettings(){
  const s = getSettings();
  const projects = loadProjects();
  document.getElementById("page").innerHTML = `

    <div class="card" style="display:flex;gap:13px;align-items:center"
      onclick="go('profile')">
      ${dpHtml(myProfile.pic, myProfile.name, 58)}
      <div style="flex:1;min-width:0">
        <b>${esc(myProfile.name || "Dost")}</b>
        <div class="muted" style="font-size:13px">
          ${esc(myProfile.email || "")}</div>
      </div>
      <span class="muted">&#8250;</span>
    </div>

    <h2 class="sec">Drawing</h2>
    <div class="card" style="padding:4px 16px">
      ${switchRow("Onion skin",
        "Pichla frame halka dikhega, drawing aasan hogi", "onion")}
      <div class="sliderRow">
        <label>Kitna halka</label>
        <input type="range" min="0.1" max="0.8" step="0.05"
          value="${s.onionOpacity}"
          oninput="setSetting('onionOpacity',parseFloat(this.value));
                   document.getElementById('onionOut').textContent=
                   Math.round(this.value*100)+'%'">
        <output id="onionOut">${Math.round(s.onionOpacity * 100)}%</output>
      </div>
      ${switchRow("Jaali, Grid",
        "Drawing par halki linein, seedha banane ke liye", "grid")}
      ${switchRow("Apne aap save",
        "Har badlav par project save ho jayega", "autosave")}
    </div>

    <h2 class="sec">Awaaz aur Quality</h2>
    <div class="card" style="padding:4px 16px">
      ${switchRow("Awaaz chale",
        "Play dabane par record ki awaaz sunegi", "sound")}
      <div style="padding:14px 0">
        <b>3D ki quality</b>
        <p class="muted" style="margin:4px 0 11px">
          Phone garam ho ya atak raha ho toh Halki rakho.</p>
        <div style="display:flex;gap:8px">
          ${[["low", "Halki"], ["mid", "Beech ki"], ["high", "Badhiya"]]
            .map(q => `
              <button class="smallBtn ${s.quality === q[0] ? "on" : ""}"
                style="flex:1" onclick="setQuality('${q[0]}')">
                ${q[1]}</button>`).join("")}
        </div>
      </div>
    </div>

    <h2 class="sec">Account</h2>
    <div class="card" style="padding:4px 16px">
      <button class="setRow" onclick="changeDp()">
        <span class="info">DP badlo
          <span>Community me yahi photo dikhegi</span></span>
        <span class="muted">&#8250;</span>
      </button>
      <button class="setRow" onclick="editProfileSheet()">
        <span class="info">Naam aur bio
          <span>${esc(myProfile.name || "")}</span></span>
        <span class="muted">&#8250;</span>
      </button>
      <button class="setRow" onclick="resetMyPassword()">
        <span class="info">Password badlo
          <span>Email par link jayega</span></span>
        <span class="muted">&#8250;</span>
      </button>
    </div>

    <h2 class="sec">App</h2>
    <div class="card" style="padding:4px 16px">
      ${isInstalled() ? `
        <div class="setRow">
          <span class="info">App install hai
            <span>Home screen se khul raha hai</span></span>
        </div>` : `
        <button class="setRow" onclick="installApp()">
          <span class="info">App Install karo
            <span>Home screen par aa jayega</span></span>
          <span class="muted">&#8250;</span>
        </button>`}
      <button class="setRow" onclick="shareApp()">
        <span class="info">App Share karo
          <span>Doston ko link bhejo</span></span>
        <span class="muted">&#8250;</span>
      </button>
      <button class="setRow" onclick="helpSheet()">
        <span class="info">Madad
          <span>Animation kaise banaye</span></span>
        <span class="muted">&#8250;</span>
      </button>
      <button class="setRow" onclick="aboutSheet()">
        <span class="info">CJR Studio ke baare me
          <span>Banaya CJR ne</span></span>
        <span class="muted">&#8250;</span>
      </button>
    </div>

    <h2 class="sec">Jagah</h2>
    <div class="card">
      <p class="muted" style="margin-top:0">
        Is phone me ${projects.length} project jama hai.
        Jagah bhar jaye toh purane project mita do,
        ya video bana kar Community me daal do.</p>
      <button class="bigBtn alt" onclick="go('projects')">
        My Projects dekho</button>
      <button class="bigBtn danger" onclick="clearAllProjects()">
        Saare project mita do</button>
    </div>

    <button class="bigBtn danger" onclick="confirmLogout()">
      Logout</button>
    <p class="muted" style="text-align:center;font-size:12px">
      CJR Studio, 3D Animation</p>
  `;
}

function setQuality(q){
  setSetting("quality", q);
  drawSettings();
  showToast("Quality badal gayi");
}

async function resetMyPassword(){
  if (!myProfile.email)
    return showToast("Email nahi mila");
  if (!confirm(myProfile.email +
      " par password badalne ka link bheju?")) return;
  if (window.resetPassword) resetPassword(myProfile.email);
}

function clearAllProjects(){
  const list = loadProjects();
  if (!list.length) return showToast("Koi project hai hi nahi");
  if (!confirm(list.length + " project mit jayenge. " +
               "Ye wapas nahi aayenge. Pakka?")) return;
  if (!confirm("Ek baar aur soch lo bhai. Mita du?")) return;
  localStorage.removeItem("cjr_projects");
  curProject = null;
  drawSettings();
  showToast("Saare project mit gaye");
}

function aboutSheet(){
  openSheet(`
    <div style="text-align:center">
      <img src="logo.png" alt=""
        style="width:96px;height:96px;border-radius:22px">
      <p class="sheetTitle" style="margin:13px 0 3px">CJR Studio</p>
      <p class="muted" style="margin:0">3D Animation</p>
    </div>
    <p class="muted">Phone par 2D aur 3D animation banane ke liye
      banaya gaya hai. Frame by frame drawing, GLB 3D model,
      camera ki key, awaaz record, sound effect, mahol badalna
      aur video banana, sab ek hi jagah.</p>
    <p class="muted">Community me apna kaam dikhao, dusro ka dekho,
      aur alag alag community me chat karo.</p>
    <p class="muted"><b style="color:#e8eaed">Banaya CJR ne.</b></p>
    <button class="bigBtn" onclick="closeSheet()">Band karo</button>
  `);
}