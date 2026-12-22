// lib/monsWebgl.js
// WebGL unmask trail renderer: composites Layer A (masked) and Layer B (unmasked)
// through a 360x239 offscreen trail canvas with noisy edges and a cherry-red rim glow.

const TRAIL_W = 360;
const TRAIL_H = 239;

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG_SRC = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uA;
uniform sampler2D uB;
uniform sampler2D uTrail;
uniform float uTime;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  vec4 texA = texture2D(uA, vUv);
  vec4 texB = texture2D(uB, vUv);
  float a = max(texA.a, texB.a);
  if (a < 0.002) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float t = uTime;
  float nz = vnoise(vUv * vec2(14.0, 9.3) + t * vec2(0.35, -0.2)) * 0.55
           + vnoise(vUv * vec2(34.0, 22.0) - t * 0.5) * 0.45;

  float trailVal = texture2D(uTrail, vUv).r;
  float tr = trailVal + (nz - 0.5) * 0.16;

  float m = smoothstep(0.40, 0.47, tr);
  vec3 rgb = mix(texA.rgb, texB.rgb, m);

  // Spatial gradient edge detector so fading flat regions never glow red.
  vec2 px = vec2(1.6 / 360.0, 1.6 / 239.0);
  float gx = texture2D(uTrail, vUv + vec2(px.x, 0.0)).r - texture2D(uTrail, vUv - vec2(px.x, 0.0)).r;
  float gy = texture2D(uTrail, vUv + vec2(0.0, px.y)).r - texture2D(uTrail, vUv - vec2(0.0, px.y)).r;
  float grad = length(vec2(gx, gy));
  float edge = smoothstep(0.012, 0.07, grad);

  float glow = edge * (1.0 - smoothstep(0.0, 0.2, abs(tr - 0.43)));
  float line = edge * smoothstep(0.405, 0.43, tr) * (1.0 - smoothstep(0.43, 0.455, tr));

  vec3 red = vec3(0.878, 0.192, 0.247);
  rgb = mix(rgb, red, glow * 0.78);
  rgb = mix(rgb, vec3(1.0, 0.86, 0.87), line * 0.9);
  rgb += red * glow * glow * 0.25;

  gl_FragColor = vec4(rgb * a, a);
}`;

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(sh) || "Shader compile error");
  }
  return sh;
}

function makeTexture(gl, source, unit) {
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  return tex;
}

export function createUnmaskRenderer(canvas, imgA, imgB) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;

  let program;
  try {
    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  } catch {
    return null;
  }

  gl.useProgram(program);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  // Offscreen trail buffer initialized to solid black.
  const trailCanvas = document.createElement("canvas");
  trailCanvas.width = TRAIL_W;
  trailCanvas.height = TRAIL_H;
  const tctx = trailCanvas.getContext("2d");
  tctx.fillStyle = "#000";
  tctx.fillRect(0, 0, TRAIL_W, TRAIL_H);

  makeTexture(gl, imgA, 0);
  makeTexture(gl, imgB, 1);
  const trailTex = makeTexture(gl, trailCanvas, 2);

  gl.uniform1i(gl.getUniformLocation(program, "uA"), 0);
  gl.uniform1i(gl.getUniformLocation(program, "uB"), 1);
  gl.uniform1i(gl.getUniformLocation(program, "uTrail"), 2);
  const uTime = gl.getUniformLocation(program, "uTime");

  let lastX = null;
  let lastY = null;
  let energy = 0;
  let rafId = null;
  let lastFrame = 0;
  let startTime = performance.now();

  const render = () => {
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, trailTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, trailCanvas);
    gl.uniform1f(uTime, (performance.now() - startTime) * 0.001);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const tick = (now) => {
    const dt = Math.min(64, Math.max(1, now - lastFrame));
    lastFrame = now;

    // Exponential decay (~0.85 s return to mask).
    const decayAlpha = 1 - Math.pow(0.05, dt / 850);
    tctx.globalCompositeOperation = "source-over";
    tctx.fillStyle = `rgba(0,0,0,${decayAlpha.toFixed(4)})`;
    tctx.fillRect(0, 0, TRAIL_W, TRAIL_H);

    energy *= Math.pow(0.05, dt / 900);
    render();

    if (energy > 0.004) {
      rafId = requestAnimationFrame(tick);
    } else {
      tctx.fillStyle = "#000";
      tctx.fillRect(0, 0, TRAIL_W, TRAIL_H);
      render();
      energy = 0;
      rafId = null;
    }
  };

  const stampBlob = (x, y, r) => {
    const g = tctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(255,255,255,0.9)");
    g.addColorStop(0.6, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    tctx.globalCompositeOperation = "lighter";
    tctx.fillStyle = g;
    tctx.beginPath();
    tctx.arc(x, y, r, 0, Math.PI * 2);
    tctx.fill();
  };

  const resize = (scale) => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(Math.min(2048, Math.max(360, 1440 * scale * dpr)));
    const h = Math.round(w * (956 / 1440));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      render();
    }
  };

  const addPoint = (frameX, frameY) => {
    const x = (frameX / 1440) * TRAIL_W;
    const y = ((frameY + 28) / 956) * TRAIL_H;
    if (x < -40 || x > TRAIL_W + 40 || y < -40 || y > TRAIL_H + 40) {
      lastX = null;
      lastY = null;
      return;
    }

    if (lastX === null || Math.hypot(x - lastX, y - lastY) > 70) {
      stampBlob(x, y, 24);
    } else {
      const dist = Math.hypot(x - lastX, y - lastY);
      const r = 24 + 10 * Math.min(1, dist / 18);
      const step = Math.max(2, r * 0.25);
      const count = Math.max(1, Math.ceil(dist / step));
      for (let i = 1; i <= count; i++) {
        const f = i / count;
        stampBlob(lastX + (x - lastX) * f, lastY + (y - lastY) * f, r);
      }
    }

    lastX = x;
    lastY = y;
    energy = 1;
    if (!rafId) {
      lastFrame = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };

  const resetStroke = () => {
    lastX = null;
    lastY = null;
  };

  const destroy = () => {
    if (rafId) cancelAnimationFrame(rafId);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };

  render();
  return { resize, addPoint, resetStroke, destroy };
}
