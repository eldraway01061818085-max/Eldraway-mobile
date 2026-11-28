(() => {
  const $ = id => document.getElementById(id);
  const menu = $("mainMenu"), screen = $("gameScreen"), canvas = $("world");
  const ctx = canvas.getContext("2d");
  const player = {x:0,z:0,jump:0,vz:0,score:0};
  const input = {x:0,y:0};
  let running=false, last=0, dpr=1, map="forest", quality="medium";
  let tokens=[];
  const maps = {
    forest:{name:"الغابة",sky:"#9bc9c5",ground:"#315b45",accent:"#8ad8a0",tree:"#174d3c"},
    desert:{name:"الصحراء",sky:"#e8c18c",ground:"#9b7549",accent:"#f5d37d",tree:"#80633e"},
    night:{name:"المدينة الليلية",sky:"#182b4b",ground:"#263747",accent:"#62d8dc",tree:"#172633"}
  };
  function resize(){
    dpr=Math.min(window.devicePixelRatio||1, quality==="high"?2:1.25);
    canvas.width=Math.floor(canvas.clientWidth*dpr);
    canvas.height=Math.floor(canvas.clientHeight*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  function makeTokens(){
    tokens=[];
    for(let i=0;i<12;i++) tokens.push({x:(Math.random()-.5)*15,z:3+Math.random()*20,got:false,phase:Math.random()*6});
  }
  function start(){
    map=$("mapSelect").value; quality=$("qualitySelect").value;
    $("mapTag").textContent=maps[map].name;
    player.x=0;player.z=0;player.score=0;$("score").textContent="0";
    makeTokens(); menu.classList.add("hidden");screen.classList.remove("hidden");
    running=true;last=0;resize();requestAnimationFrame(loop);
  }
  function stop(){running=false;screen.classList.add("hidden");menu.classList.remove("hidden");}
  $("startBtn").addEventListener("click",start);
  $("exitBtn").addEventListener("click",stop);
  window.addEventListener("resize",resize);
  function project(x,z,y=0){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const scale=Math.min(w,h)*.095/(1+z*.055);
    return [w/2+(x-player.x)*scale,h*.53+(z-player.z)*scale*.48-y*scale,scale];
  }
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight,theme=maps[map];
    const sky=ctx.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,theme.sky);sky.addColorStop(.56,theme.sky);sky.addColorStop(.57,theme.ground);sky.addColorStop(1,"#102a27");
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    // distant silhouettes
    for(let i=0;i<18;i++){
      const x=(i-9)*3.4,z=19+(i%4)*2.2,[px,py,s]=project(x,z);
      ctx.fillStyle=theme.tree;ctx.globalAlpha=.75;
      ctx.beginPath();ctx.arc(px,py-s*.8,s*.48,0,Math.PI*2);ctx.fill();
      ctx.fillRect(px-s*.09,py-s*.45,s*.18,s*.55);
    }
    ctx.globalAlpha=1;
    // ground tiles
    for(let z=22;z>=1;z--) for(let x=-12;x<=12;x++){
      const [px,py,s]=project(x,z);
      ctx.fillStyle=(x+z)%2?"#ffffff08":"#00000008";
      ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+s,py+s*.22);ctx.lineTo(px,py+s*.44);ctx.lineTo(px-s,py+s*.22);ctx.closePath();ctx.fill();
    }
    // exploration markers
    tokens.forEach(t=>{
      if(t.got)return;
      const [px,py,s]=project(t.x,t.z,Math.sin(performance.now()/450+t.phase)*.12+.25);
      ctx.fillStyle=theme.accent;ctx.shadowColor=theme.accent;ctx.shadowBlur=14;
      ctx.beginPath();ctx.arc(px,py,s*.13,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
    });
    drawPlayer();
  }
  function drawPlayer(){
    const [x,y,s]=project(0,0,player.jump);
    ctx.fillStyle="#0007";ctx.beginPath();ctx.ellipse(x,y,s*.3,s*.12,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#142d42";ctx.fillRect(x-s*.19,y-s*.77,s*.38,s*.62);
    ctx.fillStyle="#d9b18c";ctx.beginPath();ctx.arc(x,y-s*.91,s*.18,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#0b1724";ctx.fillRect(x-s*.17,y-s*.18,s*.13,s*.29);ctx.fillRect(x+s*.04,y-s*.18,s*.13,s*.29);
    ctx.fillStyle="#72e0d1";ctx.fillRect(x-s*.21,y-s*.73,s*.42,s*.08);
  }
  function loop(t){
    if(!running)return;
    const dt=Math.min((t-last)/16.67||1,2);last=t;
    player.x+=input.x*.075*dt;player.z+=input.y*.075*dt;
    player.x=Math.max(-9,Math.min(9,player.x));player.z=Math.max(-1,Math.min(15,player.z));
    player.jump+=player.vz*dt;player.vz-=.018*dt;
    if(player.jump<0){player.jump=0;player.vz=0;}
    tokens.forEach(tok=>{
      if(!tok.got&&Math.hypot(tok.x-player.x,(tok.z-player.z)*.7)<.8){
        tok.got=true;player.score+=1;$("score").textContent=String(player.score);
      }
    });
    draw();requestAnimationFrame(loop);
  }
  const stick=$("joystick"),knob=$("stickKnob");let active=false;
  function moveStick(e){
    const r=stick.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
    const len=Math.hypot(dx,dy),m=Math.min(34,len),a=Math.atan2(dy,dx);
    knob.style.left=(34+Math.cos(a)*m)+"px";knob.style.top=(34+Math.sin(a)*m)+"px";
    input.x=Math.cos(a)*m/34;input.y=Math.sin(a)*m/34;
  }
  stick.addEventListener("pointerdown",e=>{active=true;stick.setPointerCapture(e.pointerId);moveStick(e);});
  stick.addEventListener("pointermove",e=>{if(active)moveStick(e);});
  function reset(){active=false;input.x=0;input.y=0;knob.style.left="34px";knob.style.top="34px";}
  stick.addEventListener("pointerup",reset);stick.addEventListener("pointercancel",reset);
  $("jumpBtn").addEventListener("click",()=>{if(player.jump===0)player.vz=.28;});
  $("interactBtn").addEventListener("click",()=>{
    const target=tokens.find(tok=>!tok.got&&Math.hypot(tok.x-player.x,(tok.z-player.z)*.7)<1.5);
    if(target){target.got=true;player.score++;$("score").textContent=String(player.score);}
    else $("hint").textContent="اقترب من الشارة المضيئة ثم اضغط جمع";
  });
  if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
})();