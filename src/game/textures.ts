import * as THREE from 'three';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export interface HotelTextures {
  marble: PbrTextureSet;
  parquet: PbrTextureSet;
  wallpaper: PbrTextureSet;
  redWall: PbrTextureSet;
  stone: PbrTextureSet;
  ceiling: PbrTextureSet;
  wood: PbrTextureSet;
  brass: PbrTextureSet;
  carpet: PbrTextureSet;
  carpetStraight: PbrTextureSet;
  carpetCorner: PbrTextureSet;
  carpetTee: PbrTextureSet;
  carpetCross: PbrTextureSet;
  carpetEnd: PbrTextureSet;
  bookcaseFront: THREE.CanvasTexture;
  portraits: THREE.CanvasTexture[];
  forestGround: PbrTextureSet;
  bark: PbrTextureSet;
  cctvScreens: THREE.CanvasTexture[];
  dustSprite: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Generate a tangent-space normal map from a grayscale height canvas. */
function heightToNormal(heightCanvas: HTMLCanvasElement, strength: number): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d')!;
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx /= len;
      ny /= len;
      nz /= len;
      const i = (y * w + x) * 4;
      dst[i] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[i + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);

  const tex = new THREE.CanvasTexture(outCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createMarbleSet(anisotropy: number): PbrTextureSet {
  const size = 512;
  const rng = seededRandom(101);
  const cMap = document.createElement('canvas');
  const cH = document.createElement('canvas');
  const cR = document.createElement('canvas');
  cMap.width = cH.width = cR.width = size;
  cMap.height = cH.height = cR.height = size;
  const m = cMap.getContext('2d')!;
  const h = cH.getContext('2d')!;
  const r = cR.getContext('2d')!;

  const tiles = 4;
  const ts = size / tiles;
  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const dark = (tx + ty) % 2 === 0;
      const base = dark ? 28 + Math.floor(rng() * 14) : 112 + Math.floor(rng() * 20);
      m.fillStyle = dark
        ? `rgb(${base + 4}, ${base}, ${base + 2})`
        : `rgb(${base + 6}, ${base}, ${base - 8})`;
      m.fillRect(tx * ts, ty * ts, ts, ts);

      h.fillStyle = '#d4d4d4';
      h.fillRect(tx * ts + 2, ty * ts + 2, ts - 4, ts - 4);

      // Polished yet aged roughness
      const rv = dark ? 42 + Math.floor(rng() * 48) : 56 + Math.floor(rng() * 52);
      r.fillStyle = `rgb(${rv},${rv},${rv})`;
      r.fillRect(tx * ts, ty * ts, ts, ts);

      // Organic marble veining
      for (let v = 0; v < 5; v++) {
        m.strokeStyle = dark ? `rgba(120,104,96,${0.12 + rng() * 0.14})` : `rgba(52,44,40,${0.12 + rng() * 0.16})`;
        m.lineWidth = 0.8 + rng() * 2.0;
        m.beginPath();
        let vx = tx * ts + rng() * ts;
        let vy = ty * ts;
        m.moveTo(vx, vy);
        for (let s = 1; s <= 6; s++) {
          vx += (rng() - 0.5) * 44;
          vy = ty * ts + (s / 6) * ts;
          m.lineTo(vx, vy);
        }
        m.stroke();
      }

      // Grout joints
      m.strokeStyle = 'rgba(10,7,8,0.85)';
      m.lineWidth = 3;
      m.strokeRect(tx * ts, ty * ts, ts, ts);
      h.strokeStyle = '#333333';
      h.lineWidth = 4;
      h.strokeRect(tx * ts, ty * ts, ts, ts);
      r.strokeStyle = '#e5e5e5';
      r.lineWidth = 4;
      r.strokeRect(tx * ts, ty * ts, ts, ts);
    }
  }

  // Wet crimson/dark puddles for Lumen-like mirror reflection contrast
  for (let p = 0; p < 5; p++) {
    const px = rng() * size;
    const py = rng() * size;
    const pr = 36 + rng() * 64;
    const grad = r.createRadialGradient(px, py, 6, px, py, pr);
    grad.addColorStop(0, 'rgba(12,12,12,0.92)');
    grad.addColorStop(1, 'rgba(12,12,12,0)');
    r.fillStyle = grad;
    r.beginPath();
    r.arc(px, py, pr, 0, Math.PI * 2);
    r.fill();

    const mGrad = m.createRadialGradient(px, py, 4, px, py, pr);
    mGrad.addColorStop(0, 'rgba(48,8,12,0.45)');
    mGrad.addColorStop(1, 'rgba(48,8,12,0)');
    m.fillStyle = mGrad;
    m.beginPath();
    m.arc(px, py, pr, 0, Math.PI * 2);
    m.fill();
  }

  // Grime speckles
  for (let i = 0; i < 650; i++) {
    const x = rng() * size;
    const y = rng() * size;
    m.fillStyle = `rgba(18,12,12,${rng() * 0.25})`;
    m.fillRect(x, y, 2, 2);
  }

  return {
    map: finalizeTexture(cMap, true, anisotropy),
    normalMap: (() => {
      const n = heightToNormal(cH, 2.2);
      n.anisotropy = anisotropy;
      return n;
    })(),
    roughnessMap: finalizeTexture(cR, false, anisotropy),
  };
}

