import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const $ = (id) => document.getElementById(id);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb8b2);
scene.fog = new THREE.Fog(0x9bb8b2, 22, 95);

const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 180);
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdffaff, 0x42513a, 1.8));
const sun = new THREE.DirectionalLight(0xfff1d5, 2.2);
sun.position.set(-18, 32, 15); sun.castShadow = true;
sun.shadow.mapSize.set(1024,1024); scene.add(sun);

const mat = (color, roughness=1, metalness=0) => new THREE.MeshStandardMaterial({color,roughness,metalness});
const groundMat = mat(0x536b4b);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(180,180), groundMat);
ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);

// A winding path through a compact forest clearing.
const path = new THREE.Mesh(new THREE.PlaneGeometry(9,100), mat(0x88775b));
path.rotation.x=-Math.PI/2; path.position.set(0,.015,-22); path.receiveShadow=true; scene.add(path);

function addTree(x,z,s=1){
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.22*s,.34*s,2.8*s,7),mat(0x594331));
  trunk.position.set(x,1.4*s,z); trunk.castShadow=true; scene.add(trunk);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(1.55*s,4.2*s,8),mat(0x254b3b));
  crown.position.set(x,4.25*s,z); crown.castShadow=true; crown.receiveShadow=true; scene.add(crown);
  const crown2 = new THREE.Mesh(new THREE.ConeGeometry(1.18*s,3.2*s,8),mat(0x35634a));
  crown2.position.set(x,5.1*s,z); crown2.castShadow=true; scene.add(crown2);
}
for(let i=0;i<100;i++){
  const side = Math.random()<.5?-1:1;
  const x=side*(7+Math.random()*30), z=12-Math.random()*95;
  addTree(x,z,.7+Math.random()*.65);
}
function rock(x,z,s){
  const m=new THREE.Mesh(new THREE.DodecahedronGeometry(s,1),mat(0x68736d));
  m.position.set(x,s*.45,z); m.rotation.set(Math.random(),Math.random(),Math.random());
  m.scale.y=.65; m.castShadow=true;m.receiveShadow=true;scene.add(m);
}
for(let i=0;i<36;i++) rock((Math.random()-.5)*48,10-Math.random()*85,.35+Math.random()*.9);

// Small abandoned lookout hut.
const hut = new THREE.Group();
const body = new THREE.Mesh(new THREE.BoxGeometry(5,3.2,4),mat(0x74624b));
body.position.y=1.6;body.castShadow=true;body.receiveShadow=true;hut.add(body);
const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8,2.2,4),mat(0x3e4b43));
roof.rotation.y=Math.PI/4;roof.position.y=4.2;roof.castShadow=true;hut.add(roof);
hut.position.set(9,0,-31);scene.add(hut);

// Player: stylized explorer, no weapons.
const player = new THREE.Group();
const suit=mat(0x263d48), jacket=mat(0x3c8275), skin=mat(0xc99570), dark=mat(0x17252b);
const torso=new THREE.Mesh(new THREE.BoxGeometry(.85,1.05,.48),jacket);torso.position.y=1.35;torso.castShadow=true;player.add(torso);
const head=new THREE.Mesh(new THREE.SphereGeometry(.32,16,12),skin);head.position.y=2.12;head.castShadow=true;player.add(head);
const pack=new THREE.Mesh(new THREE.BoxGeometry(.55,.72,.28),suit);pack.position.set(0,1.42,-.34);player.add(pack);
const legs=[];
for(const x of [-.23,.23]){
  const leg=new THREE.Mesh(new THREE.BoxGeometry(.28,.78,.32),suit);
  leg.position.set(x,.48,0);leg.castShadow=true;player.add(leg);legs.push(leg);
}
const arms=[];
for(const x of [-.57,.57]){
  const arm=new THREE.Mesh(new THREE.BoxGeometry(.22,.8,.25),jacket);
  arm.position.set(x,1.38,0);arm.castShadow=true;player.add(arm);arms.push(arm);
}
player.position.set(0,0,8);scene.add(player);

const crystals=[];
const crystalMat=new THREE.MeshStandardMaterial({color:0x5fffe0,emissive:0x16a98b,emissiveIntensity:1.5,metalness:.25,roughness:.2});
for(let i=0;i<10;i++){
  const c=new THREE.Mesh(new THREE.OctahedronGeometry(.48),crystalMat);
  const a=(i/10)*Math.PI*2;
  c.position.set(Math.sin(a)*(5+Math.random()*7),1.1,-8-i*6);
  c.castShadow=true;scene.add(c);crystals.push(c);
}

// Wandering shadow-creatures are non-violent obstacles: touching one resets the player to the safe start.
const roamers=[];
const roamerMat=mat(0x34414a);
for(let i=0;i<4;i++){
  const g=new THREE.Group();
  const orb=new THREE.Mesh(new THREE.SphereGeometry(.72,14,12),roamerMat);orb.position.y=.85;g.add(orb);
  const glow=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),new THREE.MeshBasicMaterial({color:0x9af6d8}));
  glow.position.set(0,1,.62);g.add(glow);
  g.position.set((i%2?1:-1)*(5+Math.random()*5),0,-12-i*17);
  scene.add(g);roamers.push({group:g,phase:Math.random()*6});
}

