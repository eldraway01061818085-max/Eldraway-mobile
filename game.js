import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
const $=id=>document.getElementById(id), view=$("view");
let scene,camera,renderer,clock,hero,started=false,score=0,quality="medium",jumpV=0,grounded=true;
const move={x:0,y:0},collectibles=[],colliders=[];
const rand=(a,b)=>a+Math.random()*(b-a);
function mat(color,rough=1,metal=0){return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});}
function mesh(g,m,p,s){const o=new THREE.Mesh(g,m);o.position.set(...p);if(s)o.scale.set(...s);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o;}
function makeGroundTexture(){
 const c=document.createElement("canvas");c.width=c.height=512;const x=c.getContext("2d");
 x.fillStyle="#435e42";x.fillRect(0,0,512,512);
 for(let i=0;i<18000;i++){const v=Math.floor(rand(35,105));x.fillStyle=`rgba(${v*.55|0},${v},${v*.55|0},${rand(.08,.35)})`;x.fillRect(rand(0,512),rand(0,512),rand(1,4),rand(1,4));}
 for(let i=0;i<500;i++){x.fillStyle=`rgba(25,35,23,${rand(.04,.13)})`;x.beginPath();x.ellipse(rand(0,512),rand(0,512),rand(2,13),rand(2,7),rand(0,6),0,Math.PI*2);x.fill();}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(8,8);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function tree(x,z,scale=1){
 const bark=mat("#514638"),leaf1=mat("#244b37"),leaf2=mat("#315c40");
 const trunk=mesh(new THREE.CylinderGeometry(.22*scale,.34*scale,3.4*scale,9),bark,[x,1.7*scale,z]);
 for(let j=0;j<3;j++){
  const crown=mesh(new THREE.SphereGeometry(1.25*scale,10,8),j===1?leaf2:leaf1,[x+rand(-.35,.35)*scale,(3.25+j*.55)*scale,z+rand(-.25,.25)*scale],[1.0,1.1,.95]);
 }
 // branching limbs
 for(let b=0;b<3;b++){const limb=mesh(new THREE.CylinderGeometry(.055*scale,.11*scale,1.5*scale,6),bark,[x+rand(-.55,.55)*scale,2.6*scale,z+rand(-.5,.5)*scale]);limb.rotation.z=rand(-.8,.8);}
 colliders.push({x,z,r:.7*scale});
}
function bush(x,z,s=1){
 const m=mat("#315b3c");for(let i=0;i<5;i++)mesh(new THREE.IcosahedronGeometry(.42*s,1),m,[x+rand(-.35,.35)*s,.35*s+rand(0,.25),z+rand(-.35,.35)*s],[1,rand(.7,1.2),1]);
}
function rock(x,z,s=1){
 const r=mesh(new THREE.DodecahedronGeometry(.6*s,1),mat("#66746a",.94),[x,.35*s,z],[rand(.8,1.4),.7,1]);r.rotation.set(rand(0,1),rand(0,6),rand(0,1));colliders.push({x,z,r:.65*s});
}
function createHero(){
 hero=new THREE.Group();scene.add(hero);
 const uniform=mat("#344b48",.9),vest=mat("#8c8c69"),skin=mat("#bd8c6a"),boots=mat("#1c2928"),pack=mat("#45564c");
 function part(g,m,p,s){const o=new THREE.Mesh(g,m);o.position.set(...p);if(s)o.scale.set(...s);o.castShadow=true;hero.add(o);return o;}
 part(new THREE.CapsuleGeometry(.34,.76,5,10),uniform,[0,1.25,0]);
 part(new THREE.BoxGeometry(.72,.55,.35),vest,[0,1.35,-.08]);
 part(new THREE.BoxGeometry(.42,.68,.25),pack,[0,1.38,.25]);
 part(new THREE.SphereGeometry(.25,16,12),skin,[0,2.03,0]);
 part(new THREE.SphereGeometry(.27,16,10,0,Math.PI*2,0,Math.PI*.52),boots,[0,2.12,0]);
 part(new THREE.CylinderGeometry(.12,.14,.68,8),uniform,[-.22,.48,0]);
 part(new THREE.CylinderGeometry(.12,.14,.68,8),uniform,[.22,.48,0]);
 part(new THREE.BoxGeometry(.18,.2,.36),boots,[-.22,.13,-.06]);
 part(new THREE.BoxGeometry(.18,.2,.36),boots,[.22,.13,-.06]);
 part(new THREE.CylinderGeometry(.09,.1,.65,8),uniform,[-.47,1.35,0]);
 part(new THREE.CylinderGeometry(.09,.1,.65,8),uniform,[.47,1.35,0]);
 hero.position.set(0,0,7);
}
function build(){
 scene=new THREE.Scene();scene.background=new THREE.Color("#a8c3bb");scene.fog=new THREE.Fog("#a8c3bb",35,105);
 scene.add(new THREE.HemisphereLight("#e3f5ed","#354b37",1.8));
 const sun=new THREE.DirectionalLight("#fff0d9",3.1);sun.position.set(-25,35,16);sun.castShadow=true;sun.shadow.mapSize.set(quality==="high"?2048:1024,quality==="low"?512:1024);sun.shadow.camera.left=-45;sun.shadow.camera.right=45;sun.shadow.camera.top=45;sun.shadow.camera.bottom=-45;scene.add(sun);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180,1,1),new THREE.MeshStandardMaterial({map:makeGroundTexture(),roughness:1}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
 // distant hills
 for(let i=0;i<16;i++){const h=rand(7,15),m=mat(i%2?"#536f60":"#60796a");mesh(new THREE.ConeGeometry(rand(8,15),h,7),m,[rand(-65,65),h/2-1,rand(-70,-38)]);}
 // forest rings with clearing around starting point
 for(let i=0;i<145;i++){let x=rand(-48,48),z=rand(-48,48);if(Math.hypot(x,z-7)<9)continue;tree(x,z,rand(.75,1.35));}
 for(let i=0;i<110;i++){let x=rand(-35,35),z=rand(-38,38);bush(x,z,rand(.65,1.25));}
 for(let i=0;i<42;i++){let x=rand(-32,32),z=rand(-35,35);rock(x,z,rand(.5,1.2));}
 // dirt track made of connected segments
 const dirt=mat("#8a795c");for(let i=0;i<20;i++){let z=25-i*3.2,x=Math.sin(i*.28)*2.5;const p=mesh(new THREE.BoxGeometry(5.2,.045,3.4),dirt,[x,.025,z]);p.rotation.y=Math.sin(i*.28)*-.1;p.receiveShadow=false;}
 // timber lookout cabin
 const cabin=new THREE.Group();scene.add(cabin);cabin.position.set(-13,0,-9);
 function cm(g,m,p,s){const o=new THREE.Mesh(g,m);o.position.set(...p);if(s)o.scale.set(...s);o.castShadow=true;o.receiveShadow=true;cabin.add(o);return o;}
 const wood=mat("#76553b"),plaster=mat("#b4a184"),roof=mat("#354b43"),dark=mat("#182a2a");
 cm(new THREE.BoxGeometry(8,3.4,6),plaster,[0,1.7,0]);
 cm(new THREE.BoxGeometry(8.7,.35,6.7),roof,[0,3.5,0]);
 cm(new THREE.BoxGeometry(1.4,2.1,.12),dark,[1,1.05,3.06]);
 for(let x of [-3.7,3.7])cm(new THREE.BoxGeometry(.25,3.7,.25),wood,[x,1.8,3.08]);
 for(let i=0;i<6;i++)cm(new THREE.BoxGeometry(8.4,.08,.12),wood,[0,.5+i*.48,3.12]);
 // lanterns and crates as environmental dressing
 for(let x of [-2.2,2.3]){cm(new THREE.BoxGeometry(.35,.55,.35),wood,[x,1.2,3.22]);}
 colliders.push({x:-13,z:-9,r:4.8});
 createHero();
 // collectible glowing markers
 const glow=new THREE.MeshStandardMaterial({color:"#9affdc",emissive:"#24d89c",emissiveIntensity:2,roughness:.25});
 for(let i=0;i<16;i++){const g=new THREE.Group();g.position.set(rand(-24,24),.9,rand(-26,23));scene.add(g);const orb=new THREE.Mesh(new THREE.OctahedronGeometry(.23,1),glow);g.add(orb);const ring=new THREE.Mesh(new THREE.TorusGeometry(.4,.025,7,24),mat("#b7ffe8"));ring.rotation.x=Math.PI/2;g.add(ring);collectibles.push({g,got:false});}
 camera=new THREE.PerspectiveCamera(66,view.clientWidth/view.clientHeight,.1,180);camera.position.set(0,5,16);
}
function setup(){renderer=new THREE.WebGLRenderer({antialias:quality!=="low",powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(devicePixelRatio,quality==="high"?1.7:1.2));renderer.setSize(view.clientWidth,view.clientHeight);renderer.shadowMap.enabled=quality!=="low";renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;view.appendChild(renderer.domElement);clock=new THREE.Clock();}
function resize(){if(!renderer)return;camera.aspect=view.clientWidth/view.clientHeight;camera.updateProjectionMatrix();renderer.setSize(view.clientWidth,view.clientHeight);}
function tick(){requestAnimationFrame(tick);const dt=Math.min(clock.getDelta(),.04);if(started){
 const forward=-move.y,side=move.x,mag=Math.hypot(forward,side);
 if(mag>.08){const dx=side/mag*5.2*dt,dz=forward/mag*5.2*dt,nx=hero.position.x+dx,nz=hero.position.z+dz;let blocked=colliders.some(c=>Math.hypot(nx-c.x,nz-c.z)<c.r+.55);if(!blocked){hero.position.x=nx;hero.position.z=nz;}hero.rotation.y=Math.atan2(side,forward);}
 if(!grounded){hero.position.y+=jumpV*dt;jumpV-=13*dt;if(hero.position.y<=0){hero.position.y=0;grounded=true;jumpV=0;}}
 collectibles.forEach(c=>{if(!c.got){c.g.rotation.y+=dt;c.g.position.y=.9+Math.sin(performance.now()*.002+c.g.position.x)*.12;}});
 const target=new THREE.Vector3(hero.position.x,hero.position.y+4.2,hero.position.z+8);camera.position.lerp(target,1-Math.pow(.001,dt));camera.lookAt(hero.position.x,hero.position.y+1.2,hero.position.z-1.7);
 }renderer.render(scene,camera);}
function toast(t){$("message").textContent=t;}
function bind(){
 const joy=$("stick"),knob=$("knob");let active=false;
 const update=e=>{const r=joy.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,l=Math.hypot(dx,dy),m=Math.min(35,l),a=Math.atan2(dy,dx);knob.style.left=35+Math.cos(a)*m+"px";knob.style.top=35+Math.sin(a)*m+"px";move.x=Math.cos(a)*m/35;move.y=Math.sin(a)*m/35;};
 const reset=()=>{active=false;move.x=move.y=0;knob.style.left="35px";knob.style.top="35px";};
 joy.addEventListener("pointerdown",e=>{active=true;joy.setPointerCapture(e.pointerId);update(e);});joy.addEventListener("pointermove",e=>{if(active)update(e);});joy.addEventListener("pointerup",reset);joy.addEventListener("pointercancel",reset);
 $("play").onclick=()=>{$("start").classList.add("hide");started=true;toast("استكشف الغابة واجمع العلامات المضيئة");};
 $("menu").onclick=()=>{$("start").classList.remove("hide");started=false;};
 $("jump").onclick=()=>{if(grounded){jumpV=5.1;grounded=false;}};
 $("collect").onclick=()=>{let best=null,dmin=2.4;for(const c of collectibles){if(c.got)continue;const d=c.g.position.distanceTo(hero.position);if(d<dmin){best=c;dmin=d;}}if(best){best.got=true;best.g.visible=false;score++;$("score").textContent=score;toast("تم جمع علامة استكشاف");}else toast("اقترب من علامة الضوء ثم اضغط جمع");};
 $("quality").onchange=()=>{quality=$("quality").value;renderer.setPixelRatio(Math.min(devicePixelRatio,quality==="high"?1.7:1.2));renderer.shadowMap.enabled=quality!=="low";renderer.shadowMap.needsUpdate=true;resize();toast("تم تغيير جودة العرض");};
}
try{quality=$("quality").value;build();setup();bind();window.addEventListener("resize",resize);tick();$("loading").classList.add("hide");}catch(e){console.error(e);$("loading").innerHTML="<b>تعذر تشغيل المشهد ثلاثي الأبعاد</b><span>حدّث الصفحة وتأكد من اتصال الإنترنت ودعم WebGL.</span>";}