function createParquetSet(anisotropy: number): PbrTextureSet {
  const size = 512;
  const rng = seededRandom(202);
  const cMap = document.createElement('canvas');
  const cH = document.createElement('canvas');
  const cR = document.createElement('canvas');
  cMap.width = cH.width = cR.width = size;
  cMap.height = cH.height = cR.height = size;
  const m = cMap.getContext('2d')!;
  const h = cH.getContext('2d')!;
  const r = cR.getContext('2d')!;

  m.fillStyle = '#1f130d';
  m.fillRect(0, 0, size, size);
  h.fillStyle = '#999999';
  h.fillRect(0, 0, size, size);
  r.fillStyle = '#828282';
  r.fillRect(0, 0, size, size);

  const plankH = 32;
  const plankW = 128;
  for (let row = 0; row < size / plankH; row++) {
    const offset = (row % 2) * (plankW / 2);
    for (let col = -1; col <= size / plankW; col++) {
      const x = col * plankW + offset;
      const y = row * plankH;
      const tone = 38 + Math.floor(rng() * 24);
      m.fillStyle = `rgb(${tone + 18}, ${tone}, ${Math.max(10, tone - 14)})`;
      m.fillRect(x + 1, y + 1, plankW - 2, plankH - 2);

      // Wood grain streaks
      for (let g = 0; g < 10; g++) {
        m.fillStyle = `rgba(14,7,4,${0.12 + rng() * 0.22})`;
        m.fillRect(x + 2, y + 2 + rng() * (plankH - 4), plankW - 4, 1.3);
      }

      const rv = 92 + Math.floor(rng() * 68);
      r.fillStyle = `rgb(${rv},${rv},${rv})`;
      r.fillRect(x + 1, y + 1, plankW - 2, plankH - 2);

      h.fillStyle = `rgb(${165 + Math.floor(rng() * 45)},180,180)`;
      h.fillRect(x + 1, y + 1, plankW - 2, plankH - 2);

      m.strokeStyle = '#0d0704';
      m.lineWidth = 2;
      m.strokeRect(x, y, plankW, plankH);
      h.strokeStyle = '#222222';
      h.lineWidth = 2.5;
      h.strokeRect(x, y, plankW, plankH);
    }
  }

  // Aged scratches & damp stain
  for (let s = 0; s < 35; s++) {
    m.strokeStyle = `rgba(12,6,4,${0.25 + rng() * 0.3})`;
    m.lineWidth = 1;
    const x = rng() * size;
    const y = rng() * size;
    m.beginPath();
    m.moveTo(x, y);
    m.lineTo(x + (rng() - 0.5) * 90, y + (rng() - 0.5) * 20);
    m.stroke();
  }

  return {
    map: finalizeTexture(cMap, true, anisotropy),
    normalMap: (() => {
      const n = heightToNormal(cH, 2.8);
      n.anisotropy = anisotropy;
      return n;
    })(),
    roughnessMap: finalizeTexture(cR, false, anisotropy),
  };
}

function createWallpaperSet(anisotropy: number, redTint = false): PbrTextureSet {
  const size = 512;
  const rng = seededRandom(redTint ? 309 : 303);
  const cMap = document.createElement('canvas');
  const cH = document.createElement('canvas');
  const cR = document.createElement('canvas');
  cMap.width = cH.width = cR.width = size;
  cMap.height = cH.height = cR.height = size;
  const m = cMap.getContext('2d')!;
  const h = cH.getContext('2d')!;
  const r = cR.getContext('2d')!;

  // Base aged damask background
  m.fillStyle = redTint ? '#2b090d' : '#2a1619';
  m.fillRect(0, 0, size, size);
  h.fillStyle = '#808080';
  h.fillRect(0, 0, size, size);
  r.fillStyle = '#c8c8c8';
  r.fillRect(0, 0, size, size);

  // Subtle vertical stripes
  for (let x = 0; x < size; x += 32) {
    m.fillStyle = redTint ? 'rgba(65, 10, 16, 0.45)' : 'rgba(56, 30, 28, 0.45)';
    m.fillRect(x, 0, 14, size);
    r.fillStyle = 'rgba(155, 155, 155, 0.4)';
    r.fillRect(x, 0, 14, size);
  }

  // Ornate Art-Deco diamond damask motif
  m.strokeStyle = redTint ? 'rgba(155, 42, 46, 0.42)' : 'rgba(138, 104, 58, 0.34)';
  h.strokeStyle = '#c6c6c6';
  for (let y = 0; y < size + 64; y += 64) {
    for (let x = 0; x < size + 64; x += 64) {
      const ox = (Math.floor(y / 64) % 2) * 32;
      m.lineWidth = 2;
      m.beginPath();
      m.moveTo(x + ox, y - 22);
      m.lineTo(x + ox + 18, y);
      m.lineTo(x + ox, y + 22);
      m.lineTo(x + ox - 18, y);
      m.closePath();
      m.stroke();

      m.fillStyle = redTint ? 'rgba(130, 22, 28, 0.32)' : 'rgba(128, 92, 52, 0.25)';
      m.beginPath();
      m.arc(x + ox, y, 5, 0, Math.PI * 2);
      m.fill();

      h.lineWidth = 2.5;
      h.beginPath();
      h.moveTo(x + ox, y - 22);
      h.lineTo(x + ox + 18, y);
      h.lineTo(x + ox, y + 22);
      h.lineTo(x + ox - 18, y);
      h.closePath();
      h.stroke();
    }
  }

  // Lower dark mahogany wainscoting panelling (bottom 32%)
  const wainY = Math.floor(size * 0.68);
  m.fillStyle = '#1b0f0a';
  m.fillRect(0, wainY, size, size - wainY);
  m.fillStyle = '#5a4326';
  m.fillRect(0, wainY - 8, size, 10);
  h.fillStyle = '#efefef';
  h.fillRect(0, wainY - 8, size, 10);
  r.fillStyle = '#707070';
  r.fillRect(0, wainY, size, size - wainY);

  for (let px = 16; px < size; px += 128) {
    m.strokeStyle = '#332016';
    m.lineWidth = 5;
    m.strokeRect(px, wainY + 20, 96, size - wainY - 36);
    h.strokeStyle = '#dedede';
    h.lineWidth = 6;
    h.strokeRect(px, wainY + 20, 96, size - wainY - 36);
  }

  // Crown molding at top
  m.fillStyle = '#1e1410';
  m.fillRect(0, 0, size, 24);
  m.fillStyle = '#624829';
  m.fillRect(0, 22, size, 6);

  // Damp peeling water stains & crimson smears
  for (let s = 0; s < 14; s++) {
    const sx = rng() * size;
    const sy = rng() * wainY;
    const sr = 20 + rng() * 55;
    const grad = m.createRadialGradient(sx, sy, 4, sx, sy, sr);
    if (redTint && s % 2 === 0) {
      grad.addColorStop(0, 'rgba(95, 5, 10, 0.65)');
      grad.addColorStop(1, 'rgba(95, 5, 10, 0)');
    } else {
      grad.addColorStop(0, 'rgba(10, 6, 6, 0.55)');
      grad.addColorStop(1, 'rgba(10, 6, 6, 0)');
    }
    m.fillStyle = grad;
    m.beginPath();
    m.arc(sx, sy, sr, 0, Math.PI * 2);
    m.fill();
  }

  return {
    map: finalizeTexture(cMap, true, anisotropy),
    normalMap: (() => {
      const n = heightToNormal(cH, 2.4);
      n.anisotropy = anisotropy;
      return n;
    })(),
    roughnessMap: finalizeTexture(cR, false, anisotropy),
  };
}

