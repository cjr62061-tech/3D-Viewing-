// ===== CJR Studio - studio/model3d.js =====
// GLB model, ghumana, camera, Key lagana, mahol

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

let renderer, scene, camera, controls, model, mixer, clock;
let sunLight, hemiLight, groundMesh, rafId = null;
let mode3d = "camera";     // camera ya model
let clips = [], activeClip = null;
let undo3dStack = [];

function qualityRatio(){
  const q = getSettings().quality;
  if (q === "low") return 1;
  if (q === "mid") return Math.min(1.5, devicePixelRatio || 1);
  return Math.min(2, devicePixelRatio || 1);
}

window.init3D = function(){
  const holder = document.getElementById("stage3d");
  if (!holder) return;

  if (!renderer){
    renderer = new THREE.WebGLRenderer({
      antialias: true, preserveDrawingBuffer: true });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 500);
    camera.position.set(4, 3, 7);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 1, 0);

    hemiLight = new THREE.HemisphereLight(0xffffff, 0x445566, 0.9);
    scene.add(hemiLight);
    sunLight = new THREE.DirectionalLight(0xffffff, 1.6);
    sunLight.position.set(6, 10, 4);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    scene.add(sunLight);

    groundMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.ShadowMaterial({ opacity: 0.28 }));
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    clock = new THREE.Clock();
  }

  holder.innerHTML = "";
  holder.appendChild(renderer.domElement);
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.display = "block";
  renderer.domElement.style.touchAction = "none";
  renderer.setPixelRatio(qualityRatio());
  renderer.setSize(holder.clientWidth || 360,
                   holder.clientHeight || 300, false);
  camera.aspect = (holder.clientWidth || 360) /
                  (holder.clientHeight || 300);
  camera.updateProjectionMatrix();

  applyEnv();
  if (curProject.modelUrl && !model) loadGlbUrl(curProject.modelUrl);
  applyKeysAtFrame();
  startLoop();
};

function startLoop(){
  if (rafId) cancelAnimationFrame(rafId);
  const tick = () => {
    rafId = requestAnimationFrame(tick);
    const dt = clock.getDelta();
    if (mixer && (ed.playing || activeClip)) mixer.update(dt);
    if (controls) controls.update();
    if (renderer) renderer.render(scene, camera);
  };
  tick();
}
window.stop3D = function(){
  if (rafId) cancelAnimationFrame(rafId);
  rafId = null;
};
window.render3DOnce = function(){
  if (renderer) renderer.render(scene, camera);
};
window.get3DCanvas = function(){
  return renderer ? renderer.domElement : null;
};

// ---------- Mahol ----------
window.applyEnv = function(){
  if (!scene) return;
  const e = env();
  const color = e.custom || skyColor(e.sky);
  scene.background = new THREE.Color(color);
  scene.fog = e.fog > 0
    ? new THREE.Fog(new THREE.Color(color), 12, 12 + (1 - e.fog) * 60)
    : null;
  if (groundMesh) groundMesh.visible = !!e.ground;
  if (sunLight){
    sunLight.intensity = 1.6 * (e.sun === undefined ? 1 : e.sun);
    sunLight.color.set(e.sky === "sunset" ? 0xffb066
      : e.sky === "night" ? 0x8fb4ff : 0xffffff);
  }
  if (hemiLight)
    hemiLight.intensity = e.sky === "night" ? 0.35 : 0.9;
  render3DOnce();
};

// ---------- GLB lana ----------
window.loadGlbFile = async function(file){
  if (!file) return;
  if (file.size > 60 * 1048576)
    return alert("Model 60 MB se bada hai.\n" +
                 "Phone par atak jayega, halka wala lao.");
  stageMsg("Model aa raha hai...");
  const url = URL.createObjectURL(file);
  curProject.modelName = file.name;
  await loadGlbUrl(url);
  // Firebase par rakh do, taaki project phir khule toh model mile
  try {
    const saved = await uploadToStorage(file, "models");
    curProject.modelUrl = saved;
    saveCurProject();
    showToast("Model save ho gaya");
  } catch(e){
    showToast("Model chal raha hai, par save nahi hua");
  }
};