const state={score:0,elapsed:0,paused:true,ended:false,moveX:0,moveY:0,jump:false,running:false,vy:0};
const scoreEl=$('score'),timeEl=$('time'),message=$('message');
function updateHud(){
  scoreEl.textContent=`${state.score} / 10`;
  const sec=Math.floor(state.elapsed), mm=String(Math.floor(sec/60)).padStart(2,'0'), ss=String(sec%60).padStart(2,'0');
  timeEl.textContent=`${mm}:${ss}`;
}
function finish(win){
  state.paused=true;state.ended=true;
  $('endTitle').textContent=win?'تمت المهمة!':'انتهت الجولة';
  $('endText').textContent=win?'جمعت كل بلورات الطاقة بنجاح.':'اقترب منك أحد الكائنات. حاول مرة أخرى واجمع البلورات.';
  $('endScreen').classList.remove('hidden');
}
function start(){
  $('loading').classList.add('hidden');$('endScreen').classList.add('hidden');
  state.paused=false;state.ended=false;state.score=0;state.elapsed=0;state.vy=0;
  player.position.set(0,0,8);crystals.forEach((c,i)=>{c.visible=true;});
  updateHud();message.textContent='اجمع البلورات العشر وابتعد عن الكائنات';
}
$('startBtn').addEventListener('click',start);
$('restartBtn').addEventListener('click',start);
$('pauseBtn').addEventListener('click',()=>{if(state.ended)return;state.paused=!state.paused;message.textContent=state.paused?'اللعبة متوقفة مؤقتًا':'اجمع البلورات العشر وابتعد عن الكائنات';});

const keys={};
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault();});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
$('jumpBtn').addEventListener('pointerdown',()=>{if(player.position.y<.03)state.vy=7.5;});
$('runBtn').addEventListener('pointerdown',()=>state.running=true);
$('runBtn').addEventListener('pointerup',()=>state.running=false);
$('runBtn').addEventListener('pointerleave',()=>state.running=false);

// Mobile virtual joystick.
const joy=$('joystick'),stick=$('stick');let joyPointer=null;
function joyMove(e){
  const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  let dx=e.clientX-cx,dy=e.clientY-cy;const max=34,len=Math.hypot(dx,dy);
  if(len>max){dx=dx/len*max;dy=dy/len*max;}
  stick.style.transform=`translate(${dx}px,${dy}px)`;
  state.moveX=dx/max;state.moveY=dy/max;
}
joy.addEventListener('pointerdown',e=>{joyPointer=e.pointerId;joy.setPointerCapture(joyPointer);joyMove(e);});
joy.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer)joyMove(e);});
function joyEnd(){joyPointer=null;state.moveX=0;state.moveY=0;stick.style.transform='translate(0,0)';}
joy.addEventListener('pointerup',joyEnd);joy.addEventListener('pointercancel',joyEnd);

const clock=new THREE.Clock();
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04);
  if(!state.paused&&!state.ended){
    state.elapsed+=dt;
    const kx=(keys['d']||keys['arrowright']?1:0)-(keys['a']||keys['arrowleft']?1:0);
    const ky=(keys['s']||keys['arrowdown']?1:0)-(keys['w']||keys['arrowup']?1:0);
    const mx=Math.abs(state.moveX)>.08?state.moveX:kx;
    const my=Math.abs(state.moveY)>.08?state.moveY:ky;
    const len=Math.hypot(mx,my)||1, speed=state.running?8.5:5.2;
    const dx=mx/len*speed*dt, dz=my/len*speed*dt;
    player.position.x+=dx;player.position.z+=dz;
    player.position.x=THREE.MathUtils.clamp(player.position.x,-13,13);
    player.position.z=THREE.MathUtils.clamp(player.position.z,-88,13);
    if(Math.abs(dx)+Math.abs(dz)>.001){
      player.rotation.y=Math.atan2(dx,dz);
      const swing=Math.sin(state.elapsed*12)*.55;
      legs[0].rotation.x=swing;legs[1].rotation.x=-swing;
      arms[0].rotation.x=-swing*.7;arms[1].rotation.x=swing*.7;
    }else{legs.forEach(l=>l.rotation.x=0);arms.forEach(a=>a.rotation.x=0);}
    state.vy-=18*dt;player.position.y=Math.max(0,player.position.y+state.vy*dt);
    if(player.position.y===0)state.vy=0;
    crystals.forEach(c=>{
      if(!c.visible)return;c.rotation.y+=dt*1.8;c.position.y=1.1+Math.sin(state.elapsed*2+c.position.x)*.15;
      if(c.position.distanceTo(player.position.clone().add(new THREE.Vector3(0,1,0)))<1.35){
        c.visible=false;state.score++;message.textContent='بلورة طاقة جديدة!';if(state.score>=10)finish(true);
      }
    });
    roamers.forEach((r,i)=>{
      r.phase+=dt;
      r.group.position.x+=Math.sin(r.phase*.8+i)*dt*.75;
      r.group.position.z+=Math.cos(r.phase*.55+i)*dt*.55;
      r.group.rotation.y+=dt*.35;
      if(r.group.position.distanceTo(player.position)<1.25){
        player.position.set(0,0,8);message.textContent='رجعت لنقطة البداية، حاول تتجنب الكائنات';
      }
    });
    updateHud();
  }
  const target=new THREE.Vector3(player.position.x,player.position.y+1.3,player.position.z);
  const desired=new THREE.Vector3(player.position.x,player.position.y+4.4,player.position.z+8.5);
  camera.position.lerp(desired,.09);camera.lookAt(target);
  renderer.render(scene,camera);
}
animate();

addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
});
