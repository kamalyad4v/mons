// lib/monsContour.js
// Generates the topographic contour SVG texture using marching squares over a
// 3-octave value-noise field, denser and darker near the edges and empty in the centre.

function hash2(ix, iy) {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x, y, scale) {
  const sx = x / scale;
  const sy = y / scale;
  const ix = Math.floor(sx);
  const iy = Math.floor(sy);
  const fx = sx - ix;
  const fy = sy - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function sampleField(x, y) {
  return (
    valueNoise(x, y, 260) * 0.65 +
    valueNoise(x, y, 120) * 0.25 +
    valueNoise(x, y, 55) * 0.10
  );
}

function interp(v1, v2, iso) {
  const diff = v2 - v1;
  if (Math.abs(diff) < 1e-6) return 0.5;
  return Math.max(0, Math.min(1, (iso - v1) / diff));
}

export function buildContourDataUrl() {
  const W = 1440;
  const H = 900;
  const STEP = 12;
  const cols = Math.floor(W / STEP);
  const rows = Math.floor(H / STEP);

  // Precompute scalar field on the 12 px grid.
  const field = new Float32Array((cols + 1) * (rows + 1));
  for (let gy = 0; gy <= rows; gy++) {
    for (let gx = 0; gx <= cols; gx++) {
      field[gy * (cols + 1) + gx] = sampleField(gx * STEP, gy * STEP);
    }
  }

  // 4 opacity buckets so edges appear darker than the mid-zone.
  const buckets = ["", "", "", ""];
  const opacities = [0.18, 0.36, 0.55, 0.75];

  const addSeg = (x1, y1, x2, y2) => {
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    const dx = (mx - W * 0.5) / (W * 0.5);
    const dy = (my - H * 0.5) / (H * 0.5);
    const w = Math.max(0, Math.min(1, (Math.max(Math.abs(dx) * 1.05, Math.abs(dy) * 0.6) - 0.35) / 0.5));
    if (w <= 0.05) return;
    const bi = Math.min(3, Math.floor(w * 4));
    buckets[bi] += `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
  };

  for (let iso = 0.30; iso <= 0.801; iso += 0.03) {
    for (let gy = 0; gy < rows; gy++) {
      const y = gy * STEP;
      for (let gx = 0; gx < cols; gx++) {
        const x = gx * STEP;
        const tl = field[gy * (cols + 1) + gx];
        const tr = field[gy * (cols + 1) + gx + 1];
        const br = field[(gy + 1) * (cols + 1) + gx + 1];
        const bl = field[(gy + 1) * (cols + 1) + gx];

        const code =
          (tl >= iso ? 8 : 0) |
          (tr >= iso ? 4 : 0) |
          (br >= iso ? 2 : 0) |
          (bl >= iso ? 1 : 0);
        if (code === 0 || code === 15) continue;

        const t = [x + interp(tl, tr, iso) * STEP, y];
        const r = [x + STEP, y + interp(tr, br, iso) * STEP];
        const b = [x + interp(bl, br, iso) * STEP, y + STEP];
        const l = [x, y + interp(tl, bl, iso) * STEP];

        switch (code) {
          case 1: case 14: addSeg(l[0], l[1], b[0], b[1]); break;
          case 2: case 13: addSeg(b[0], b[1], r[0], r[1]); break;
          case 3: case 12: addSeg(l[0], l[1], r[0], r[1]); break;
          case 4: case 11: addSeg(t[0], t[1], r[0], r[1]); break;
          case 5: addSeg(t[0], t[1], l[0], l[1]); addSeg(b[0], b[1], r[0], r[1]); break;
          case 6: case 9: addSeg(t[0], t[1], b[0], b[1]); break;
          case 7: case 8: addSeg(t[0], t[1], l[0], l[1]); break;
          case 10: addSeg(t[0], t[1], r[0], r[1]); addSeg(l[0], l[1], b[0], b[1]); break;
          default: break;
        }
      }
    }
  }

  const paths = buckets
    .map((d, i) => (d ? `<path d="${d}" stroke-opacity="${opacities[i]}"/>` : ""))
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" fill="none" stroke="#9AA0A6" stroke-width="1" stroke-linecap="round">${paths}</svg>`;

  // Base64-encode cleanly in browser or SSR.
  const b64 = typeof window !== "undefined" ? window.btoa(svg) : Buffer.from(svg).toString("base64");
  return `data:image/svg+xml;base64,${b64}`;
}