function createStoneSet(anisotropy: number): PbrTextureSet {
  const size = 512;
  const rng = seededRandom(404);
  const cMap = document.createElement('canvas');
  const cH = document.createElement('canvas');
  const cR = document.createElement('canvas');
  cMap.width = cH.width = cR.width = size;
  cMap.height = cH.height = cR.height = size;
  const m = cMap.getContext('2d')!;
  const h = cH.getContext('2d')!;
  const r = cR.getContext('2d')!;

  m.fillStyle = '#181414';
  m.fillRect(0, 0, size, size);
  h.fillStyle = '#404040';
  h.fillRect(0, 0, size, size);
  r.fillStyle = '#d0d0d0';
  r.fillRect(0, 0, size, size);

  const bh = 32;
  const bw = 64;
  for (let row = 0; row < size / bh; row++) {
    const off = (row % 2) * (bw / 2);
    for (let col = -1; col <= size / bw; col++) {
      const x = col * bw + off;
      const y = row * bh;
      const v = 34 + Math.floor(rng() * 28);
      m.fillStyle = `rgb(${v + 12}, ${v + 2}, ${v})`;
      m.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      h.fillStyle = `rgb(${155 + Math.floor(rng() * 65)},180,180)`;
      h.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      const rv = 135 + Math.floor(rng() * 80);
      r.fillStyle = `rgb(${rv},${rv},${rv})`;
      r.fillRect(x + 2, y + 2, bw - 4, bh - 4);
    }
  }

  // Wet seepage streaks
  for (let i = 0; i < 16; i++) {
    const x = rng() * size;
    const grad = r.createLinearGradient(x, 0, x, size);
    grad.addColorStop(0, 'rgba(30,30,30,0.75)');
    grad.addColorStop(1, 'rgba(30,30,30,0)');
    r.fillStyle = grad;
    r.fillRect(x - 10, 0, 20 + rng() * 18, size * (0.4 + rng() * 0.6));
  }

  return {
    map: finalizeTexture(cMap, true, anisotropy),
    normalMap: (() => {
      const n = heightToNormal(cH, 3.2);
      n.anisotropy = anisotropy;
      return n;
    })(),
    roughnessMap: finalizeTexture(cR, false, anisotropy),
  };
}

function createCeilingSet(anisotropy: number): PbrTextureSet {
  const size = 512;
  const rng = seededRandom(505);
  const cMap = document.createElement('canvas');
  const cH = document.createElement('canvas');
  const cR = document.createElement('canvas');
  cMap.width = cH.width = cR.width = size;
  cMap.height = cH.height = cR.height = size;
  const m = cMap.getContext('2d')!;
  const h = cH.getContext('2d')!;
  const r = cR.getContext('2d')!;

  m.fillStyle = '#241e1b';
  m.fillRect(0, 0, size, size);
  h.fillStyle = '#606060';
  h.fillRect(0, 0, size, size);
  r.fillStyle = '#d4d4d4';
  r.fillRect(0, 0, size, size);

  // Ornate coffered squares
  for (let y = 0; y < size; y += 256) {
    for (let x = 0; x < size; x += 256) {
      m.strokeStyle = '#3c3128';
      m.lineWidth = 18;
      m.strokeRect(x + 12, y + 12, 232, 232);
      m.strokeStyle = '#684e2e';
      m.lineWidth = 4;
      m.strokeRect(x + 30, y + 30, 196, 196);

      h.strokeStyle = '#dedede';
      h.lineWidth = 18;
      h.strokeRect(x + 12, y + 12, 232, 232);
    }
  }

  for (let i = 0; i < 400; i++) {
    m.fillStyle = `rgba(12,8,7,${rng() * 0.35})`;
    m.fillRect(rng() * size, rng() * size, 3 + rng() * 14, 2 + rng() * 12);
  }

  return {
    map: finalizeTexture(cMap, true, anisotropy),
    normalMap: (() => {
      const n = heightToNormal(cH, 2.5);
      n.anisotropy = anisotropy;
      return n;
    })(),
    roughnessMap: finalizeTexture(cR, false, anisotropy),
  };
}

function createWoodSet(anisotropy: number): PbrTextureSet {
  const size = 256;
  const rng = seededRandom(606);
  const cMap = document.createElement('canvas');
  const cH = document.createElement('canvas');
  const cR = document.createElement('canvas');
  cMap.width = cH.width = cR.width = size;
  cMap.height = cH.height = cR.height = size;
  const m = cMap.getContext('2d')!;
  const h = cH.getContext('2d')!;
  const r = cR.getContext('2d')!;

  m.fillStyle = '#311b12';
  m.fillRect(0, 0, size, size);
  h.fillStyle = '#909090';
  h.fillRect(0, 0, size, size);
  r.fillStyle = '#9c9c9c';
  r.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 2) {
    const shade = Math.floor(rng() * 20);
    m.fillStyle = `rgb(${44 + shade}, ${24 + Math.floor(shade * 0.6)}, ${16 + Math.floor(shade * 0.4)})`;
    m.fillRect(x, 0, 2, size);
    const hv = 115 + Math.floor(rng() * 55);
    h.fillStyle = `rgb(${hv},${hv},${hv})`;
    h.fillRect(x, 0, 2, size);
  }

  // Carved panel border
  m.strokeStyle = '#180c07';
  m.lineWidth = 8;
  m.strokeRect(20, 20, size - 40, size - 40);
  h.strokeStyle = '#e0e0e0';
  h.lineWidth = 6;
  h.strokeRect(24, 24, size - 48, size - 48);

  return {
    map: finalizeTexture(cMap, true, anisotropy),
    normalMap: (() => {
      const n = heightToNormal(cH, 2.0);
      n.anisotropy = anisotropy;
      return n;
    })(),
    roughnessMap: finalizeTexture(cR, false, anisotropy),
  };
}

