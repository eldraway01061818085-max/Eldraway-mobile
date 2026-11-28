const $=id=>document.getElementById(id);
const menu=$("menu"),game=$("game"),canvas=$("world"),ctx=canvas.getContext("2d");
let running=false,player={x:0,z:0,y:0,vy:0,health:100,score:0},peer={x:3,z:2},keys={x:0,y:0},look=0,net=null,channel=null,mode="solo",last=0;
function show(el){el.classList.remove("hidden")}function hide(el){el.classList.add("hidden")}
function resize(){canvas.width=innerWidth*devicePixelRatio;canvas.height=innerHeight*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0)}
addEventListener("resize",resize);resize();
function start(m){mode=m;hide(menu);show(game);running=true;$("modeLabel").textContent=m==="solo"?"فردي":"جماعي محلي";requestAnimationFrame(loop)}
$("soloBtn").onclick=()=>start("solo");
$("exitBtn").onclick=()=>{running=false;hide(game);show(menu)};
$("helpBtn").onclick=()=>show($("helpPanel"));$("closeHelp").onclick=()=>hide($("helpPanel"));
$("hostBtn").onclick=()=>{show($("netPanel"));show($("hostArea"));hide($("joinArea"));createHost()};
$("joinBtn").onclick=()=>{show($("netPanel"));hide($("hostArea"));show($("joinArea"));};
$("closeNet").onclick=()=>hide($("netPanel"));
function status(s){$("netStatus").textContent=s}
function setupPC(){net=new RTCPeerConnection({iceServers:[]});net.ondatachannel=e=>{channel=e.channel;wireChannel()};net.onconnectionstatechange=()=>{status("حالة الاتصال: "+net.connectionState);if(net.connectionState==="connected")show($("peerTag"))};}
function wireChannel(){channel.onopen=()=>{status("تم الاتصال! ابدأوا اللعب.");show($("peerTag"))};channel.onmessage=e=>{try{const d=JSON.parse(e.data);peer.x=d.x;peer.z=d.z}catch{}}}
async function gathered(pc){if(pc.iceGatheringState==="complete")return;await new Promise(resolve=>{const f=()=>{if(pc.iceGatheringState==="complete"){pc.removeEventListener("icegatheringstatechange",f);resolve()}};pc.addEventListener("icegatheringstatechange",f);setTimeout(resolve,9000)})}
async function createHost(){try{setupPC();channel=net.createDataChannel("game");wireChannel();const offer=await net.createOffer();await net.setLocalDescription(offer);status("جارٍ تجهيز رمز الاتصال...");await gathered(net);$("offerText").value=btoa(unescape(encodeURIComponent(JSON.stringify(net.localDescription))));status("انسخ رمز العرض وأرسله لصديقك.");}catch(e){status("تعذر إنشاء الغرفة: "+e.message)}}
$("copyOffer").onclick=()=>navigator.clipboard?.writeText($("offerText").value).then(()=>status("تم نسخ رمز العرض."));
$("applyAnswer").onclick=async()=>{try{const d=JSON.parse(decodeURIComponent(escape(atob($("answerInput").value.trim()))));await net.setRemoteDescription(d);status("تم إرسال الرد، انتظر اتصال الصديق.");}catch(e){status("رمز الرد غير صحيح.")}};
$("makeAnswer").onclick=async()=>{try{setupPC();const d=JSON.parse(decodeURIComponent(escape(atob($("offerInput").value.trim()))));await net.setRemoteDescription(d);const a=await net.createAnswer();await net.setLocalDescription(a);await gathered(net);$("answerText").value=btoa(unescape(encodeURIComponent(JSON.stringify(net.localDescription))));status("أرسل رمز الرد لصاحب الغرفة.");}catch(e){status("تعذر قراءة رمز العرض.")}};
$("copyAnswer").onclick=()=>navigator.clipboard?.writeText($("answerText").value).then(()=>status("تم نسخ رمز الرد."));
function project(x,z,y=0){const w=innerWidth,h=innerHeight,scale=Math.min(w,h)*.12/(1+z*.10);return [w/2+(x-player.x)*scale+look*70,h*.48+(z-player.z)*scale*.55-y*scale*1.4,scale]}
function drawWorld(){const w=innerWidth,h=innerHeight;ctx.clearRect(0,0,w,h);let sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,"#70b7d3");sky.addColorStop(.55,"#c4e4dc");sky.addColorStop(.56,"#537e58");sky.addColorStop(1,"#183c32");ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
ctx.fillStyle="#d8e6d0";ctx.beginPath();ctx.arc(w*.78,h*.18,34,0,Math.PI*2);ctx.fill();
for(let z=18;z>=1;z--){for(let x=-9;x<=9;x++){let [px,py,s]=project(x,z);let size=s*.85;ctx.fillStyle=((x+z)%2)?"#477a50":"#3e7048";ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+size,py+size*.18);ctx.lineTo(px,py+size*.36);ctx.lineTo(px-size,py+size*.18);ctx.closePath();ctx.fill();}}
for(let i=0;i<11;i++){let x=(i-5)*2.7,z=5+(i%4)*3,[px,py,s]=project(x,z);ctx.fillStyle="#624b36";ctx.fillRect(px-s*.12,py-s*.9,s*.24,s*.9);ctx.fillStyle="#176044";ctx.beginPath();ctx.arc(px,py-s, s*.55,0,Math.PI*2);ctx.fill();}
drawPlayer(0,0,true);if(mode==="multi")drawPlayer(peer.x,peer.z,false);
}
function drawPlayer(x,z,main){let [px,py,s]=project(x,z,player.y);ctx.fillStyle="#0005";ctx.beginPath();ctx.ellipse(px,py,s*.28,s*.12,0,0,7);ctx.fill();ctx.fillStyle=main?"#173d75":"#a34b2c";ctx.fillRect(px-s*.2,py-s*.8,s*.4,s*.65);ctx.fillStyle="#e8bd91";ctx.beginPath();ctx.arc(px,py-s*.95,s*.19,0,7);ctx.fill();ctx.fillStyle="#18202a";ctx.fillRect(px-s*.2,py-s*.18,s*.14,s*.3);ctx.fillRect(px+s*.06,py-s*.18,s*.14,s*.3);if(!main){ctx.fillStyle="#fff";ctx.font="12px Arial";ctx.textAlign="center";ctx.fillText("صديقك",px,py-s*1.25)}}
function loop(t){if(!running)return;let dt=Math.min((t-last)/16||1,2);last=t;player.x+=keys.x*.075*dt;player.z+=keys.y*.075*dt;player.z=Math.max(-2,Math.min(15,player.z));player.y+=player.vy*dt;player.vy-=.018*dt;if(player.y<0){player.y=0;player.vy=0}$("score").textContent=player.score;drawWorld();if(channel&&channel.readyState==="open"&&Math.floor(t/80)!==Math.floor((t-dt*16)/80))channel.send(JSON.stringify({x:player.x,z:player.z}));requestAnimationFrame(loop)}
let stick=$("stick"),knob=$("knob"),active=false;
stick.addEventListener("pointerdown",e=>{active=true;stick.setPointerCapture(e.pointerId);moveStick(e)});
stick.addEventListener("pointermove",e=>{if(active)moveStick(e)});
function moveStick(e){let r=stick.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),m=Math.min(38,len),a=Math.atan2(dy,dx);knob.style.left=(38+Math.cos(a)*m)+"px";knob.style.top=(38+Math.sin(a)*m)+"px";keys.x=Math.cos(a)*m/38;keys.y=Math.sin(a)*m/38}
function resetStick(){active=false;keys.x=keys.y=0;knob.style.left="36px";knob.style.top="36px"}stick.addEventListener("pointerup",resetStick);stick.addEventListener("pointercancel",resetStick);
$("jumpBtn").onclick=()=>{if(player.y===0)player.vy=.28};$("actionBtn").onclick=()=>{player.score+=10};
let lookStart=null;canvas.addEventListener("pointerdown",e=>{if(e.clientX>innerWidth*.48)lookStart=e.clientX});canvas.addEventListener("pointermove",e=>{if(lookStart!==null){look=Math.max(-2,Math.min(2,look+(e.clientX-lookStart)/innerWidth));lookStart=e.clientX}});canvas.addEventListener("pointerup",()=>lookStart=null);
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