function loadGlbUrl(url){
  return new Promise(res => {
    new GLTFLoader().load(url, gltf => {
      if (model) scene.remove(model);
      model = gltf.scene;
      model.traverse(o => {
        if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; }
      });

      // Model ko beech me aur sahi size me rakho
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const big = Math.max(size.x, size.y, size.z) || 1;
      const scale = 3 / big;
      model.scale.setScalar(scale);
      model.position.set(-center.x * scale,
                         -box.min.y * scale,
                         -center.z * scale);
      scene.add(model);

      clips = gltf.animations || [];
      mixer = clips.length ? new THREE.AnimationMixer(model) : null;
      activeClip = null;
      if (clips.length) playClip(0);

      stageMsg(clips.length
        ? "Model me " + clips.length + " animation hai"
        : "");
      setTimeout(() => stageMsg(""), 3500);
      drawTools3D();
      applyKeysAtFrame();
      res(true);
    }, undefined, () => {
      stageMsg("Model nahi khula, GLB file sahi hai kya dekho");
      res(false);
    });
  });
}

function playClip(i){
  if (!mixer || !clips[i]) return;
  mixer.stopAllAction();
  activeClip = mixer.clipAction(clips[i]);
  activeClip.reset().play();
}
window.clipSheet = function(){
  if (!clips.length)
    return showToast("Is model me animation nahi hai");
  openSheet(`
    <p class="sheetTitle">Model ka animation</p>
    ${clips.map((c, i) => `
      <button class="bigBtn alt"
        onclick="playClipFromSheet(${i})">
        ${esc(c.name || "Animation " + (i + 1))}</button>`).join("")}
    <button class="bigBtn alt" onclick="stopClip()">Band karo</button>
    <p class="muted">Play dabane par ye animation video me bhi aayega.</p>
  `);
};
window.playClipFromSheet = function(i){
  playClip(i);
  closeSheet();
};
window.stopClip = function(){
  if (mixer) mixer.stopAllAction();
  activeClip = null;
  closeSheet();
};

// ---------- Tool wali patti ----------
window.drawTools3D = function(){
  const area = document.getElementById("toolArea");
  if (!area) return;
  const btn = (action, icon, label, on) => `
    <button class="toolBtn ${on ? "on" : ""}" onclick="${action}">
      <span class="ic">${icon}</span>${label}</button>`;
  area.innerHTML = `
    <div class="toolBar">
      ${btn("pickGlb()", "&#8682;", "GLB lao")}
      ${btn("setMode3d('camera')", "&#9673;", "Camera",
            mode3d === "camera")}
      ${btn("setMode3d('model')", "&#9635;", "Model",
            mode3d === "model")}
      ${btn("transformSheet()", "&#8596;", "Hilao ghumao")}
      ${btn("setKeyHere()", "&#9670;", "Key lagao")}
      ${btn("removeKeyHere()", "&#9671;", "Key hatao")}
      ${btn("clipSheet()", "&#9654;", "Animation")}
      ${btn("environmentSheet()", "&#9728;", "Mahol")}
      ${btn("resetCamera()", "&#8962;", "Camera wapas")}
      ${btn("backgroundSheet()", "&#9638;", "Background")}
    </div>`;
};
window.pickGlb = function(){
  pickFile(".glb,.gltf", file => loadGlbFile(file));
};
window.setMode3d = function(m){
  mode3d = m;
  if (controls) controls.enabled = m === "camera";
  drawTools3D();
  showToast(m === "camera"
    ? "Ungli ghumao, camera ghumega"
    : "Model wala hai, Hilao ghumao dabao");
  if (m === "model") transformSheet();
};
window.resetCamera = function(){
  camera.position.set(4, 3, 7);
  controls.target.set(0, 1, 0);
  controls.update();
};

// ---------- Model hilana, ghumana, bada chhota ----------
function modelState(){
  if (!model) return null;
  return {
    pos: model.position.toArray(),
    rot: [model.rotation.x, model.rotation.y, model.rotation.z],
    scale: model.scale.x,
    cam: camera.position.toArray(),
    target: controls.target.toArray()
  };
}
function applyState(s){
  if (!s) return;
  if (model){
    model.position.fromArray(s.pos);
    model.rotation.set(s.rot[0], s.rot[1], s.rot[2]);
    model.scale.setScalar(s.scale);
  }
  camera.position.fromArray(s.cam);
  controls.target.fromArray(s.target);
  controls.update();
}