function createBrassSet(anisotropy: number): PbrTextureSet {
  const size = 256;
  const rng = seededRandom(707);
  const cMap = document.createElement('canvas');
  const cH = document.createElement('canvas');
  const cR = document.createElement('canvas');
  cMap.width = cH.width = cR.width = size;
  cMap.height = cH.height = cR.height = size;
  const m = cMap.getContext('2d')!;
  const h = cH.getContext('2d')!;
  const r = cR.getContext('2d')!;

  m.fillStyle = '#9f7836';
  m.fillRect(0, 0, size, size);
  h.fillStyle = '#808080';
  h.fillRect(0, 0, size, size);
  r.fillStyle = '#525252';
  r.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const shade = Math.floor((rng() - 0.5) * 32);
    m.fillStyle = `rgb(${164 + shade}, ${122 + shade}, ${54 + Math.floor(shade * 0.6)})`;
    m.fillRect(0, y, size, 1);
    const rv = 68 + Math.floor(rng() * 58);
    r.fillStyle = `rgb(${rv},${rv},${rv})`;
    r.fillRect(0, y, size, 1);
  }

  return {
    map: finalizeTexture(cMap, true, anisotropy),
    normalMap: (() => {
      const n = heightToNormal(cH, 1.2);
      n.anisotropy = anisotropy;
      return n;
    })(),
    roughnessMap: finalizeTexture(cR, false, anisotropy),
  };
}

function createCarpetSet(anisotropy: number): PbrTextureSet {
  const size = 256;
  const rng = seededRandom(808);
  const cMap = document.createElement('canvas');
  const cH = document.createElement('canvas');
  const cR = document.createElement('canvas');
  cMap.width = cH.width = cR.width = size;
  cMap.height = cH.height = cR.height = size;
  const m = cMap.getContext('2d')!;
  const h = cH.getContext('2d')!;
  const r = cR.getContext('2d')!;

  m.fillStyle = '#4e0c14';
  m.fillRect(0, 0, size, size);
  h.fillStyle = '#808080';
  h.fillRect(0, 0, size, size);
  r.fillStyle = '#e8e8e8';
  r.fillRect(0, 0, size, size);

  // Gold filigree borders along edges
  m.fillStyle = '#927035';
  m.fillRect(10, 0, 12, size);
  m.fillRect(size - 22, 0, 12, size);
  m.fillStyle = '#2d060a';
  m.fillRect(28, 0, 6, size);
  m.fillRect(size - 34, 0, 6, size);

  // Subtle center diamond weave
  m.strokeStyle = 'rgba(170, 130, 68, 0.35)';
  m.lineWidth = 3;
  for (let y = 32; y < size; y += 64) {
    m.beginPath();
    m.moveTo(size / 2, y - 22);
    m.lineTo(size / 2 + 28, y);
    m.lineTo(size / 2, y + 22);
    m.lineTo(size / 2 - 28, y);
    m.closePath();
    m.stroke();
  }

  for (let i = 0; i < 1800; i++) {
    const x = rng() * size;
    const y = rng() * size;
    m.fillStyle = rng() > 0.5 ? 'rgba(20,0,2,0.2)' : 'rgba(120,25,30,0.16)';
    m.fillRect(x, y, 2, 2);
    const hv = 100 + Math.floor(rng() * 80);
    h.fillStyle = `rgb(${hv},${hv},${hv})`;
    h.fillRect(x, y, 2, 2);
  }

  return {
    map: finalizeTexture(cMap, true, anisotropy),
    normalMap: (() => {
      const n = heightToNormal(cH, 2.0);
      n.anisotropy = anisotropy;
      return n;
    })(),
    roughnessMap: finalizeTexture(cR, false, anisotropy),
  };
}

type CarpetShape = 'straight' | 'corner' | 'tee' | 'cross' | 'end';

/**
 * Generates seamless full-cell (1x1) modular PBR hotel carpet pieces with
 * matching wool pile, gold filigree borders, inner dark pinstripes, and
 * ornate Victorian corner/junction medallions.
 * Base orientations (before mesh.rotation.y on floor plane):
 * - straight: N + S
 * - corner:   N + E  (esquina de pasillo)
 * - tee:      E + S + W
 * - cross:    N + E + S + W
 * - end:      S (with gold fringe cap at N)
 */
