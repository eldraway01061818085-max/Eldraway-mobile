import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function createRoadAndGroundTextures(repeatX = 20, repeatY = 20) {
  const size = 512;
  const colorCanvas = makeCanvas(size, size);
  const roughCanvas = makeCanvas(size, size);
  const bumpCanvas = makeCanvas(size, size);

  const cCtx = colorCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');

  cCtx.fillStyle = '#6c6858';
  cCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#dadada';
  rCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 4200; i++) {
    const x = (i * 73) % size;
    const y = (i * 137) % size;
    const shade = 84 + (i % 46);
    cCtx.fillStyle = `rgba(${shade}, ${shade - 4}, ${shade - 14}, 0.22)`;
    cCtx.fillRect(x, y, 2, 2);

    const bVal = 96 + (i % 60);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(x, y, 2, 2);
  }

  cCtx.strokeStyle = 'rgba(40, 38, 32, 0.45)';
  cCtx.lineWidth = 3;
  bCtx.strokeStyle = 'rgb(45,45,45)';
  bCtx.lineWidth = 4;

  const step = 128;
  for (let g = 0; g <= size; g += step) {
    cCtx.beginPath(); cCtx.moveTo(g, 0); cCtx.lineTo(g, size); cCtx.stroke();
    cCtx.beginPath(); cCtx.moveTo(0, g); cCtx.lineTo(size, g); cCtx.stroke();
    bCtx.beginPath(); bCtx.moveTo(g, 0); bCtx.lineTo(g, size); bCtx.stroke();
    bCtx.beginPath(); bCtx.moveTo(0, g); bCtx.lineTo(size, g); bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);

  [map, roughnessMap, bumpMap].forEach((tex) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  });
  map.colorSpace = THREE.SRGBColorSpace;

  return { map, roughnessMap, bumpMap };
}

export function createDaySkyTexture() {
  const canvas = makeCanvas(1024, 512);
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#2563eb');
  grad.addColorStop(0.45, '#60a5fa');
  grad.addColorStop(0.75, '#bae6fd');
  grad.addColorStop(1.0, '#e0f2fe');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  const clouds = [
    [150, 125, 65], [205, 118, 82], [260, 132, 62],
    [530, 102, 72], [595, 96, 92], [655, 110, 66],
    [840, 145, 76], [900, 138, 60]
  ];
  ctx.fillStyle = 'rgba(255, 255, 255, 0.74)';
  for (const [cx, cy, r] of clouds) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const skyTex = new THREE.CanvasTexture(canvas);
  skyTex.mapping = THREE.EquirectangularReflectionMapping;
  skyTex.colorSpace = THREE.SRGBColorSpace;
  return skyTex;
}
