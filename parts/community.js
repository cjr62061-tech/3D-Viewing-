// ===== CJR Studio - parts/community.js =====
// Feed, post, like, comment, alag alag community, chat

let commTab = "feed";        // feed ya groups
let commCat = "All";
let commOff = null;          // purani sunwai band karne ke liye
let chatOff = null;
let openGroup = null;
const CATS = ["All", "2D Animation", "3D Animation", "Beginners", "Funny"];

function stopCommWatch(){
  if (commOff){ commOff(); commOff = null; }
  if (chatOff){ chatOff(); chatOff = null; }
}

function drawCommunity(){
  stopCommWatch();
  openGroup = null;
  document.getElementById("page").innerHTML = `
    <div class="tabs" style="padding:0 0 12px;background:transparent;
      border:0">
      <button class="${commTab === "feed" ? "on" : ""}"
        onclick="commTab='feed';drawCommunity()">Sabka Kaam</button>
      <button class="${commTab === "groups" ? "on" : ""}"
        onclick="commTab='groups';drawCommunity()">Communities</button>
    </div>
    <div id="commBody"></div>
    <button onclick="newPostSheet()"
      style="position:fixed;right:18px;bottom:92px;width:58px;height:58px;
      border-radius:50%;border:0;background:#4f7cff;color:#fff;
      font-size:30px;box-shadow:0 6px 20px rgba(0,0,0,.45);z-index:20">
      +</button>
  `;
  if (commTab === "feed") drawFeed(); else drawGroups();
}

// ---------- Feed ----------
function drawFeed(){
  const body = document.getElementById("commBody");
  body.innerHTML = `
    <div style="display:flex;gap:8px;overflow-x:auto;padding-bottom:12px;
      scrollbar-width:none">
      ${CATS.map(c => `
        <button class="smallBtn ${commCat === c ? "on" : ""}"
          style="flex:none" onclick="commCat='${c}';drawFeed()">
          ${c}</button>`).join("")}
    </div>
    <div id="feedBox"><p class="muted">Aa raha hai...</p></div>`;
  if (commOff) commOff();
  commOff = watchPosts(commCat, list => {
    const box = document.getElementById("feedBox");
    if (!box) return;
    box.innerHTML = list.length ? list.map(postCard).join("")
      : `<div class="empty"><b>Yaha abhi kuch nahi hai</b>
           Neeche gol wala + dabao aur pehla animation daalo.</div>`;
  });
}

function postCard(p){
  const mine = p.uid === myProfile.uid;
  const liked = (p.likes || []).includes(myProfile.uid);
  const media = p.type === "video" && p.media
    ? `<video src="${esc(p.media)}" controls playsinline
         ${p.thumb ? `poster="${esc(p.thumb)}"` : ""}
         style="width:100%;border-radius:13px;background:#000;
         display:block"></video>`
    : (p.media || p.thumb)
      ? `<img src="${esc(p.media || p.thumb)}" alt=""
           style="width:100%;border-radius:13px;display:block">`
      : "";
  return `
    <div class="card" style="padding:13px">
      <div style="display:flex;gap:11px;align-items:center;
        margin-bottom:11px">
        ${dpHtml(p.pic, p.name, 44)}
        <div style="flex:1;min-width:0">
          <b style="display:block;white-space:nowrap;overflow:hidden;
            text-overflow:ellipsis">${esc(p.name || "Dost")}</b>
          <span class="muted" style="font-size:12px">
            ${esc(p.category || "")} &middot; ${timeAgo(p.timeMs)}</span>
        </div>
        <button class="iconBtn"
          onclick="postMenu('${p.id}',${mine})">&#8942;</button>
      </div>
      ${media}
      ${p.title ? `<b style="display:block;margin-top:11px">
        ${esc(p.title)}</b>` : ""}
      ${p.text ? `<p class="muted" style="margin:5px 0 0">
        ${esc(p.text)}</p>` : ""}
      <div style="display:flex;gap:8px;margin-top:13px">
        <button class="smallBtn ${liked ? "on" : ""}" style="flex:1"
          onclick="likePost('${p.id}',${liked})">
          ${liked ? "Pasand hai" : "Pasand"} ${p.likeCount || 0}</button>
        <button class="smallBtn" style="flex:1"
          onclick="commentsSheet('${p.id}')">
          Comment ${p.commentCount || 0}</button>
        <button class="smallBtn" style="flex:1"
          onclick="sharePost('${esc(p.title || "CJR Studio")}')">
          Share</button>
      </div>
    </div>`;
}