function createModularCarpetSet(anisotropy: number, shape: CarpetShape, seed: number): PbrTextureSet {
  const size = 512;
  const rng = seededRandom(seed);
  const a = Math.round(size * 0.22); // 113
  const b = Math.round(size * 0.78); // 399
  const w = b - a;                   // 286
  const mid = size / 2;              // 256

  const openN = shape === 'straight' || shape === 'corner' || shape === 'cross';
  const openE = shape === 'corner' || shape === 'tee' || shape === 'cross';
  const openS = shape === 'straight' || shape === 'tee' || shape === 'cross' || shape === 'end';
  const openW = shape === 'tee' || shape === 'cross';

  const cMap = document.createElement('canvas');
  const cH = document.createElement('canvas');
  const cR = document.createElement('canvas');
  cMap.width = cH.width = cR.width = size;
  cMap.height = cH.height = cR.height = size;
  const m = cMap.getContext('2d')!;
  const h = cH.getContext('2d')!;
  const r = cR.getContext('2d')!;

  // Start transparent on albedo so floor parquet/marble peeks cleanly outside the runner
  m.clearRect(0, 0, size, size);
  h.fillStyle = '#505050';
  h.fillRect(0, 0, size, size);
  r.fillStyle = '#ececec';
  r.fillRect(0, 0, size, size);

  // Build exact carpet silhouette path for clipping
  const buildSilhouette = (ctx: CanvasRenderingContext2D, inset = 0) => {
    const ai = a + inset;
    const bi = b - inset;
    ctx.beginPath();
    if (shape === 'straight') {
      ctx.rect(ai, 0, bi - ai, size);
    } else if (shape === 'cross') {
      ctx.rect(ai, 0, bi - ai, size);
      ctx.rect(0, ai, size, bi - ai);
    } else if (shape === 'corner') {
      // L-shape connecting N (top) and E (right)
      ctx.moveTo(ai, 0);
      ctx.lineTo(bi, 0);
      ctx.lineTo(bi, ai);
      ctx.lineTo(size, ai);
      ctx.lineTo(size, bi);
      ctx.lineTo(ai, bi);
      ctx.closePath();
    } else if (shape === 'tee') {
      // T-shape connecting E (right), S (bottom), W (left)
      ctx.moveTo(0, ai);
      ctx.lineTo(size, ai);
      ctx.lineTo(size, bi);
      ctx.lineTo(bi, bi);
      ctx.lineTo(bi, size);
      ctx.lineTo(ai, size);
      ctx.lineTo(ai, bi);
      ctx.lineTo(0, bi);
      ctx.closePath();
    } else {
      // end-cap connecting S (bottom), capped near top with slight margin
      const topY = Math.round(size * 0.24) + inset;
      ctx.rect(ai, topY, bi - ai, size - topY);
    }
  };

  // Fill wool base inside carpet silhouette
  m.save();
  buildSilhouette(m, 0);
  m.clip();
  m.fillStyle = '#4e0c14';
  m.fillRect(0, 0, size, size);

  // Subtle darker velvet edge shading
  const edgeGrad = m.createRadialGradient(mid, mid, 40, mid, mid, 260);
  edgeGrad.addColorStop(0, 'rgba(130, 22, 34, 0.22)');
  edgeGrad.addColorStop(1, 'rgba(28, 4, 8, 0.28)');
  m.fillStyle = edgeGrad;
  m.fillRect(0, 0, size, size);

  // Helper to stroke clean matching gold & dark inner borders around any shape
  const drawBorderStroke = (ctx: CanvasRenderingContext2D, color: string, lineWidth: number, inset: number) => {
    const ai = a + inset;
    const bi = b - inset;
    const topEnd = Math.round(size * 0.24) + inset;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'square';
    ctx.lineJoin = 'miter';
    ctx.beginPath();

    if (shape === 'straight') {
      ctx.moveTo(ai, -20);
      ctx.lineTo(ai, size + 20);
      ctx.moveTo(bi, -20);
      ctx.lineTo(bi, size + 20);
    } else if (shape === 'cross') {
      // 4 outer inner corners meeting cleanly
      ctx.moveTo(ai, -20);
      ctx.lineTo(ai, ai);
      ctx.lineTo(-20, ai);

      ctx.moveTo(bi, -20);
      ctx.lineTo(bi, ai);
      ctx.lineTo(size + 20, ai);

      ctx.moveTo(size + 20, bi);
      ctx.lineTo(bi, bi);
      ctx.lineTo(bi, size + 20);

      ctx.moveTo(-20, bi);
      ctx.lineTo(ai, bi);
      ctx.lineTo(ai, size + 20);
    } else if (shape === 'corner') {
      // Outer continuous L-bend (left edge down to corner, then right along bottom edge)
      ctx.moveTo(ai, -20);
      ctx.lineTo(ai, bi);
      ctx.lineTo(size + 20, bi);
      // Inner sharp L-bend (right edge of N arm down to inner corner, then right along top of E arm)
      ctx.moveTo(bi, -20);
      ctx.lineTo(bi, ai);
      ctx.lineTo(size + 20, ai);
    } else if (shape === 'tee') {
      // Closed North top border across whole corridor
      ctx.moveTo(-20, ai);
      ctx.lineTo(size + 20, ai);
      // Left-bottom inner corner
      ctx.moveTo(-20, bi);
      ctx.lineTo(ai, bi);
      ctx.lineTo(ai, size + 20);
      // Right-bottom inner corner
      ctx.moveTo(size + 20, bi);
      ctx.lineTo(bi, bi);
      ctx.lineTo(bi, size + 20);
    } else {
      // end cap (closed N, W, E; open S)
      ctx.moveTo(ai, size + 20);
      ctx.lineTo(ai, topEnd);
      ctx.lineTo(bi, topEnd);
      ctx.lineTo(bi, size + 20);
    }
    ctx.stroke();
  };

  // Match straight runner border proportions exactly (at 0.22..0.78 width: 10..22 of 256 -> ~11..25 of 286)
  drawBorderStroke(m, '#9a7637', 16, 20);
  drawBorderStroke(m, '#c9a359', 3, 13);
  drawBorderStroke(m, '#290509', 8, 38);

  // Subtle bump in height map for raised gold borders
  drawBorderStroke(h, '#b8b8b8', 18, 20);
  drawBorderStroke(h, '#626262', 8, 38);

  // Decorative miter seam + filigree corner gusset on corridor corners!
  if (shape === 'corner') {
    // Diagonal miter seam running from outer L-corner to inner L-corner
    m.strokeStyle = 'rgba(198, 159, 84, 0.55)';
    m.lineWidth = 3;
    m.beginPath();
    m.moveTo(a + 14, b - 14);
    m.lineTo(b - 14, a + 14);
    m.stroke();

    // Ornate corner gold bracket framing the outer curve
    m.strokeStyle = '#b9934c';
    m.lineWidth = 4;
    m.beginPath();
    m.arc(b - 12, a + 12, w - 58, Math.PI * 0.54, Math.PI * 0.96);
    m.stroke();
    m.strokeStyle = 'rgba(41, 5, 9, 0.65)';
    m.lineWidth = 3;
    m.beginPath();
    m.arc(b - 12, a + 12, w - 70, Math.PI * 0.56, Math.PI * 0.94);
    m.stroke();
  }

  // Center diamond runner line along every open direction so joints align cleanly
  m.strokeStyle = 'rgba(182, 140, 74, 0.36)';
  m.lineWidth = 4;
  const drawDiamond = (cx: number, cy: number, rx: number, ry: number) => {
    m.beginPath();
    m.moveTo(cx, cy - ry);
    m.lineTo(cx + rx, cy);
    m.lineTo(cx, cy + ry);
    m.lineTo(cx - rx, cy);
    m.closePath();
    m.stroke();
  };

  if (openN) {
    drawDiamond(mid, 64, 34, 28);
  }
  if (openS) {
    drawDiamond(mid, size - 64, 34, 28);
  }
  if (openW) {
    drawDiamond(64, mid, 28, 34);
  }
  if (openE) {
    drawDiamond(size - 64, mid, 28, 34);
  }

  // Center motif: straight diamond weave vs ornate Victorian rosette for corners/junctions/end
  if (shape === 'straight') {
    drawDiamond(mid, 192, 34, 28);
    drawDiamond(mid, 320, 34, 28);
    drawDiamond(mid, mid, 46, 38);
  } else {
    // Rich central Victorian medallion (gives corners & intersections unmistakable hotel elegance!)
    m.fillStyle = '#33060c';
    m.beginPath();
    m.arc(mid, mid, 62, 0, Math.PI * 2);
    m.fill();

    m.strokeStyle = '#b9934c';
    m.lineWidth = 5;
    m.beginPath();
    m.arc(mid, mid, 58, 0, Math.PI * 2);
    m.stroke();

    m.strokeStyle = '#8b6830';
    m.lineWidth = 3;
    m.beginPath();
    m.arc(mid, mid, 44, 0, Math.PI * 2);
    m.stroke();

    // 8-point rosette star inside medallion
    m.strokeStyle = 'rgba(208, 168, 92, 0.85)';
    m.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      m.beginPath();
      m.moveTo(mid + Math.cos(ang) * 14, mid + Math.sin(ang) * 14);
      m.lineTo(mid + Math.cos(ang) * 42, mid + Math.sin(ang) * 42);
      m.stroke();
    }

    drawDiamond(mid, mid, 36, 36);
    m.fillStyle = '#73101d';
    m.beginPath();
    m.arc(mid, mid, 16, 0, Math.PI * 2);
    m.fill();
    m.strokeStyle = '#d4b064';
    m.lineWidth = 3;
    m.stroke();

    // Matching height relief for medallion
    h.strokeStyle = '#c8c8c8';
    h.lineWidth = 6;
    h.beginPath();
    h.arc(mid, mid, 58, 0, Math.PI * 2);
    h.stroke();
    h.beginPath();
    h.arc(mid, mid, 16, 0, Math.PI * 2);
    h.stroke();
  }

  // Woven gold tassel fringe on the closed cap of dead-end carpets
  if (shape === 'end') {
    const fringeY = Math.round(size * 0.24) + 2;
    m.strokeStyle = '#b9934c';
    m.lineWidth = 3;
    for (let fx = a + 8; fx < b - 8; fx += 10) {
      m.beginPath();
      m.moveTo(fx, fringeY);
      m.lineTo(fx + (rng() - 0.5) * 2, fringeY - 14);
      m.stroke();
    }
  }

  // Plush woven carpet grain & aging speckles
  for (let i = 0; i < 4200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    m.fillStyle = rng() > 0.5 ? 'rgba(18, 0, 3, 0.22)' : 'rgba(130, 26, 34, 0.16)';
    m.fillRect(x, y, 2, 2);
    const hv = 100 + Math.floor(rng() * 80);
    h.fillStyle = `rgb(${hv},${hv},${hv})`;
    h.fillRect(x, y, 2, 2);
  }
  m.restore();

  // Subtle dark outer cloth hem just outside border for clean alpha edge
  m.save();
  m.strokeStyle = '#2d060a';
  m.lineWidth = 4;
  buildSilhouette(m, 2);
  m.stroke();
  m.restore();

  const mapTex = finalizeTexture(cMap, true, anisotropy);
  mapTex.wrapS = THREE.ClampToEdgeWrapping;
  mapTex.wrapT = THREE.ClampToEdgeWrapping;

  const normalTex = heightToNormal(cH, 2.2);
  normalTex.anisotropy = anisotropy;
  normalTex.wrapS = THREE.ClampToEdgeWrapping;
  normalTex.wrapT = THREE.ClampToEdgeWrapping;

  const roughTex = finalizeTexture(cR, false, anisotropy);
  roughTex.wrapS = THREE.ClampToEdgeWrapping;
  roughTex.wrapT = THREE.ClampToEdgeWrapping;

  return {
    map: mapTex,
    normalMap: normalTex,
    roughnessMap: roughTex,
  };
}

