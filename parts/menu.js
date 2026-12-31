// ===== CJR Studio - parts/menu.js =====
// Teen line wala menu

function menuRow(icon, text, action, danger){
  return `
    <button class="menuRow ${danger ? "danger" : ""}" onclick="${action}">
      <span class="ic">${icon}</span>${esc(text)}
    </button>`;
}

function drawDrawer(){
  const projects = loadProjects().length;
  document.getElementById("drawer").innerHTML = `
    <div class="shade" onclick="closeDrawer()"></div>
    <div class="panel">

      <div class="drawerUser" onclick="go('profile')"
        style="cursor:pointer">
        ${dpHtml(myProfile.pic, myProfile.name, 56)}
        <div style="flex:1;min-width:0">
          <b style="display:block;white-space:nowrap;overflow:hidden;
            text-overflow:ellipsis">${esc(myProfile.name || "Dost")}</b>
          <span class="muted" style="font-size:13px;display:block;
            white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
            ${esc(myProfile.email || "")}</span>
          ${myProfile.isAdmin
            ? `<span style="color:#ffb300;font-weight:800;
                 font-size:13px">Admin</span>` : ""}
        </div>
      </div>

      ${menuRow("&#8962;", "Home", "go('home')")}
      ${menuRow("+", "Naya Project", "closeDrawer();newProjectSheet()")}
      ${menuRow("&#9636;", "My Projects (" + projects + ")",
                "go('projects')")}
      ${menuRow("&#9783;", "Community", "go('community')")}
      ${menuRow("&#9786;", "Profile", "go('profile')")}

      <h2 class="sec" style="font-size:14px;color:#9aa3b2;
        margin:18px 12px 6px">BANANA</h2>
      ${menuRow("&#9998;", "2D Animation",
                "closeDrawer();createProject('2d')")}
      ${menuRow("&#9635;", "3D Animation",
                "closeDrawer();createProject('3d')")}
      ${menuRow("&#8682;", "GLB Import",
                "closeDrawer();importGlbProject()")}

      <h2 class="sec" style="font-size:14px;color:#9aa3b2;
        margin:18px 12px 6px">APP</h2>
      ${isInstalled() ? "" :
        menuRow("&#8681;", "App Install karo",
                "closeDrawer();installApp()")}
      ${menuRow("&#9881;", "Settings", "go('settings')")}
      ${menuRow("&#8599;", "App Share karo",
                "closeDrawer();shareApp()")}
      ${menuRow("&#63;", "Madad, kaise banaye",
                "closeDrawer();helpSheet()")}
      ${myProfile.isAdmin
        ? menuRow("&#9733;", "Admin, report dekho",
                  "closeDrawer();adminSheet()") : ""}

      <div style="border-top:1px solid #242a36;margin-top:16px;
        padding-top:8px">
        ${menuRow("&#9099;", "Logout",
                  "closeDrawer();confirmLogout()", true)}
      </div>

      <p class="muted" style="font-size:12px;padding:16px 12px 4px">
        CJR Studio, 3D Animation<br>Banaya CJR ne</p>
    </div>`;
}

async function shareApp(){
  const data = {
    title: "CJR Studio - 3D Animation",
    text: "CJR Studio me 2D aur 3D animation banao, GLB model lao, " +
          "awaaz record karo aur video banao.",
    url: location.href.split("#")[0]
  };
  if (navigator.share){
    try { await navigator.share(data); } catch(e){}
  } else {
    try {
      await navigator.clipboard.writeText(data.url);
      showToast("Link copy ho gaya");
    } catch(e){ prompt("Ye link copy kar lo", data.url); }
  }
}

function helpSheet(){
  openSheet(`
    <p class="sheetTitle">Animation kaise banaye</p>

    <b>2D Animation</b>
    <p class="muted">Pencil se pehle frame me banao. Phir timeline me
      naya frame dabao. Pichla frame halka dikhega, use onion skin
      kehte hai. Thoda thoda badal ke banate jao, phir Play dabao,
      drawing chalne lagegi.</p>

    <b>3D Animation</b>
    <p class="muted">GLB file lao. Ungli ghumane se model ghumega,
      do ungli se bada chhota hoga. Model ko jaha rakhna hai waha
      rakho aur Key dabao. Phir frame aage badhao, model dusri jagah
      rakho, phir Key dabao. Beech ka safar app apne aap bana dega.</p>

    <b>Camera</b>
    <p class="muted">Camera wale button se camera ghumao aur uski
      bhi Key lagao. Isi se film jaisa shot banta hai.</p>

    <b>Awaaz</b>
    <p class="muted">Record dabakar apni awaaz bharo, ya sound effect
      chuno. Awaaz timeline ke neeche dikhegi.</p>

    <b>Video banana</b>
    <p class="muted">Upar Export dabao. Video ban jayega, phir use
      phone me rakho ya Community me daal do.</p>

    <button class="bigBtn" onclick="closeSheet()">Samajh gaya</button>
  `);
}

async function adminSheet(){
  openSheet(`
    <p class="sheetTitle">Admin</p>
    <p class="muted">Logon ne jis post ki report ki hai wo yaha
      dikhegi.</p>
    <div id="reportBox"><p class="muted">Aa raha hai...</p></div>
  `);
  if (!window.listReports) return;
  try {
    const list = await listReports();
    const box = document.getElementById("reportBox");
    if (!box) return;
    box.innerHTML = list.length ? list.map(r => `
      <div class="card">
        <b>${esc(r.byName || "Koi")}</b>
        <p class="muted" style="margin:5px 0">
          ${esc(r.why || "Galat post")}</p>
        <button class="smallBtn"
          onclick="adminDeletePost('${esc(r.postId)}')">
          Wo post mita do</button>
      </div>`).join("")
      : `<div class="empty"><b>Koi report nahi hai</b>
           Sab theek chal raha hai.</div>`;
  } catch(e){
    const box = document.getElementById("reportBox");
    if (box) box.innerHTML =
      `<p class="muted">Report nahi aayi, internet dekho.</p>`;
  }
}
async function adminDeletePost(postId){
  if (!confirm("Wo post mita du?")) return;
  try {
    await deletePost(postId);
    showToast("Post mit gayi");
    adminSheet();
  } catch(e){ showToast("Post nahi miti"); }
}