async function likePost(id, liked){
  try { await toggleLike(id, liked); }
  catch(e){ showToast("Like nahi hua, internet dekho"); }
}
async function sharePost(title){
  const data = { title: title,
    text: title + ", CJR Studio me banaya hai",
    url: location.href.split("#")[0] };
  if (navigator.share){
    try { await navigator.share(data); } catch(e){}
  } else {
    try {
      await navigator.clipboard.writeText(data.url);
      showToast("Link copy ho gaya");
    } catch(e){ prompt("Ye link copy kar lo", data.url); }
  }
}
function postMenu(id, mine){
  openSheet(`
    <p class="sheetTitle">Post</p>
    ${mine || myProfile.isAdmin ? `
      <button class="bigBtn danger" onclick="removePost('${id}')">
        Ye post mita do</button>` : ""}
    ${mine ? "" : `
      <button class="bigBtn alt" onclick="reportThisPost('${id}')">
        Report karo, ye galat hai</button>`}
    <button class="bigBtn alt" onclick="closeSheet()">Band karo</button>
  `);
}
async function removePost(id){
  if (!confirm("Ye post mita du?")) return;
  try {
    await deletePost(id);
    closeSheet();
    showToast("Post mit gayi");
    if (currentPage === "profile") drawProfile();
  } catch(e){ showToast("Post nahi miti"); }
}
async function reportThisPost(id){
  const why = prompt("Kya galat hai is post me?",
                     "Galat ya buri post hai");
  if (why === null) return;
  try {
    await reportPost(id, why);
    closeSheet();
    showToast("Report bhej di, admin dekhega");
  } catch(e){ showToast("Report nahi gayi"); }
}

// ---------- Comment ----------
function commentsSheet(postId){
  openSheet(`
    <p class="sheetTitle">Comment</p>
    <div id="commentBox"><p class="muted">Aa rahe hai...</p></div>
    <div style="display:flex;gap:9px;margin-top:14px">
      <input id="commentText" class="textInput"
        placeholder="Kuch likho..." style="flex:1">
      <button class="smallBtn on" onclick="sendComment('${postId}')">
        Bhejo</button>
    </div>
  `);
  if (window._commentOff) window._commentOff();
  window._commentOff = watchComments(postId, list => {
    const box = document.getElementById("commentBox");
    if (!box) return;
    box.innerHTML = list.length ? list.map(c => `
      <div style="display:flex;gap:10px;margin-bottom:13px">
        ${dpHtml(c.pic, c.name, 36)}
        <div style="flex:1;min-width:0">
          <b style="font-size:14px">${esc(c.name || "Dost")}</b>
          <span class="muted" style="font-size:12px">
            ${timeAgo(c.timeMs)}</span>
          <div style="font-size:15px">${esc(c.text)}</div>
        </div>
      </div>`).join("")
      : `<p class="muted">Abhi koi comment nahi hai. Pehla tum karo.</p>`;
  });
}
async function sendComment(postId){
  const input = document.getElementById("commentText");
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  try { await addComment(postId, text); }
  catch(e){ showToast("Comment nahi gaya"); }
}