function createBookcaseFront(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const rng = seededRandom(909);

  ctx.fillStyle = '#180d08';
  ctx.fillRect(0, 0, 512, 512);

  const spineColors = ['#3c1317', '#1d261c', '#2a1d14', '#4e1216', '#2c2219', '#1d1b28', '#5c2f19'];
  const shelves = 5;
  const sh = 512 / shelves;
  for (let s = 0; s < shelves; s++) {
    const y = s * sh;
    ctx.fillStyle = '#2a1810';
    ctx.fillRect(0, y + sh - 12, 512, 12);
    let x = 16;
    while (x < 488) {
      const bw = 12 + Math.floor(rng() * 16);
      const bh = sh * (0.62 + rng() * 0.22);
      const isTriggerTome = s === 2 && x > 220 && x < 260;
      ctx.fillStyle = isTriggerTome ? '#b91528' : spineColors[Math.floor(rng() * spineColors.length)];
      ctx.fillRect(x, y + sh - 12 - bh, bw - 2, bh);
      // Gold spine band
      ctx.fillStyle = isTriggerTome ? '#f4c76a' : 'rgba(182, 146, 78, 0.55)';
      ctx.fillRect(x + 1, y + sh - 12 - bh + 12, bw - 4, 3);
      ctx.fillRect(x + 1, y + sh - 24, bw - 4, 2);
      x += bw;
    }
  }
  ctx.strokeStyle = '#3d2417';
  ctx.lineWidth = 18;
  ctx.strokeRect(0, 0, 512, 512);
  return finalizeTexture(c, true, anisotropy);
}

