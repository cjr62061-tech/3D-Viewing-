// ===== CJR Studio - app.js =====
let myProfile={name:"",pic:"",email:""};
let currentPage="home",installPrompt=null,authMode="login",pageStack=[];
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
let toastTimer=null;
function showToast(t){const e=document.getElementById("toast");e.textContent=t;e.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.classList.remove("show"),2600)}
function dpHtml(pic,name,size){size=size||54;if(pic)return `<img src="${esc(pic)}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;flex:none">`;const l=(name||"C").trim().charAt(0).toUpperCase();return `<div style="width:${size}px;height:${size}px;border-radius:50%;background:#4f7cff;color:#fff;font-weight:800;flex:none;font-size:${Math.round(size*.42)}px;display:flex;align-items:center;justify-content:center">${esc(l)}</div>`}
function timeAgo(t){if(!t)return"";const s=Math.floor((Date.now()-t)/1000);if(s<60)return"abhi";if(s<3600)return Math.floor(s/60)+" minute pehle";if(s<86400)return Math.floor(s/3600)+" ghante pehle";return Math.floor(s/86400)+" din pehle"}
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;const b=document.getElementById("installBox");if(b)b.style.display="block"});
window.addEventListener("appinstalled",()=>{installPrompt=null;const b=document.getElementById("installBox");if(b)b.style.display="none";showToast("CJR Studio install ho gaya")});
function isInstalled(){return window.matchMedia("(display-mode: standalone)").matches||window.navigator.standalone===true}
async function installApp(){if(isInstalled())return showToast("App pehle se install hai");if(installPrompt){installPrompt.prompt();const c=await installPrompt.userChoice;if(c.outcome==="accepted")installPrompt=null;return}alert("Install karne ke liye browser ke upar teen bindu dabao,\nphir Install app ya Add to Home screen dabao.")}
function drawLogin(){
document.getElementById("loginScreen").style.display="flex";
document.getElementById("appScreen").style.display="none";
const su=authMode==="signup";
document.getElementById("loginScreen").innerHTML=`
<img class="logo" src="logo.png" alt="CJR Studio">
<h1>CJR Studio</h1><p class="sub">3D Animation</p>
<div class="loginBox">
<button class="bigBtn alt" onclick="doGoogle()" style="display:flex;align-items:center;justify-content:center;gap:11px">
<span style="background:#fff;color:#111;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800">G</span>
Google se login karo</button>
<p class="muted" style="margin:16px 0 12px">ya</p>
${su?`<input id="loginName" placeholder="Tumhara naam">`:""}
<input id="loginEmail" type="email" placeholder="Email" autocomplete="email">
<input id="loginPass" type="password" placeholder="Password">
<div id="loginMsg"></div>
<button class="bigBtn" onclick="doEmail()">${su?"Account banao":"Login karo"}</button>
${su?"":`<button class="bigBtn alt" onclick="doForgot()" style="background:transparent;color:#7ea2ff">Password bhool gaye?</button>`}
<button class="bigBtn alt" onclick="switchAuth()" style="background:transparent">${su?"Pehle se account hai? Login karo":"Account nahi hai? Naya banao"}</button>
</div>`}
function switchAuth(){authMode=authMode==="login"?"signup":"login";drawLogin()}
function loginMsg(t){const e=document.getElementById("loginMsg");if(e)e.textContent=t||""}
function doGoogle(){if(window.loginGoogle)loginGoogle();else loginMsg("Internet nahi hai, phir koshish karo")}
function doEmail(){if(authMode==="signup"){if(window.signupEmailPass)signupEmailPass()}else if(window.loginEmailPass)loginEmailPass()}
function doForgot(){const e=document.getElementById("loginEmail").value.trim();if(!e)return loginMsg("Pehle upar apna email likho");if(window.resetPassword)resetPassword(e)}
function enterApp(user,profile){
myProfile=profile||{};myProfile.uid=user.uid;
myProfile.email=user.email||myProfile.email||"";
if(!myProfile.name)myProfile.name=user.displayName||(myProfile.email||"Dost").split("@")[0];
if(!myProfile.pic&&user.photoURL)myProfile.pic=user.photoURL;
document.getElementById("loginScreen").style.display="none";
document.getElementById("appScreen").style.display="flex";
drawBottomNav();go("home")}
function exitApp(){myProfile={name:"",pic:"",email:""};drawLogin()}
function setTopBar(title,back){
document.getElementById("topBar").innerHTML=`
${back?`<button class="iconBtn" onclick="goBack()">&#8592;</button>`
:`<button class="iconBtn" onclick="openDrawer()">&#9776;</button><img class="logo" src="logo.png" alt="">`}
<div class="title">${esc(title)}</div>
<button class="iconBtn" onclick="go('settings')">&#9881;</button>`}
function goBack(){go(pageStack.pop()||"home",true)}
function go(page,isBack){
if(!isBack&&currentPage&&currentPage!==page)pageStack.push(currentPage);
currentPage=page;closeDrawer();closeSheet();
const box=document.getElementById("page");box.className="";box.scrollTop=0;
if(page==="home"){setTopBar("CJR Studio");drawHome()}
else if(page==="community"){setTopBar("Community");drawCommunity()}
else if(page==="projects"){setTopBar("My Projects");drawProjects()}
else if(page==="profile"){setTopBar("Profile");drawProfile()}
else if(page==="settings"){setTopBar("Settings",true);drawSettings()}
else if(page==="editor"){drawEditor()}
drawBottomNav()}
function drawBottomNav(){
let nav=document.getElementById("bottomNav");
if(!nav){nav=document.createElement("nav");nav.id="bottomNav";
nav.style.cssText="display:flex;flex:none;background:#171b26;border-top:1px solid #242a36;padding:6px 4px calc(6px + env(safe-area-inset-bottom))";
document.getElementById("appScreen").appendChild(nav)}
if(currentPage==="editor"){nav.style.display="none";return}
nav.style.display="flex";
const items=[["home","&#8962;","Home"],["community","&#9783;","Community"],["create","+","Create"],["projects","&#9636;","Projects"],["profile","&#9786;","Profile"]];
nav.innerHTML=items.map(i=>{const on=currentPage===i[0],cr=i[0]==="create";
return `<button onclick="${cr?"newProjectSheet()":"go('"+i[0]+"')"}"
style="flex:1;border:0;background:transparent;padding:5px 0;color:${on?"#7ea2ff":"#9aa3b2"};font-size:12px;font-weight:700">
<span style="display:flex;align-items:center;justify-content:center;${cr?"width:44px;height:44px;margin:-16px auto 1px;border-radius:50%;background:#4f7cff;color:#fff;font-size:27px":"font-size:21px"}">${i[1]}</span>${i[2]}</button>`}).join("")}
function openSheet(html){const s=document.getElementById("sheet");
s.innerHTML=`<div class="shade" onclick="closeSheet()"></div><div class="panel"><div class="sheetGrip"></div>${html}</div>`;
s.classList.add("open")}
function closeSheet(){const s=document.getElementById("sheet");if(s)s.classList.remove("open")}
function openDrawer(){if(window.drawDrawer)drawDrawer();document.getElementById("drawer").classList.add("open")}
function closeDrawer(){const d=document.getElementById("drawer");if(d)d.classList.remove("open")}
function pickFile(accept,cb){const i=document.getElementById("filePick");i.accept=accept;i.value="";i.onchange=()=>{if(i.files&&i.files[0])cb(i.files[0])};i.click()}
drawLogin();
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});