// ---------- Nayi post ----------
let postDraft = {};
function newPostSheet(thumb, title, mediaUrl, type){
  postDraft = { thumb: thumb || "", media: mediaUrl || "",
                type: type || (thumb ? "image" : "") };
  openSheet(`
    <p class="sheetTitle">Community me daalo</p>
    <div id="postPreview">
      ${postDraft.type === "video"
        ? `<video src="${esc(postDraft.media)}" controls playsinline
             style="width:100%;border-radius:13px;background:#000">
           </video>`
        : postDraft.thumb
          ? `<img src="${esc(postDraft.thumb)}" alt=""
               style="width:100%;border-radius:13px">`
          : `<button class="bigBtn alt" onclick="pickPostMedia()">
               Photo ya video chuno</button>`}
    </div>
    ${postDraft.thumb || postDraft.media
      ? `<button class="bigBtn alt" onclick="pickPostMedia()">
           Dusra chuno</button>` : ""}
    <input id="postTitle" class="textInput" placeholder="Naam, title"
      value="${esc(title || "")}" style="margin:11px 0">
    <input id="postText" class="textInput"
      placeholder="Kuch likho iske baare me">
    <b style="display:block;margin:16px 0 9px">Kis me aayega</b>
    <div style="display:flex;gap:8px;flex-wrap:wrap" id="postCats">
      ${CATS.slice(1).map((c, i) => `
        <button class="smallBtn ${i === 0 ? "on" : ""}"
          onclick="pickPostCat(this,'${c}')">${c}</button>`).join("")}
    </div>
    <button class="bigBtn" onclick="sendPost()"
      style="margin-top:18px">Daal do</button>
  `);
  postDraft.category = CATS[1];
}
function pickPostCat(btn, cat){
  postDraft.category = cat;
  document.querySelectorAll("#postCats .smallBtn")
    .forEach(b => b.classList.remove("on"));
  btn.classList.add("on");
}
function pickPostMedia(){
  pickFile("image/*,video/*", async file => {
    if (file.size > 40 * 1048576)
      return alert("File 40 MB se badi hai, chhoti wali chuno.");
    const box = document.getElementById("postPreview");
    box.innerHTML = `<p class="muted">Ja raha hai, ruko...</p>`;
    try {
      const url = await uploadToStorage(file, "posts");
      postDraft.media = url;
      postDraft.type = file.type.startsWith("video") ? "video" : "image";
      if (postDraft.type === "image") postDraft.thumb = url;
      box.innerHTML = postDraft.type === "video"
        ? `<video src="${esc(url)}" controls playsinline
             style="width:100%;border-radius:13px;background:#000"></video>`
        : `<img src="${esc(url)}" alt=""
             style="width:100%;border-radius:13px">`;
    } catch(e){
      box.innerHTML = `<p class="muted">File nahi gayi.
        Internet aur Firebase Storage dekho.</p>`;
    }
  });
}
async function sendPost(){
  const title = document.getElementById("postTitle").value.trim();
  const text = document.getElementById("postText").value.trim();
  if (!postDraft.media && !postDraft.thumb && !title && !text)
    return showToast("Kuch toh daalo, photo, video ya likho");
  try {
    let thumb = postDraft.thumb || "";
    // Drawing wali chhoti tasveer phone se Firebase par bhejo
    if (thumb.startsWith("data:")){
      const blob = await (await fetch(thumb)).blob();
      thumb = await uploadBlobToStorage(blob, "thumb.png", "posts");
      if (!postDraft.media) postDraft.media = thumb;
    }
    await createPost({
      title: title, text: text,
      category: postDraft.category || CATS[1],
      type: postDraft.type || "image",
      media: postDraft.media || thumb,
      thumb: thumb
    });
    closeSheet();
    commTab = "feed";
    commCat = "All";
    go("community");
    showToast("Post daal di");
  } catch(e){
    showToast("Post nahi gayi, internet dekho");
  }
}