function createPortrait(anisotropy: number, seed: number, crimsonEyes: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  const rng = seededRandom(seed);

  const grad = ctx.createRadialGradient(128, 150, 20, 128, 192, 220);
  grad.addColorStop(0, crimsonEyes ? '#431116' : '#312620');
  grad.addColorStop(1, '#090606');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 384);

  // Silhouette coat/shoulders
  ctx.fillStyle = '#0d090a';
  ctx.beginPath();
  ctx.ellipse(128, 355, 108, 120, 0, Math.PI, 0, false);
  ctx.fill();

  // Pale Victorian collar
  ctx.fillStyle = '#a39582';
  ctx.beginPath();
  ctx.moveTo(96, 252);
  ctx.lineTo(128, 305);
  ctx.lineTo(160, 252);
  ctx.closePath();
  ctx.fill();

  // Ghostly elongated face
  ctx.fillStyle = crimsonEyes ? '#9d877a' : '#8d7b6b';
  ctx.beginPath();
  ctx.ellipse(128, 158, 46, 62, 0, 0, Math.PI * 2);
  ctx.fill();

  // Deep shadow eye sockets
  ctx.fillStyle = '#090506';
  ctx.beginPath();
  ctx.ellipse(110, 148, 12, 8, -0.1, 0, Math.PI * 2);
  ctx.ellipse(146, 148, 12, 8, 0.1, 0, Math.PI * 2);
  ctx.fill();

  if (crimsonEyes) {
    ctx.fillStyle = '#ff1c2d';
    ctx.beginPath();
    ctx.arc(110, 148, 3.5, 0, Math.PI * 2);
    ctx.arc(146, 148, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Scratches across canvas
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = crimsonEyes ? 'rgba(170,18,28,0.55)' : 'rgba(20,14,12,0.5)';
    ctx.lineWidth = 1 + rng() * 2;
    ctx.beginPath();
    ctx.moveTo(rng() * 256, rng() * 384);
    ctx.lineTo(rng() * 256, rng() * 384);
    ctx.stroke();
  }

  // Heavy cracked varnish border
  ctx.strokeStyle = '#6c5128';
  ctx.lineWidth = 16;
  ctx.strokeRect(0, 0, 256, 384);
  return finalizeTexture(c, true, anisotropy);
}

function createDustSprite(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 228, 200, 1)');
  grad.addColorStop(0.45, 'rgba(255, 190, 150, 0.35)');
  grad.addColorStop(1, 'rgba(255, 120, 100, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadow(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.72)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

function createForestGroundSet(anisotropy: number): PbrTextureSet {
  const size = 512;
  const rng = seededRandom(1404);
  const cMap = document.createElement('canvas');
  const cH = document.createElement('canvas');
  const cR = document.createElement('canvas');
  cMap.width = cH.width = cR.width = size;
  cMap.height = cH.height = cR.height = size;
  const m = cMap.getContext('2d')!;
  const h = cH.getContext('2d')!;
  const r = cR.getContext('2d')!;

  m.fillStyle = '#182118';
  m.fillRect(0, 0, size, size);
  h.fillStyle = '#787878';
  h.fillRect(0, 0, size, size);
  r.fillStyle = '#e4e4e4';
  r.fillRect(0, 0, size, size);

  // Patches of damp dark soil & forest moss
  for (let i = 0; i < 60; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rad = 22 + rng() * 68;
    const grad = m.createRadialGradient(x, y, 4, x, y, rad);
    if (i % 3 === 0) {
      grad.addColorStop(0, 'rgba(34, 24, 18, 0.72)');
      grad.addColorStop(1, 'rgba(34, 24, 18, 0)');
    } else {
      grad.addColorStop(0, 'rgba(34, 52, 28, 0.56)');
      grad.addColorStop(1, 'rgba(34, 52, 28, 0)');
    }
    m.fillStyle = grad;
    m.beginPath();
    m.arc(x, y, rad, 0, Math.PI * 2);
    m.fill();
  }

  // Scattered pine needles & pebbles
  for (let i = 0; i < 2400; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const ang = rng() * Math.PI * 2;
    const len = 3 + rng() * 7;
    m.strokeStyle =
      rng() > 0.4 ? `rgba(52, 38, 22, ${0.35 + rng() * 0.4})` : `rgba(42, 66, 36, ${0.4 + rng() * 0.35})`;
    m.lineWidth = 1.2;
    m.beginPath();
    m.moveTo(x, y);
    m.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    m.stroke();

    const hv = 100 + Math.floor(rng() * 85);
    h.fillStyle = `rgb(${hv},${hv},${hv})`;
    h.fillRect(x, y, 2, 2);
  }

  return {
    map: finalizeTexture(cMap, true, anisotropy, 16, 16),
    normalMap: (() => {
      const n = heightToNormal(cH, 2.2);
      n.repeat.set(16, 16);
      n.anisotropy = anisotropy;
      return n;
    })(),
    roughnessMap: finalizeTexture(cR, false, anisotropy, 16, 16),
  };
}

function createBarkSet(anisotropy: number): PbrTextureSet {
  const size = 256;
  const rng = seededRandom(1505);
  const cMap = document.createElement('canvas');
  const cH = document.createElement('canvas');
  const cR = document.createElement('canvas');
  cMap.width = cH.width = cR.width = size;
  cMap.height = cH.height = cR.height = size;
  const m = cMap.getContext('2d')!;
  const h = cH.getContext('2d')!;
  const r = cR.getContext('2d')!;

  m.fillStyle = '#251a13';
  m.fillRect(0, 0, size, size);
  h.fillStyle = '#707070';
  h.fillRect(0, 0, size, size);
  r.fillStyle = '#ececec';
  r.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 6) {
    const shade = Math.floor((rng() - 0.5) * 26);
    m.fillStyle = `rgb(${44 + shade}, ${31 + shade}, ${22 + Math.floor(shade * 0.7)})`;
    m.fillRect(x, 0, 4 + rng() * 3, size);
    const hv = 80 + Math.floor(rng() * 140);
    h.fillStyle = `rgb(${hv},${hv},${hv})`;
    h.fillRect(x, 0, 4, size);
  }
  for (let i = 0; i < 65; i++) {
    const x = rng() * size;
    const y = rng() * size;
    m.fillStyle = 'rgba(12, 8, 5, 0.55)';
    m.fillRect(x, y, 2, 18 + rng() * 44);
    h.fillStyle = '#202020';
    h.fillRect(x, y, 2, 18 + rng() * 44);
  }

  return {
    map: finalizeTexture(cMap, true, anisotropy, 2, 3),
    normalMap: (() => {
      const n = heightToNormal(cH, 3.0);
      n.repeat.set(2, 3);
      n.anisotropy = anisotropy;
      return n;
    })(),
    roughnessMap: finalizeTexture(cR, false, anisotropy, 2, 3),
  };
}

