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
  scene.fog = e.fog > 