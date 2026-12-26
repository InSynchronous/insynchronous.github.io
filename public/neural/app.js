/* eslint-disable no-unused-vars */
/* ============================================================
   MNIST / NEURAL NETWORK — duotone storyboard
   ============================================================ */
(() => {
  "use strict";

  const M = window.MODEL;
  if (!M) {
    document.body.innerHTML = '<p style="color:#fff;font:12px monospace;padding:40px">model.js missing.</p>';
    return;
  }

  const $ = (s, root = document) => root.querySelector(s);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const TAU = Math.PI * 2;

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function decode(b64, Ctor) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Ctor(bytes.buffer);
  }

  /* ================= model ================= */
  const C1W = decode(M.conv1.w, Float32Array);
  const C1B = decode(M.conv1.b, Float32Array);
  const C2W = decode(M.conv2.w, Float32Array);
  const C2B = decode(M.conv2.b, Float32Array);
  const F1W = decode(M.fc1.w, Float32Array);
  const F1B = decode(M.fc1.b, Float32Array);
  const F2W = decode(M.fc2.w, Float32Array);
  const F2B = decode(M.fc2.b, Float32Array);
  const F3W = decode(M.fc3.w, Float32Array);
  const F3B = decode(M.fc3.b, Float32Array);
  const MEAN = M.mean;
  const STD = M.std;
  const TEST_ACC = M.testAcc;
  const PARAMS =
    C1W.length + C1B.length + C2W.length + C2B.length +
    F1W.length + F1B.length + F2W.length + F2B.length + F3W.length + F3B.length;

  const A1 = new Float32Array(8 * 784);
  const P1 = new Float32Array(8 * 196);
  const A2 = new Float32Array(16 * 196);
  const P2 = new Float32Array(784);
  const H1 = new Float32Array(16);
  const H2 = new Float32Array(16);
  const LOGITS = new Float32Array(10);
  const PROBS = new Float32Array(10);
  const PROBS_NOW = new Float32Array(10);

  function forward(input) {
    for (let oc = 0; oc < 8; oc++) {
      const b = C1B[oc], outBase = oc * 784, wBase = oc * 25;
      for (let y = 0; y < 28; y++) {
        for (let x = 0; x < 28; x++) {
          let s = b;
          for (let ky = 0; ky < 5; ky++) {
            const yy = y + ky - 2;
            if (yy < 0 || yy > 27) continue;
            const inRow = yy * 28, wRow = wBase + ky * 5;
            for (let kx = 0; kx < 5; kx++) {
              const xx = x + kx - 2;
              if (xx < 0 || xx > 27) continue;
              s += input[inRow + xx] * C1W[wRow + kx];
            }
          }
          A1[outBase + y * 28 + x] = s > 0 ? s : 0;
        }
      }
    }
    for (let oc = 0; oc < 8; oc++) {
      const src = oc * 784, dst = oc * 196;
      for (let y = 0; y < 14; y++) {
        for (let x = 0; x < 14; x++) {
          const i = src + y * 56 + x * 2;
          let m = A1[i];
          const v = A1[i + 1]; if (v > m) m = v;
          const w = A1[i + 28]; if (w > m) m = w;
          const z = A1[i + 29]; if (z > m) m = z;
          P1[dst + y * 14 + x] = m;
        }
      }
    }
    for (let oc = 0; oc < 16; oc++) {
      const b = C2B[oc], outBase = oc * 196;
      for (let y = 0; y < 14; y++) {
        for (let x = 0; x < 14; x++) {
          let s = b;
          for (let ic = 0; ic < 8; ic++) {
            const inBase = ic * 196, wBase = oc * 200 + ic * 25;
            for (let ky = 0; ky < 5; ky++) {
              const yy = y + ky - 2;
              if (yy < 0 || yy > 13) continue;
              const inRow = inBase + yy * 14, wRow = wBase + ky * 5;
              for (let kx = 0; kx < 5; kx++) {
                const xx = x + kx - 2;
                if (xx < 0 || xx > 13) continue;
                s += P1[inRow + xx] * C2W[wRow + kx];
              }
            }
          }
          A2[outBase + y * 14 + x] = s > 0 ? s : 0;
        }
      }
    }
    for (let oc = 0; oc < 16; oc++) {
      const src = oc * 196, dst = oc * 49;
      for (let y = 0; y < 7; y++) {
        for (let x = 0; x < 7; x++) {
          const i = src + y * 28 + x * 2;
          let m = A2[i];
          const v = A2[i + 1]; if (v > m) m = v;
          const w = A2[i + 14]; if (w > m) m = w;
          const z = A2[i + 15]; if (z > m) m = z;
          P2[dst + y * 7 + x] = m;
        }
      }
    }
    for (let j = 0; j < 16; j++) {
      let s = F1B[j];
      for (let i = 0; i < 784; i++) s += P2[i] * F1W[i * 16 + j];
      H1[j] = s > 0 ? s : 0;
    }
    for (let k = 0; k < 16; k++) {
      let s = F2B[k];
      for (let j = 0; j < 16; j++) s += H1[j] * F2W[j * 16 + k];
      H2[k] = s > 0 ? s : 0;
    }
    for (let l = 0; l < 10; l++) {
      let s = F3B[l];
      for (let k = 0; k < 16; k++) s += H2[k] * F3W[k * 10 + l];
      LOGITS[l] = s;
    }
    let mx = -Infinity;
    for (let l = 0; l < 10; l++) if (LOGITS[l] > mx) mx = LOGITS[l];
    let sum = 0;
    for (let l = 0; l < 10; l++) {
      const e = Math.exp(LOGITS[l] - mx);
      PROBS[l] = e;
      sum += e;
    }
    for (let l = 0; l < 10; l++) PROBS[l] /= sum;
    return PROBS;
  }

  function buildLut(stops) {
    const lut = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      const t = i / 255;
      let j = 0;
      while (j < stops.length - 2 && t > stops[j + 1][0]) j++;
      const [t0, c0] = stops[j];
      const [t1, c1] = stops[j + 1];
      const f = clamp((t - t0) / (t1 - t0), 0, 1);
      const r = Math.round(c0[0] + (c1[0] - c0[0]) * f);
      const g = Math.round(c0[1] + (c1[1] - c0[1]) * f);
      const b = Math.round(c0[2] + (c1[2] - c0[2]) * f);
      lut[i] = (255 << 24) | (b << 16) | (g << 8) | r;
    }
    return lut;
  }

  const GRAY = buildLut([
    [0, [0, 0, 0]], [0.2, [28, 28, 28]], [0.45, [90, 90, 90]],
    [0.7, [165, 165, 165]], [0.88, [220, 220, 220]], [1, [255, 255, 255]],
  ]);

  function maxAbs(a) {
    let m = 1e-9;
    for (let i = 0; i < a.length; i++) {
      const v = Math.abs(a[i]);
      if (v > m) m = v;
    }
    return m;
  }

  /* ================= dom ================= */
  const pad = $("#pad");
  const pctx = pad.getContext("2d", { willReadFrequently: true });
  const padHint = $("#padHint");
  const sampleStrip = $("#sampleStrip");
  const sampleLabel = $("#sampleLabel");
  const predDigit = $("#predDigit");
  const confValue = $("#confValue");
  const verdict = $("#verdict");
  const runner = $("#runner");
  const statLatency = $("#statLatency");
  const statParams = $("#statParams");
  const statAcc = $("#statAcc");
  const phaseLabel = $("#phaseLabel");
  const story = $("#story");
  const sctx = story.getContext("2d");
  const demoBtn = $("#demoBtn");
  const demoLabel = $("#demoLabel");
  const randomBtn = $("#randomBtn");
  const clearBtn = $("#clearBtn");

  /* ================= story state ================= */
  let SW = 900, SH = 760, SG = 1;
  let L = null;
  let weightLayer = null;
  let maps1 = [];
  let maps2 = [];
  let inputMini = document.createElement("canvas");
  inputMini.width = 28;
  inputMini.height = 28;
  const imctx = inputMini.getContext("2d");
  imctx.fillStyle = "#000";
  imctx.fillRect(0, 0, 28, 28);

  let storyStart = 0;
  let lastStoryAt = 0;
  const STORY_MS = 6000;
  let hasInput = false;
  let activeSample = -1;
  let drawing = false;
  let lastPoint = null;
  let inferQueued = false;

  const strong1 = new Int32Array(16);
  const strong2 = new Int32Array(16);
  const strong3 = new Int32Array(10);
  {
    for (let j = 0; j < 16; j++) {
      let best = 0;
      for (let i = 1; i < 784; i++) {
        if (Math.abs(F1W[i * 16 + j]) > Math.abs(F1W[best * 16 + j])) best = i;
      }
      strong1[j] = best;
    }
    for (let i = 0; i < 16; i++) {
      let best = 0;
      for (let j = 1; j < 16; j++) {
        if (Math.abs(F2W[i * 16 + j]) > Math.abs(F2W[i * 16 + best])) best = j;
      }
      strong2[i] = best;
    }
    for (let k = 0; k < 16; k++) {
      let best = 0;
      for (let l = 1; l < 10; l++) {
        if (Math.abs(F3W[k * 10 + l]) > Math.abs(F3W[k * 10 + best])) best = l;
      }
      strong3[k] = best;
    }
  }

  /* ================= layout ================= */
  function computeLayout(w, h) {
    const topY = h * 0.18;
    const inputS = clamp(Math.min(h * 0.19, w * 0.12), 90, 144);
    const c1s = clamp(w * 0.044, 34, 52);
    const c2s = clamp(w * 0.026, 20, 32);
    const prim = clamp(w * 0.06, 52, 74);
    const c1g = 4;
    const c2g = 4;
    const c1w = 4 * c1s + 3 * c1g;
    const c1h = 2 * c1s + c1g;
    const c2w = 4 * c2s + 3 * c2g;
    const c2h = 4 * c2s + 3 * c2g;

    const xIn = w * 0.15;
    const xC1 = w * 0.39;
    const xP = w * 0.57;
    const xC2 = w * 0.77;

    const stripX0 = w * 0.06;
    const stripX1 = w * 0.94;
    const stripY = h * 0.395;
    const stripH = 14;
    const cellW = (stripX1 - stripX0) / 784;

    const h1Y = h * 0.535;
    const h2Y = h * 0.685;
    const outY = h * 0.845;

    const mkRow = (count, x0, x1, y, r) => {
      const arr = [];
      for (let i = 0; i < count; i++) {
        arr.push({ x: x0 + ((x1 - x0) * i) / (count - 1), y, r });
      }
      return arr;
    };

    const h1r = clamp(w * 0.011, 8, 12);
    const h2r = clamp(w * 0.0095, 7, 11);
    const outr = clamp(w * 0.0135, 10, 15);

    const h1 = mkRow(16, w * 0.12, w * 0.88, h1Y, h1r);
    const h2 = mkRow(16, w * 0.16, w * 0.84, h2Y, h2r);
    const out = mkRow(10, w * 0.24, w * 0.76, outY, outr).map((n, i) => ({ ...n, digit: i }));

    return {
      w, h, inputS, c1s, c1h, c1w, c2s, c2h, c2w, prim,
      xIn, xC1, xP, xC2, topY,
      c1g, c2g, c1Left: xC1 - c1w / 2, c1Top: topY - c1h / 2,
      c2Left: xC2 - c2w / 2, c2Top: topY - c2h / 2,
      stripX0, stripX1, stripY, stripH, cellW,
      h1, h2, out, h1Y, h2Y, outY, h1r, h2r, outr,
    };
  }

  function drawMap(ctx, cv, size, x, y, reveal) {
    if (reveal <= 0) return;
    const n = cv.width;
    const total = n * n;
    if (reveal >= total) {
      ctx.drawImage(cv, x, y, size, size);
      return;
    }
    const ox = reveal % n;
    const oy = (reveal / n) | 0;
    const cell = size / n;
    ctx.save();
    ctx.beginPath();
    if (oy > 0) ctx.rect(x, y, size, oy * cell);
    if (ox > 0) ctx.rect(x, y + oy * cell, ox * cell, cell);
    ctx.clip();
    ctx.drawImage(cv, x, y, size, size);
    ctx.restore();
  }

  function makeMap(data, w, h) {
    let max = 0;
    for (let i = 0; i < data.length; i++) if (data[i] > max) max = data[i];
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const c = cv.getContext("2d");
    const img = c.createImageData(w, h);
    const px = new Uint32Array(img.data.buffer);
    const inv = max > 1e-8 ? 1 / max : 0;
    for (let i = 0; i < data.length; i++) {
      const t = Math.pow(clamp(data[i] * inv, 0, 1), 0.7);
      px[i] = GRAY[Math.round(t * 255)];
    }
    c.putImageData(img, 0, 0);
    return cv;
  }

  function buildMaps() {
    maps1 = [];
    maps2 = [];
    for (let i = 0; i < 8; i++) maps1.push(makeMap(P1.subarray(i * 196, (i + 1) * 196), 14, 14));
    for (let i = 0; i < 16; i++) maps2.push(makeMap(P2.subarray(i * 49, (i + 1) * 49), 7, 7));
  }

  function buildWeightLayer() {
    if (!L) return;
    weightLayer = document.createElement("canvas");
    weightLayer.width = Math.max(1, Math.round(SW * SG));
    weightLayer.height = Math.max(1, Math.round(SH * SG));
    const c = weightLayer.getContext("2d");
    c.scale(SG, SG);
    c.globalCompositeOperation = "lighter";
    c.lineCap = "round";

    const m1 = maxAbs(F1W);
    const m2 = maxAbs(F2W);
    const m3 = maxAbs(F3W);
    const b1 = [0.004, 0.008, 0.015, 0.028];
    const b2 = [0.02, 0.04, 0.07, 0.12];
    const b3 = [0.03, 0.06, 0.1, 0.18];
    const wd = [0.4, 0.45, 0.55, 0.7];

    const stripCells = [];
    for (let i = 0; i < 784; i++) {
      stripCells.push({ x: L.stripX0 + (i + 0.5) * L.cellW, y: L.stripY + L.stripH / 2 });
    }

    for (let b = 0; b < 4; b++) {
      c.strokeStyle = `rgba(255,255,255,${b1[b]})`;
      c.lineWidth = wd[b];
      c.beginPath();
      for (let i = 0; i < 784; i++) {
        const t = Math.abs(F1W[i * 16]) / m1;
        for (let j = 0; j < 16; j++) {
          if (bucket(Math.abs(F1W[i * 16 + j]) / m1) !== b) continue;
          c.moveTo(stripCells[i].x, stripCells[i].y);
          c.lineTo(L.h1[j].x, L.h1[j].y);
        }
      }
      c.stroke();
    }

    for (let b = 0; b < 4; b++) {
      c.strokeStyle = `rgba(255,255,255,${b2[b]})`;
      c.lineWidth = wd[b] + 0.1;
      c.beginPath();
      for (let i = 0; i < 16; i++) {
        for (let j = 0; j < 16; j++) {
          if (bucket(Math.abs(F2W[i * 16 + j]) / m2) !== b) continue;
          c.moveTo(L.h1[i].x, L.h1[i].y);
          c.lineTo(L.h2[j].x, L.h2[j].y);
        }
      }
      c.stroke();
    }

    for (let b = 0; b < 4; b++) {
      c.strokeStyle = `rgba(255,255,255,${b3[b]})`;
      c.lineWidth = wd[b] + 0.2;
      c.beginPath();
      for (let k = 0; k < 16; k++) {
        for (let l = 0; l < 10; l++) {
          if (bucket(Math.abs(F3W[k * 10 + l]) / m3) !== b) continue;
          c.moveTo(L.h2[k].x, L.h2[k].y);
          c.lineTo(L.out[l].x, L.out[l].y);
        }
      }
      c.stroke();
    }
  }

  function bucket(t) {
    return t < 0.08 ? 0 : t < 0.2 ? 1 : t < 0.4 ? 2 : 3;
  }

  /* ================= drawing ================= */
  function drawLabel(ctx, x, top, name, sub) {
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.font = '500 7.5px "JetBrains Mono", monospace';
    ctx.fillStyle = "#9a9a9a";
    ctx.fillText(name, x, top);
    ctx.font = '6px "JetBrains Mono", monospace';
    ctx.fillStyle = "#4f4f4f";
    ctx.fillText(sub, x, top + 11);
  }

  function drawKernel(ctx, tileX, tileY, size, grid, cx, cy, label) {
    const cell = size / grid;
    const left = clamp(cx - 2, 0, grid - 5);
    const top = clamp(cy - 2, 0, grid - 5);
    const x = tileX + left * cell;
    const y = tileY + top * cell;
    const s = 5 * cell;
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * cell, y);
      ctx.lineTo(x + i * cell, y + s);
      ctx.moveTo(x, y + i * cell);
      ctx.lineTo(x + s, y + i * cell);
      ctx.stroke();
    }
    if (label) {
      ctx.font = '6px "JetBrains Mono", monospace';
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.textAlign = "left";
      ctx.fillText(label, x, y + s + 11);
    }
    return { x: x + s / 2, y: y + s / 2 };
  }

  function drawStory(now) {
    if (!L) return;
    const ctx = sctx;
    ctx.setTransform(SG, 0, 0, SG, 0, 0);
    ctx.clearRect(0, 0, SW, SH);
    ctx.fillStyle = "#050505";
    ctx.fillRect(0, 0, SW, SH);

    const t = hasInput && storyStart ? clamp((now - storyStart) / STORY_MS, 0, 1) : (hasInput ? 1 : 0);
    const conv1P = clamp(t / 0.30, 0, 1);
    const conv2P = clamp((t - 0.30) / 0.22, 0, 1);
    const flatP = clamp((t - 0.52) / 0.10, 0, 1);
    const denseP = clamp((t - 0.60) / 0.36, 0, 1);

    const reveal1 = Math.floor(conv1P * 196);
    const reveal2 = Math.floor(conv2P * 49);
    const revealFlat = Math.floor(flatP * 784);

    // section labels
    drawLabel(ctx, L.xIn, 30, "INPUT", "28 × 28");
    drawLabel(ctx, L.xC1, 30, "CONV 1 + POOL", "8 × 14 × 14");
    drawLabel(ctx, L.xC2, 30, "CONV 2 + POOL", "16 × 7 × 7");
    drawLabel(ctx, L.stripX0 + 42, L.stripY - 12, "FLATTEN", "784");

    // input
    const ix = L.xIn - L.inputS / 2;
    const iy = L.topY - L.inputS / 2;
    ctx.fillStyle = "#000";
    ctx.fillRect(ix, iy, L.inputS, L.inputS);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(inputMini, ix, iy, L.inputS, L.inputS);
    ctx.strokeStyle = "#2a2a2a";
    ctx.lineWidth = 1;
    ctx.strokeRect(ix + 0.5, iy + 0.5, L.inputS - 1, L.inputS - 1);
    if (hasInput && conv1P > 0 && conv1P < 1) {
      const idx = Math.min(reveal1, 195);
      const ox = idx % 14, oy = (idx / 14) | 0;
      const kp = drawKernel(ctx, ix, iy, L.inputS, 28, ox * 2 + 1, oy * 2 + 1, "");
      const tx = L.c1Left + ((ox + 0.5) / 14) * L.c1s;
      const ty = L.c1Top + ((oy + 0.5) / 14) * L.c1s;
      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(kp.x, kp.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }

    // conv 1 maps
    for (let i = 0; i < 8; i++) {
      const col = i % 4, row = (i / 4) | 0;
      const x = L.c1Left + col * (L.c1s + L.c1g);
      const y = L.c1Top + row * (L.c1s + L.c1g);
      if (maps1[i]) drawMap(ctx, maps1[i], L.c1s, x, y, reveal1);
      ctx.strokeStyle = "#1e1e1e";
      ctx.lineWidth = 0.7;
      ctx.strokeRect(x + 0.5, y + 0.5, L.c1s - 1, L.c1s - 1);
    }

    // primary conv1 map + second kernel
    if (maps1[0]) {
      const px = L.xP - L.prim / 2;
      const py = L.topY - L.prim / 2;
      drawMap(ctx, maps1[0], L.prim, px, py, reveal1);
      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, L.prim - 1, L.prim - 1);
      drawLabel(ctx, L.xP, L.topY + L.prim / 2 + 19, "KERNEL 5×5", "");
      if (hasInput && conv2P > 0 && conv2P < 1) {
        const idx = Math.min(reveal2, 48);
        const ox = idx % 7, oy = (idx / 7) | 0;
        const kp = drawKernel(ctx, px, py, L.prim, 14, ox * 2 + 1, oy * 2 + 1, "");
        const tx = L.c2Left + ((ox + 0.5) / 7) * L.c2s;
        const ty = L.c2Top + ((oy + 0.5) / 7) * L.c2s;
        ctx.strokeStyle = "rgba(255,255,255,0.3)";
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(kp.x, kp.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }
    }

    // conv 2 maps
    for (let i = 0; i < 16; i++) {
      const col = i % 4, row = (i / 4) | 0;
      const x = L.c2Left + col * (L.c2s + L.c2g);
      const y = L.c2Top + row * (L.c2s + L.c2g);
      if (maps2[i]) drawMap(ctx, maps2[i], L.c2s, x, y, reveal2);
      ctx.strokeStyle = "#1e1e1e";
      ctx.lineWidth = 0.7;
      ctx.strokeRect(x + 0.5, y + 0.5, L.c2s - 1, L.c2s - 1);
    }

    // dense weights
    if (weightLayer) {
      ctx.globalAlpha = 0.22 + 0.78 * clamp((t - 0.48) / 0.2, 0, 1);
      ctx.drawImage(weightLayer, 0, 0, SW, SH);
      ctx.globalAlpha = 1;
    }

    // flatten strip
    let maxP = 0;
    for (let i = 0; i < 784; i++) if (P2[i] > maxP) maxP = P2[i];
    for (let i = 0; i < 784; i++) {
      const on = i < revealFlat || t > 0.62;
      const v = on && maxP > 0 ? Math.pow(P2[i] / maxP, 0.7) : 0;
      const l = Math.round(24 + v * 231);
      ctx.fillStyle = `rgb(${l},${l},${l})`;
      ctx.fillRect(L.stripX0 + i * L.cellW, L.stripY, Math.max(0.5, L.cellW - 0.2), L.stripH);
    }

    // dense layer labels
    drawLabel(ctx, 28, L.h1Y - 26, "HIDDEN 1", "16");
    drawLabel(ctx, 28, L.h2Y - 26, "HIDDEN 2", "16");
    drawLabel(ctx, 28, L.outY - 26, "OUTPUT", "10");

    // hidden nodes + numbers
    drawHiddenRow(ctx, L.h1, H1, denseP, 0, 0.30, 0.55);
    drawHiddenRow(ctx, L.h2, H2, denseP, 0.30, 0.55, 0.80);

    // output nodes
    drawOutputRow(ctx, t, denseP);

    // activation pulses
    drawPulses(ctx, t, denseP);

    // phase label
    let phase = "READY";
    if (hasInput) {
      if (t < 0.30) phase = "CONV 1";
      else if (t < 0.52) phase = "CONV 2";
      else if (t < 0.63) phase = "FLATTEN 784";
      else if (t < 0.86) phase = "DENSE";
      else if (t < 0.94) phase = "OUTPUT";
      else phase = "PREDICTION";
    }
    if (phaseLabel.textContent !== phase) phaseLabel.textContent = phase;
  }

  function drawHiddenRow(ctx, row, vals, denseP, start, mid, end) {
    const arrive = clamp((denseP - start) / (mid - start), 0, 1);
    for (let i = 0; i < row.length; i++) {
      const n = row[i];
      const on = i < Math.ceil(arrive * row.length + 0.001);
      const v = on ? 1 : 0;
      const val = vals[i];
      ctx.fillStyle = "#080808";
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = on ? "rgba(255,255,255,.85)" : "rgba(255,255,255,.18)";
      ctx.lineWidth = on ? 1.2 : 0.8;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, TAU);
      ctx.stroke();
      const fs = Math.max(4.5, n.r * 0.55);
      ctx.font = `400 ${fs.toFixed(1)}px "JetBrains Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = on ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.28)";
      const txt = val >= 10 ? val.toFixed(1) : val.toFixed(2);
      ctx.fillText(txt, n.x, n.y + 0.3);
    }
  }

  function drawOutputRow(ctx, t, denseP) {
    let best = 0;
    for (let i = 1; i < 10; i++) if (PROBS_NOW[i] > PROBS_NOW[best]) best = i;
    const win = clamp((denseP - 0.80) / 0.20, 0, 1);

    for (let i = 0; i < 10; i++) {
      const n = L.out[i];
      const p = PROBS_NOW[i];
      const isWin = i === best;
      const active = clamp((denseP - 0.55 - i * 0.004) / 0.2, 0, 1);
      if (isWin && win > 0) {
        ctx.fillStyle = `rgba(255,255,255,${win})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, TAU);
        ctx.fill();
      } else {
        ctx.fillStyle = "#080808";
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, TAU);
        ctx.fill();
      }
      ctx.strokeStyle = isWin && win > 0.2
        ? "#fff"
        : active > 0.5 ? "rgba(255,255,255,.75)" : "rgba(255,255,255,.2)";
      ctx.lineWidth = isWin ? 1.5 : 1;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, TAU);
      ctx.stroke();

      ctx.font = `600 ${Math.round(n.r * 0.9)}px "Space Grotesk", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = isWin && win > 0.5 ? "#080808" : active > 0.5 ? "#fff" : "#5a5a5a";
      ctx.fillText(String(i), n.x, n.y + 0.5);

      ctx.font = '6px "JetBrains Mono", monospace';
      ctx.fillStyle = isWin && win > 0.5 ? "#fff" : "rgba(255,255,255,.28)";
      ctx.fillText((p * 100).toFixed(1) + "%", n.x, n.y + n.r + 11);
    }
  }

  function drawPulses(ctx, t, denseP) {
    if (!hasInput || !L) return;
    const dot = (x, y) => {
      ctx.fillStyle = "rgba(255,255,255,.95)";
      ctx.beginPath();
      ctx.arc(x, y, 1.7, 0, TAU);
      ctx.fill();
    };
    const stripY = L.stripY + L.stripH / 2;
    // strip -> hidden 1
    for (let j = 0; j < 16; j++) {
      const u = clamp((denseP - j * 0.003) / 0.26, 0, 1);
      if (u <= 0 || u >= 1) continue;
      const i = strong1[j];
      const x0 = L.stripX0 + (i + 0.5) * L.cellW;
      dot(x0 + (L.h1[j].x - x0) * u, stripY + (L.h1[j].y - stripY) * u);
    }
    // hidden 1 -> hidden 2
    for (let i = 0; i < 16; i++) {
      const u = clamp((denseP - 0.30 - i * 0.003) / 0.20, 0, 1);
      if (u <= 0 || u >= 1) continue;
      const j = strong2[i];
      dot(L.h1[i].x + (L.h2[j].x - L.h1[i].x) * u, L.h1[i].y + (L.h2[j].y - L.h1[i].y) * u);
    }
    // hidden 2 -> output
    for (let k = 0; k < 16; k++) {
      const u = clamp((denseP - 0.55 - k * 0.003) / 0.20, 0, 1);
      if (u <= 0 || u >= 1) continue;
      const l = strong3[k];
      dot(L.h2[k].x + (L.out[l].x - L.h2[k].x) * u, L.h2[k].y + (L.out[l].y - L.h2[k].y) * u);
    }
  }

  /* ================= prediction ================= */
  function updatePrediction(p) {
    let best = 0, second = 1;
    for (let i = 1; i < 10; i++) if (p[i] > p[best]) best = i;
    for (let i = 0; i < 10; i++) if (i !== best && p[i] > p[second]) second = i;
    const conf = p[best];

    const txt = String(best);
    if (predDigit.textContent !== txt) {
      predDigit.textContent = txt;
      predDigit.classList.remove("pop");
      void predDigit.offsetWidth;
      predDigit.classList.add("pop");
    }
    confValue.textContent = (conf * 100).toFixed(1);
    runner.textContent = `2ND · ${second} · ${(p[second] * 100).toFixed(1)}%`;
    verdict.textContent =
      conf > 0.9 ? "HIGH" : conf > 0.65 ? "CONFIDENT" : conf > 0.4 ? "LEANING" : "UNCERTAIN";
    verdict.className = conf > 0.9 ? "high" : "";
  }

  function resetPrediction() {
    predDigit.textContent = "—";
    confValue.textContent = "—";
    runner.textContent = "—";
    verdict.textContent = "—";
    verdict.className = "";
  }

  /* ================= run ================= */
  let latency = 0;

  function run(input) {
    const t0 = performance.now();
    const p = forward(input);
    latency = performance.now() - t0;
    PROBS_NOW.set(p);
    buildMaps();
    updatePrediction(PROBS_NOW);
    statLatency.innerHTML = latency < 0.01 ? "&lt;0.01 ms" : latency.toFixed(2) + " ms";

    const now = performance.now();
    if (!drawing && now - lastStoryAt > 400) {
      storyStart = now;
      lastStoryAt = now;
    } else if (now - lastStoryAt > 1700) {
      storyStart = now;
      lastStoryAt = now;
    }
  }

  function clearAll() {
    stopDemo();
    pctx.clearRect(0, 0, pad.width, pad.height);
    padHint.classList.remove("hide");
    hasInput = false;
    activeSample = -1;
    syncSampleHighlight();
    sampleLabel.textContent = "—";
    PROBS_NOW.fill(0);
    H1.fill(0);
    H2.fill(0);
    P2.fill(0);
    P1.fill(0);
    A1.fill(0);
    A2.fill(0);
    imctx.fillStyle = "#000";
    imctx.fillRect(0, 0, 28, 28);
    maps1 = [];
    maps2 = [];
    storyStart = 0;
    resetPrediction();
    phaseLabel.textContent = "READY";
  }

  /* ================= pad ================= */
  function setInputMini(src) {
    imctx.clearRect(0, 0, 28, 28);
    imctx.fillStyle = "#000";
    imctx.fillRect(0, 0, 28, 28);
    imctx.imageSmoothingEnabled = true;
    imctx.drawImage(src, 0, 0, 28, 28);
  }

  function setInputMiniPixels(px) {
    const c = document.createElement("canvas");
    c.width = 28;
    c.height = 28;
    const cc = c.getContext("2d");
    const img = cc.createImageData(28, 28);
    for (let i = 0; i < 784; i++) {
      img.data[i * 4] = 255;
      img.data[i * 4 + 1] = 255;
      img.data[i * 4 + 2] = 255;
      img.data[i * 4 + 3] = px[i];
    }
    cc.putImageData(img, 0, 0);
    setInputMini(c);
  }

  function pointFromEvent(e) {
    const r = pad.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (pad.width / r.width),
      y: (e.clientY - r.top) * (pad.height / r.height),
    };
  }

  function beginStroke(e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    stopDemo();
    if (activeSample >= 0) pctx.clearRect(0, 0, pad.width, pad.height);
    drawing = true;
    hasInput = true;
    activeSample = -1;
    syncSampleHighlight();
    sampleLabel.textContent = "DRAWN";
    try { pad.setPointerCapture(e.pointerId); } catch (_) { /* noop */ }
    const p = pointFromEvent(e);
    lastPoint = p;
    pctx.fillStyle = "#fff";
    pctx.beginPath();
    pctx.arc(p.x, p.y, 17, 0, TAU);
    pctx.fill();
    padHint.classList.add("hide");
    queueInfer();
  }

  function moveStroke(e) {
    if (!drawing) return;
    const p = pointFromEvent(e);
    pctx.strokeStyle = "#fff";
    pctx.lineWidth = 34;
    pctx.lineCap = "round";
    pctx.lineJoin = "round";
    pctx.beginPath();
    pctx.moveTo(lastPoint.x, lastPoint.y);
    pctx.lineTo(p.x, p.y);
    pctx.stroke();
    lastPoint = p;
    queueInfer();
  }

  function endStroke() {
    if (!drawing) return;
    drawing = false;
    lastPoint = null;
    storyStart = performance.now();
    lastStoryAt = storyStart;
    queueInfer();
  }

  pad.addEventListener("pointerdown", beginStroke);
  pad.addEventListener("pointermove", moveStroke);
  pad.addEventListener("pointerup", endStroke);
  pad.addEventListener("pointercancel", endStroke);
  pad.addEventListener("pointerleave", () => { if (drawing) endStroke(); });

  function queueInfer() {
    if (inferQueued) return;
    inferQueued = true;
    requestAnimationFrame(() => {
      inferQueued = false;
      const built = buildInput();
      if (built) {
        setInputMini(built.canvas);
        run(built.input);
      }
    });
  }

  const SCRATCH = document.createElement("canvas");
  SCRATCH.width = 28;
  SCRATCH.height = 28;
  const sctx2 = SCRATCH.getContext("2d", { willReadFrequently: true });
  const SHIFTED = document.createElement("canvas");
  SHIFTED.width = 28;
  SHIFTED.height = 28;
  const shctx = SHIFTED.getContext("2d", { willReadFrequently: true });

  function buildInput() {
    const { width: w, height: h } = pad;
    const src = pctx.getImageData(0, 0, w, h).data;
    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y++) {
      const row = y * w * 4;
      for (let x = 0; x < w; x++) {
        if (src[row + x * 4 + 3] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < 0) return null;

    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const scale = 20 / Math.max(bw, bh);
    const dw = bw * scale;
    const dh = bh * scale;

    sctx2.setTransform(1, 0, 0, 1, 0, 0);
    sctx2.fillStyle = "#000";
    sctx2.fillRect(0, 0, 28, 28);
    sctx2.imageSmoothingEnabled = true;
    sctx2.imageSmoothingQuality = "high";
    sctx2.drawImage(pad, minX, minY, bw, bh, (28 - dw) / 2, (28 - dh) / 2, dw, dh);

    const mid = sctx2.getImageData(0, 0, 28, 28);
    const md = mid.data;
    let mass = 0, cx = 0, cy = 0;
    for (let y = 0; y < 28; y++) {
      for (let x = 0; x < 28; x++) {
        const v = md[(y * 28 + x) * 4];
        mass += v;
        cx += v * (x + 0.5);
        cy += v * (y + 0.5);
      }
    }
    const dx = mass > 0 ? clamp(Math.round(14 - cx / mass), -4, 4) : 0;
    const dy = mass > 0 ? clamp(Math.round(14 - cy / mass), -4, 4) : 0;

    shctx.setTransform(1, 0, 0, 1, 0, 0);
    shctx.fillStyle = "#000";
    shctx.fillRect(0, 0, 28, 28);
    shctx.imageSmoothingEnabled = true;
    shctx.drawImage(SCRATCH, dx, dy);

    const fd = shctx.getImageData(0, 0, 28, 28).data;
    const input = new Float32Array(784);
    for (let i = 0; i < 784; i++) input[i] = (fd[i * 4] / 255 - MEAN) / STD;
    return { input, canvas: SHIFTED };
  }

  /* ================= samples ================= */
  const samplePixels = M.samples.map((s) => decode(s.px, Uint8Array));
  const stripIndices = [];
  {
    const seen = new Set();
    M.samples.forEach((s, i) => {
      if (!seen.has(s.label)) {
        seen.add(s.label);
        stripIndices.push(i);
      }
    });
  }

  function sampleCanvas(px) {
    const c = document.createElement("canvas");
    c.width = 28;
    c.height = 28;
    const cc = c.getContext("2d");
    const img = cc.createImageData(28, 28);
    for (let i = 0; i < 784; i++) {
      img.data[i * 4] = 255;
      img.data[i * 4 + 1] = 255;
      img.data[i * 4 + 2] = 255;
      img.data[i * 4 + 3] = px[i];
    }
    cc.putImageData(img, 0, 0);
    return c;
  }

  function buildSamples() {
    stripIndices.forEach((idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sample";
      btn.title = `MNIST digit ${M.samples[idx].label}`;
      btn.append(sampleCanvas(samplePixels[idx]));
      const n = document.createElement("span");
      n.className = "n";
      n.textContent = String(M.samples[idx].label);
      btn.append(n);
      btn.addEventListener("click", () => { stopDemo(); loadSample(idx); });
      sampleStrip.append(btn);
    });
  }

  function syncSampleHighlight() {
    const buttons = sampleStrip.querySelectorAll(".sample");
    buttons.forEach((b, i) => b.classList.toggle("active", stripIndices[i] === activeSample));
  }

  function loadSample(idx) {
    const px = samplePixels[idx];
    const input = new Float32Array(784);
    for (let i = 0; i < 784; i++) input[i] = (px[i] / 255 - MEAN) / STD;
    pctx.clearRect(0, 0, pad.width, pad.height);
    pctx.imageSmoothingEnabled = false;
    pctx.drawImage(sampleCanvas(px), 0, 0, pad.width, pad.height);
    pctx.imageSmoothingEnabled = true;
    padHint.classList.add("hide");
    setInputMiniPixels(px);
    hasInput = true;
    activeSample = idx;
    syncSampleHighlight();
    sampleLabel.textContent = `SRC ${String(idx).padStart(2, "0")}`;
    run(input);
  }

  function pickSample() {
    let idx;
    do { idx = Math.floor(Math.random() * M.samples.length); }
    while (idx === activeSample && M.samples.length > 1);
    return idx;
  }

  /* ================= demo ================= */
  const DEMO_MS = 6000;
  let demoActive = false;
  let demoTimer = null;
  let demoKickoff = null;

  function startDemo() {
    if (demoKickoff) { clearTimeout(demoKickoff); demoKickoff = null; }
    if (demoActive) return;
    demoActive = true;
    demoBtn.classList.add("active");
    demoBtn.setAttribute("aria-pressed", "true");
    demoLabel.textContent = "PAUSE DEMO";
    demoTimer = setInterval(() => {
      if (!demoActive) return;
      loadSample(pickSample());
    }, DEMO_MS);
    loadSample(pickSample());
  }

  function stopDemo() {
    if (demoKickoff) { clearTimeout(demoKickoff); demoKickoff = null; }
    if (!demoActive) return;
    demoActive = false;
    clearInterval(demoTimer);
    demoTimer = null;
    demoBtn.classList.remove("active");
    demoBtn.setAttribute("aria-pressed", "false");
    demoLabel.textContent = "LIVE DEMO";
  }

  demoBtn.addEventListener("click", () => { demoActive ? stopDemo() : startDemo(); });
  randomBtn.addEventListener("click", () => { stopDemo(); loadSample(pickSample()); });
  clearBtn.addEventListener("click", clearAll);

  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === "c") clearAll();
    else if (k === "r") { stopDemo(); loadSample(pickSample()); }
    else if (k === "d") { demoActive ? stopDemo() : startDemo(); }
  });

  /* ================= resize & loop ================= */
  function resizeStory() {
    const r = story.getBoundingClientRect();
    SW = Math.max(320, r.width);
    SH = Math.max(300, r.height);
    SG = Math.min(2, window.devicePixelRatio || 1);
    story.width = Math.max(1, Math.round(SW * SG));
    story.height = Math.max(1, Math.round(SH * SG));
    L = computeLayout(SW, SH);
    buildWeightLayer();
    buildMaps();
  }

  const ro = new ResizeObserver(() => resizeStory());
  ro.observe(story);

  function frame(now) {
    drawStory(now);
    requestAnimationFrame(frame);
  }

  /* ================= boot ================= */
  function boot() {
    statParams.textContent = PARAMS.toLocaleString("en-US");
    statAcc.textContent = (TEST_ACC * 100).toFixed(1) + "%";
    statLatency.textContent = "—";
    buildSamples();
    resizeStory();
    requestAnimationFrame(frame);

    const start = M.samples.findIndex((s) => s.label === 7);
    loadSample(start >= 0 ? start : 0);

    demoKickoff = setTimeout(() => {
      demoKickoff = null;
      startDemo();
    }, 6400);
  }

  boot();
})();
