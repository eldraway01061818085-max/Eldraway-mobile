import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function createDesertSandTextures(repeatX = 36, repeatY = 36) {
  const size = 512;
  const colorCanvas = makeCanvas(size, size);
  const roughCanvas = makeCanvas(size, size);
  const bumpCanvas = makeCanvas(size, size);

  const cCtx = colorCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');

  const grad = cCtx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0.0, '#e3be84');
  grad.addColorStop(0.5, '#d2a668');
  grad.addColorStop(1.0, '#be8e4f');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#e8e8e8';
  rCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // تموجات رملية متعرجة (Wind Ripples)
  for (let y = 0; y < size; y += 6) {
    const crest = Math.sin((y / size) * Math.PI * 22);
    cCtx.strokeStyle = crest > 0 ? 'rgba(255, 243, 210, 0.22)' : 'rgba(110, 72, 28, 0.20)';
    cCtx.lineWidth = 2.5;
    cCtx.beginPath();
    for (let x = 0; x <= size; x += 12) {
      const waveY = y + Math.sin((x / size) * Math.PI * 8 + y * 0.06) * 4.2;
      if (x === 0) cCtx.moveTo(x, waveY);
      else cCtx.lineTo(x, waveY);
    }
    cCtx.stroke();

    bCtx.strokeStyle = crest > 0 ? 'rgb(175,175,175)' : 'rgb(85,85,85)';
    bCtx.lineWidth = 2.5;
    bCtx.beginPath();
    for (let x = 0; x <= size; x += 12) {
      const waveY = y + Math.sin((x / size) * Math.PI * 8 + y * 0.06) * 4.2;
      if (x === 0) bCtx.moveTo(x, waveY);
      else bCtx.lineTo(x, waveY);
    }
    bCtx.stroke();
  }

  // حبيبات رمل وذرات معدنية خفيفة
  for (let i = 0; i < 8500; i++) {
    const x = (i * 113) % size;
    const y = (i * 197) % size;
    const mode = i % 3;
    cCtx.fillStyle = mode === 0
      ? 'rgba(255, 248, 226, 0.28)'
      : (mode === 1 ? 'rgba(102, 65, 22, 0.24)' : 'rgba(176, 132, 74, 0.18)');
    cCtx.fillRect(x, y, 2, 2);

    const bVal = mode === 0 ? 195 : (mode === 1 ? 65 : 128);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(x, y, 2, 2);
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