function createCctvScreenTexture(anisotropy: number, label: string, roomTag: string, seed: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 176;
  const ctx = c.getContext('2d')!;
  const rng = seededRandom(seed);

  ctx.fillStyle = '#07140d';
  ctx.fillRect(0, 0, 256, 176);

  // Subtle architectural hallway / forest silhouette per feed
  const grad = ctx.createRadialGradient(128, 92, 12, 128, 92, 145);
  grad.addColorStop(0, 'rgba(62, 152, 98, 0.36)');
  grad.addColorStop(1, 'rgba(4, 14, 9, 0.94)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 176);

  // Perspective corridor or tree silhouettes
  ctx.strokeStyle = 'rgba(125, 224, 162, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 208, 128);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(74, 58);
  ctx.moveTo(256, 0);
  ctx.lineTo(182, 58);
  ctx.moveTo(0, 176);
  ctx.lineTo(74, 118);
  ctx.moveTo(256, 176);
  ctx.lineTo(182, 118);
  ctx.stroke();

  // Horizontal CRT scanlines
  for (let y = 0; y < 176; y += 3) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(0, y, 256, 1);
  }
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = `rgba(170, 255, 205, ${rng() * 0.14})`;
    ctx.fillRect(rng() * 256, rng() * 176, 3, 1);
  }

  // Crisp green phosphor corner HUD
  ctx.fillStyle = '#9ef5be';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(label, 12, 22);
  ctx.font = '11px monospace';
  ctx.fillStyle = '#73cc95';
  ctx.fillText(roomTag, 12, 162);
  ctx.fillStyle = '#ff6b72';
  ctx.beginPath();
  ctx.arc(232, 16, 4.5, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(c, true, anisotropy);
}

export function createHotelTextures(renderer: THREE.WebGLRenderer): HotelTextures {
  const isTouch =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
  const anisotropy = Math.min(isTouch ? 2 : 4, renderer.capabilities.getMaxAnisotropy() || 1);
  const marble = createMarbleSet(anisotropy);
  const parquet = createParquetSet(anisotropy);
  const wallpaper = createWallpaperSet(anisotropy, false);
  const redWall = createWallpaperSet(anisotropy, true);
  const stone = createStoneSet(anisotropy);
  const ceiling = createCeilingSet(anisotropy);
  const wood = createWoodSet(anisotropy);
  const brass = createBrassSet(anisotropy);
  const carpet = createCarpetSet(anisotropy);
  const carpetStraight = createModularCarpetSet(anisotropy, 'straight', 811);
  const carpetCorner = createModularCarpetSet(anisotropy, 'corner', 822);
  const carpetTee = createModularCarpetSet(anisotropy, 'tee', 833);
  const carpetCross = createModularCarpetSet(anisotropy, 'cross', 844);
  const carpetEnd = createModularCarpetSet(anisotropy, 'end', 855);
  const bookcaseFront = createBookcaseFront(anisotropy);
  const portraits = [
    createPortrait(anisotropy, 1111, true),
    createPortrait(anisotropy, 2222, false),
    createPortrait(anisotropy, 3333, true),
  ];
  const forestGround = createForestGroundSet(anisotropy);
  const bark = createBarkSet(anisotropy);
  const cctvScreens = [
    createCctvScreenTexture(anisotropy, 'CAM-01', 'VESTÍBULO', 2101),
    createCctvScreenTexture(anisotropy, 'CAM-02', 'PASILLO N.', 2102),
    createCctvScreenTexture(anisotropy, 'CAM-03', 'SALA SECRETA', 2103),
    createCctvScreenTexture(anisotropy, 'CAM-04', 'GALERÍA P2', 2104),
    createCctvScreenTexture(anisotropy, 'CAM-05', 'ALMACÉN P2', 2105),
    createCctvScreenTexture(anisotropy, 'CAM-06', 'BOSQUE EXT.', 2106),
  ];
  const dustSprite = createDustSprite();
  const contactShadow = createContactShadow();

  const allTex: THREE.Texture[] = [
    marble.map, marble.normalMap, marble.roughnessMap,
    parquet.map, parquet.normalMap, parquet.roughnessMap,
    wallpaper.map, wallpaper.normalMap, wallpaper.roughnessMap,
    redWall.map, redWall.normalMap, redWall.roughnessMap,
    stone.map, stone.normalMap, stone.roughnessMap,
    ceiling.map, ceiling.normalMap, ceiling.roughnessMap,
    wood.map, wood.normalMap, wood.roughnessMap,
    brass.map, brass.normalMap, brass.roughnessMap,
    carpet.map, carpet.normalMap, carpet.roughnessMap,
    carpetStraight.map, carpetStraight.normalMap, carpetStraight.roughnessMap,
    carpetCorner.map, carpetCorner.normalMap, carpetCorner.roughnessMap,
    carpetTee.map, carpetTee.normalMap, carpetTee.roughnessMap,
    carpetCross.map, carpetCross.normalMap, carpetCross.roughnessMap,
    carpetEnd.map, carpetEnd.normalMap, carpetEnd.roughnessMap,
    bookcaseFront,
    ...portraits,
    forestGround.map, forestGround.normalMap, forestGround.roughnessMap,
    bark.map, bark.normalMap, bark.roughnessMap,
    ...cctvScreens,
    dustSprite,
    contactShadow,
  ];

  return {
    marble,
    parquet,
    wallpaper,
    redWall,
    stone,
    ceiling,
    wood,
    brass,
    carpet,
    carpetStraight,
    carpetCorner,
    carpetTee,
    carpetCross,
    carpetEnd,
    bookcaseFront,
    portraits,
    forestGround,
    bark,
    cctvScreens,
    dustSprite,
    contactShadow,
    dispose: () => {
      allTex.forEach((t) => t.dispose());
    },
  };
}
