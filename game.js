import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const $ = id => document.getElementById(id);
const viewport = $("viewport");
let renderer, scene, camera, player, mixer, clock;
let started = false, score = 0, quality = "medium";
const keys = {x:0,y:0};
const pickups = [];
const obstacles = [];
let verticalVelocity = 0, onGround = true;

function material(color, roughness=1){ return new THREE.MeshStandardMaterial({color,roughness}); }
function addMesh(geometry, mat, x,y,z, parent=scene){
  const mesh = new THREE.Mesh(geometry,mat); mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}
function makeTree(x,z,scale=1){
  const trunk=addMesh(new THREE.CylinderGeometry(.16*scale,.23*scale,1.8*scale,7),material("#5b4632"),x,.9*scale,z);
  const crown=addMesh(new THREE.ConeGeometry(1.05*scale,2.7*scale,7),material("#174d3c"),x,2.7*scale,z);
  crown.position.y += .15*scale;
  obstacles.push({x,z,r:0.65*scale});
}
function makeRock(x,z,s=1){
  const rock=addMesh(new THREE.DodecahedronGeometry(.65*s,0),material("#64736d"),x,.42*s,z);
  rock.scale.set(1.2,0.8,1);
  obstacles.push({x,z,r:.65*s});
}
function makeWorld(){
  scene = new THREE.Scene();
  scene.background = new THREE.Color("#a9c9c4");
  scene.fog = new THREE.Fog("#a9c9c4",24,78);
  const hemi = new THREE.HemisphereLight("#d8f2ed","#344c3e",2.0); scene.add(hemi);
  const sun = new THREE.DirectionalLight("#fff0d6",2.5);
  sun.position.set(-12,22,10); sun.castShadow=true;
  sun.shadow.mapSize.set(quality==="high"?2048:1024,quality==="low"?512:1024);
  sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;
  scene.add(sun);
  const ground=addMesh(new THREE.PlaneGeometry(180,180,1,1),material("#3e6a50"),0,0,0);
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;
  // subtle terrain patches
  for(let i=0;i<90;i++){
    const x=(Math.random()-.5)*70,z=(Math.random()-.5)*70;
    const patch=addMesh(new THREE.CircleGeometry(.35+Math.random()*.9,7),material(i%2?"#426f51":"#355d48"),x,.012,z);
    patch.rotation.x=-Math.PI/2;patch.receiveShadow=false;
  }
  // winding dirt path
  const pathMat=material("#8a7958");
  for(let i=0;i<15;i++){
    const z=24-i*3.5,x=Math.sin(i*.32)*3;
    const seg=addMesh(new THREE.BoxGeometry(5.5,.035,3.7),pathMat,x,.025,z);
    seg.rotation.y=Math.sin(i*.32)*-.12;seg.receiveShadow=false;
  }
  // forest boundary and scattered trees
  for(let i=0;i<100;i++){
    let x=(Math.random()-.5)*66,z=(Math.random()-.5)*66;
    if(Math.abs(x)<5&&z<10&&z>-16) x += x<0?-8:8;
    makeTree(x,z,.75+Math.random()*.8);
  }
  for(let i=0;i<24;i++) makeRock((Math.random()-.5)*48,(Math.random()-.5)*48,.55+Math.random()*.8);
  // simple abandoned outpost structures
  const wallMat=material("#777f78"), roofMat=material("#46565a");
  const building= new THREE.Group(); scene.add(building); building.position.set(-11,0,-7);
  addMesh(new THREE.BoxGeometry(8,3.2,6),wallMat,0,1.6,0,building);
  addMesh(new THREE.BoxGeometry(8.5,.35,6.5),roofMat,0,3.35,0,building);
  addMesh(new THREE.BoxGeometry(1.2,2,.12),material("#182b2d"),1,1,3.06,building);
  obstacles.push({x:-11,z:-7,r:4.7});
  // player model: stylized detailed explorer, assembled from 3D meshes
  player=new THREE.Group();scene.add(player);player.position.set(0,0,8);
  const suit=material("#263f48"), vest=material("#a1a17a"), skin=material("#c99772"), dark=material("#17252b");
  addMesh(new THREE.CapsuleGeometry(.43,.85,5,9),suit,0,1.15,0,player);
  addMesh(new THREE.BoxGeometry(.72,.48,.38),vest,0,1.35,-.04,player);
  addMesh(new THREE.SphereGeometry(.29,12,10),skin,0,2.02,0,player);
  addMesh(new THREE.SphereGeometry(.3,12,8,0,Math.PI*2,0,.85),dark,0,2.15,0,player);
  addMesh(new THREE.BoxGeometry(.18,.75,.2),suit,-.28,.48,0,player);
  addMesh(new THREE.BoxGeometry(.18,.75,.2),suit,.28,.48,0,player);
  // pickups
  for(let i=0;i<18;i++){
    const x=(Math.random()-.5)*34,z=(Math.random()-.5)*36;
    const group=new THREE.Group();group.position.set(x,.8,z);scene.add(group);
    const orb=addMesh(new THREE.IcosahedronGeometry(.22,1),new THREE.MeshStandardMaterial({color:"#79f0c8",emissive:"#20a978",emissiveIntensity:1.3,roughness:.25}),0,0,0,group);
    const ring=addMesh(new THREE.TorusGeometry(.38,.035,6,20),material("#b1ffe7"),0,-.3,0,group);ring.rotation.x=Math.PI/2;
    pickups.push({group,got:false});
  }
  camera=new THREE.PerspectiveCamera(65,viewport.clientWidth/viewport.clientHeight,.1,150);
  camera.position.set(0,5,15);
  clock=new THREE.Clock();
}
function setupRenderer(){
  renderer=new THREE.WebGLRenderer({antialias:quality!=="low",powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(devicePixelRatio,quality==="high"?1.75:1.25));
  renderer.setSize(viewport.clientWidth,viewport.clientHeight);
  renderer.shadowMap.enabled=quality!=="low";
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.05;
  viewport.appendChild(renderer.domElement);
}
function resize(){
  if(!renderer||!camera)return;
  camera.aspect=viewport.clientWidth/viewport.clientHeight;camera.updateProjectionMatrix();
  renderer.setSize(viewport.clientWidth,viewport.clientHeight);
}
function showToast(message){$("toast").textContent=message;}
function update(dt){
  if(!started)return;
  const forward=-keys.y, side=keys.x;
  const moving=Math.hypot(forward,side)>.08;
  if(moving){
    const direction=new THREE.Vector3(side,0,forward).normalize();
    const speed=5.2;
    const nextX=player.position.x+direction.x*speed*dt;
    const nextZ=player.position.z+direction.z*speed*dt;
    let blocked=false;
    for(const o of obstacles){if(Math.hypot(nextX-o.x,nextZ-o.z)<o.r+.55){blocked=true;break;}}
    if(!blocked){player.position.x=nextX;player.position.z=nextZ;}
    player.rotation.y=Math.atan2(direction.x,direction.z);
    player.position.y=Math.abs(Math.sin(performance.now()*.012))*.055;
  } else player.position.y=0;
  if(!onGround){player.position.y+=verticalVelocity*dt;verticalVelocity-=12*dt;if(player.position.y<=0){player.position.y=0;onGround=true;verticalVelocity=0;}}
  const desired=new THREE.Vector3(player.position.x,player.position.y+4.1,player.position.z+7.8);
  camera.position.lerp(desired,1-Math.pow(.001,dt));
  camera.lookAt(player.position.x,player.position.y+1.15,player.position.z-2.2);
  pickups.forEach(p=>{
    if(p.got)return;
    p.group.rotation.y+=dt*1.2;p.group.position.y=.8+Math.sin(performance.now()*.002+p.group.position.x)*.12;
  });
  renderer.render(scene,camera);
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);update(dt);}
function startGame(){
  started=true;$("menu").classList.add("hidden");
  showToast("استكشف الغابة واجمع العلامات المضيئة");
}
function collect(){
  let nearest=null,best=2.2;
  pickups.forEach(p=>{if(p.got)return;const d=p.group.position.distanceTo(player.position);if(d<best){best=d;nearest=p;}});
  if(nearest){nearest.got=true;nearest.group.visible=false;score++;$("score").textContent=score;showToast("تم جمع علامة استكشاف!");}
  else showToast("اقترب من علامة مضيئة ثم اضغط جمع");
}
function bindControls(){
  const joy=$("joystick"),knob=$("knob");let active=false;
  function move(e){
    const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
    const len=Math.hypot(dx,dy),m=Math.min(36,len),a=Math.atan2(dy,dx);
    knob.style.left=(36+Math.cos(a)*m)+"px";knob.style.top=(36+Math.sin(a)*m)+"px";
    keys.x=Math.cos(a)*m/36;keys.y=Math.sin(a)*m/36;
  }
  joy.addEventListener("pointerdown",e=>{active=true;joy.setPointerCapture(e.pointerId);move(e);});
  joy.addEventListener("pointermove",e=>{if(active)move(e);});
  const reset=()=>{active=false;keys.x=keys.y=0;knob.style.left="36px";knob.style.top="36px";};
  joy.addEventListener("pointerup",reset);joy.addEventListener("pointercancel",reset);
  $("jumpBtn").addEventListener("click",()=>{if(onGround){verticalVelocity=5.3;onGround=false;}});
  $("collectBtn").addEventListener("click",collect);
  $("playBtn").addEventListener("click",startGame);
  $("menuBtn").addEventListener("click",()=>{$("menu").classList.remove("hidden");started=false;});
}
async function boot(){
  try{
    quality=$("quality").value;
    makeWorld();setupRenderer();bindControls();
    window.addEventListener("resize",resize);
    $("quality").addEventListener("change",()=>{
      quality=$("quality").value;
      renderer.setPixelRatio(Math.min(devicePixelRatio,quality==="high"?1.75:1.25));
      renderer.shadowMap.enabled=quality!=="low";
      renderer.shadowMap.needsUpdate=true;
      resize();
      showToast("تم تحديث إعداد جودة العرض");
    });
    if("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(()=>{});
    animate();
    $("loading").classList.add("hidden");
  }catch(err){
    console.error(err);$("loading").innerHTML="<b>تعذر تشغيل العرض ثلاثي الأبعاد</b><span>تأكد من اتصال الإنترنت وحدّث الصفحة.</span>";
  }
}
$("quality").addEventListener("change",()=>showToast("سيتم تطبيق جودة العرض عند إعادة تحميل الصفحة"));
boot();