window.transformSheet = function(){
  if (!model) return showToast("Pehle GLB model lao");
  const p = model.position, r = model.rotation;
  const deg = v => Math.round(v * 180 / Math.PI);
  const row = (label, min, max, step, value, fn, unit) => `
    <div class="sliderRow">
      <label>${label}</label>
      <input type="range" min="${min}" max="${max}" step="${step}"
        value="${value}" oninput="${fn}(this.value)">
      <output>${Math.round(value * 10) / 10}${unit || ""}</output>
    </div>`;
  openSheet(`
    <p class="sheetTitle">Model hilao ghumao</p>
    <b>Jagah</b>
    ${row("Dayein bayein", -6, 6, 0.05, p.x, "moveModelX")}
    ${row("Upar neeche", -2, 6, 0.05, p.y, "moveModelY")}
    ${row("Aage peeche", -6, 6, 0.05, p.z, "moveModelZ")}
    <b>Ghumao</b>
    ${row("Dayein ghumao", -180, 180, 1, deg(r.y), "rotModelY", " deg")}
    ${row("Jhukao", -90, 90, 1, deg(r.x), "rotModelX", " deg")}
    ${row("Tedha karo", -90, 90, 1, deg(r.z), "rotModelZ", " deg")}
    <b>Size</b>
    ${row("Bada chhota", 0.05, 4, 0.01, model.scale.x, "scaleModel")}
    <button class="bigBtn" onclick="closeSheet();setKeyHere()">
      Yaha Key lagao</button>
    <button class="bigBtn alt" onclick="closeSheet()">Ho gaya</button>
    <p class="muted">Pehle ek jagah rakho aur Key lagao. Phir frame
      aage badhao, dusri jagah rakho, phir Key lagao. Beech ka safar
      app apne aap bana dega.</p>
  `);
};
window.moveModelX = v => { model.position.x = parseFloat(v); };
window.moveModelY = v => { model.position.y = parseFloat(v); };
window.moveModelZ = v => { model.position.z = parseFloat(v); };
window.rotModelY = v => { model.rotation.y = v * Math.PI / 180; };
window.rotModelX = v => { model.rotation.x = v * Math.PI / 180; };
window.rotModelZ = v => { model.rotation.z = v * Math.PI / 180; };
window.scaleModel = v => { model.scale.setScalar(parseFloat(v)); };

// ---------- Key lagana ----------
window.setKeyHere = function(){
  if (!model) return showToast("Pehle GLB model lao");
  const state = modelState();
  const f = curFrame();
  curProject.objKeys = (curProject.objKeys || [])
    .filter(k => k.frame !== f);
  curProject.camKeys = (curProject.camKeys || [])
    .filter(k => k.frame !== f);
  curProject.objKeys.push({ frame: f, state: state });
  curProject.camKeys.push({ frame: f, state: state });
  curProject.objKeys.sort((a, b) => a.frame - b.frame);
  curProject.camKeys.sort((a, b) => a.frame - b.frame);
  saveCurProject();
  if (window.drawTimeline) drawTimeline();
  showToast("Frame " + (f + 1) + " par Key lag gayi");
};
window.removeKeyHere = function(){
  const f = curFrame();
  curProject.objKeys = (curProject.objKeys || [])
    .filter(k => k.frame !== f);
  curProject.camKeys = (curProject.camKeys || [])
    .filter(k => k.frame !== f);
  saveCurProject();
  if (window.drawTimeline) drawTimeline();
  showToast("Key hat gayi");
};

function lerp(a, b, t){ return a + (b - a) * t; }
function lerpArr(a, b, t){
  return a.map((v, i) => lerp(v, b[i], t));
}
window.applyKeysAtFrame = function(){
  const keys = curProject.objKeys || [];
  if (!keys.length || !model) return;
  const f = curFrame();
  const exact = keys.find(k => k.frame === f);
  if (exact){ applyState(exact.state); return; }

  let before = null, after = null;
  keys.forEach(k => {
    if (k.frame < f) before = k;
    if (k.frame > f && !after) after = k;
  });
  if (before && !after){ applyState(before.state); return; }
  if (!before && after){ applyState(after.state); return; }
  if (!before || !after) return;

  const t = (f - before.frame) / (after.frame - before.frame);
  const a = before.state, b = after.state;
  applyState({
    pos: lerpArr(a.pos, b.pos, t),
    rot: lerpArr(a.rot, b.rot, t),
    scale: lerp(a.scale, b.scale, t),
    cam: lerpArr(a.cam, b.cam, t),
    target: lerpArr(a.target, b.target, t)
  });
};

window.undo3D = function(){
  if (!undo3dStack.length) return showToast("Peeche kuch nahi hai");
  applyState(undo3dStack.pop());
};
window.redo3D = function(){
  showToast("3D me aage wala nahi hai, Key se kaam chalao");
};