// ---------- Alag alag Community ----------
function drawGroups(){
  const body = document.getElementById("commBody");
  body.innerHTML = `
    <button class="bigBtn" onclick="newGroupSheet()">
      Apni Community banao</button>
    <div id="groupBox" style="margin-top:14px">
      <p class="muted">Aa rahi hai...</p></div>`;
  if (commOff) commOff();
  commOff = watchCommunities(list => {
    const box = document.getElementById("groupBox");
    if (!box) return;
    box.innerHTML = list.length ? list.map(groupRow).join("")
      : `<div class="empty"><b>Abhi koi community nahi hai</b>
           Pehli tum banao, jaise 2D Animators.</div>`;
  });
}
function groupRow(g){
  const joined = (g.members || []).includes(myProfile.uid);
  return `
    <div class="projRow" onclick="openGroupChat('${g.id}',
      '${esc(g.name).replace(/'/g, "")}')">
      ${g.pic
        ? `<img src="${esc(g.pic)}" alt=""
             style="width:56px;height:56px;border-radius:50%">`
        : `<div class="thumb" style="width:56px;height:56px;
             border-radius:50%;background:#4f7cff;color:#fff">
             ${esc((g.name || "C").charAt(0).toUpperCase())}</div>`}
      <div class="info">
        <b>${esc(g.name)}</b>
        <span>${g.memberCount || 0} log
          ${g.about ? "&middot; " + esc(g.about) : ""}</span>
      </div>
      <button class="smallBtn ${joined ? "" : "on"}"
        onclick="event.stopPropagation();
                 joinGroup('${g.id}',${!joined})">
        ${joined ? "Chhodo" : "Join"}</button>
    </div>`;
}
async function joinGroup(id, join){
  try {
    await joinCommunity(id, join);
    showToast(join ? "Jud gaye" : "Chhod diya");
  } catch(e){ showToast("Nahi hua, internet dekho"); }
}
function newGroupSheet(){
  openSheet(`
    <p class="sheetTitle">Apni Community banao</p>
    <input id="groupName" class="textInput"
      placeholder="Naam, jaise 2D Animators" style="margin-bottom:11px">
    <input id="groupAbout" class="textInput"
      placeholder="Iske baare me ek line">
    <button class="bigBtn" onclick="makeGroup()"
      style="margin-top:16px">Bana do</button>
    <p class="muted">Banane wala tum hoge, log Join dabakar
      judenge aur andar chat karenge.</p>
  `);
}
async function makeGroup(){
  const name = document.getElementById("groupName").value.trim();
  const about = document.getElementById("groupAbout").value.trim();
  if (!name) return showToast("Naam likho");
  try {
    const id = await createCommunity(name, about, "");
    closeSheet();
    showToast("Community ban gayi");
    openGroupChat(id, name);
  } catch(e){ showToast("Nahi bani, internet dekho"); }
}

// ---------- Community ke andar chat ----------
function openGroupChat(id, name){
  stopCommWatch();
  openGroup = { id: id, name: name };
  setTopBar(name, true);
  document.getElementById("page").innerHTML = `
    <div id="chatBox" style="padding-bottom:76px">
      <p class="muted">Chat aa rahi hai...</p></div>
    <div style="position:fixed;left:0;right:0;bottom:0;z-index:25;
      display:flex;gap:9px;padding:10px 12px
      calc(10px + env(safe-area-inset-bottom));
      background:#171b26;border-top:1px solid #242a36">
      <button class="iconBtn" onclick="sendChatPhoto()">+</button>
      <input id="chatText" class="textInput" placeholder="Message likho"
        style="flex:1" onkeydown="if(event.key==='Enter')sendChat()">
      <button class="smallBtn on" onclick="sendChat()">Bhejo</button>
    </div>`;
  chatOff = watchCommunityChat(id, list => {
    const box = document.getElementById("chatBox");
    if (!box) return;
    box.innerHTML = list.length ? list.map(chatBubble).join("")
      : `<div class="empty"><b>Abhi koi baat nahi hui</b>
           Pehla message tum bhejo.</div>`;
    const page = document.getElementById("page");
    page.scrollTop = page.scrollHeight;
  });
}
function chatBubble(m){
  const mine = m.uid === myProfile.uid;
  return `
    <div style="display:flex;gap:9px;margin-bottom:13px;
      ${mine ? "flex-direction:row-reverse" : ""}">
      ${dpHtml(m.pic, m.name, 34)}
      <div style="max-width:76%;background:${mine ? "#2b4a8f" : "#1f242f"};
        border-radius:16px;padding:9px 13px">
        ${mine ? "" : `<b style="font-size:13px;color:#7ea2ff;
          display:block">${esc(m.name || "Dost")}</b>`}
        ${m.image ? `<img src="${esc(m.image)}" alt=""
          style="width:100%;border-radius:11px;margin:4px 0">` : ""}
        ${m.text ? `<div style="font-size:15px">${esc(m.text)}</div>` : ""}
        <span class="muted" style="font-size:11px">
          ${timeAgo(m.timeMs)}</span>
      </div>
    </div>`;
}
async function sendChat(){
  const input = document.getElementById("chatText");
  const text = input.value.trim();
  if (!text || !openGroup) return;
  input.value = "";
  try { await sendCommunityMsg(openGroup.id, text, ""); }
  catch(e){ showToast("Message nahi gaya"); }
}
function sendChatPhoto(){
  if (!openGroup) return;
  pickFile("image/*", async file => {
    showToast("Photo ja rahi hai...");
    try {
      const url = await uploadToStorage(file, "chat");
      await sendCommunityMsg(openGroup.id, "", url);
    } catch(e){ showToast("Photo nahi gayi"); }
  });
}