"use client";
// components/MonsHero.js
// MONS — Field System 08 full-viewport interactive hero with WebGL unmask trail,
// magnetic repel parallax, slice-glitch intro loader, and clickable kit spec cards.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { buildContourDataUrl } from "../lib/monsContour";
import { createUnmaskRenderer } from "../lib/monsWebgl";

const LAYER_A_RAW =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261121_020044_2a50481c-2879-4750-9ba5-f6e6e1c4237e.png";
const LAYER_B_RAW =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261121_020045_d3d98f0d-73d5-4c45-b4eb-72294778af75.png";

const buildImgUrl = (raw) =>
  `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(raw)}&w=2048&q=85`;

const IMG_A_URL = buildImgUrl(LAYER_A_RAW);
const IMG_B_URL = buildImgUrl(LAYER_B_RAW);

const PIECES = [
  {
    name: "RAIN VISOR",
    specs: ["Smoked anti-fog lens", "Wraps under the hood", "Beads and sheds rain"],
    hit: (x, y) => x >= 592 && x <= 818 && y >= 200 && y <= 300,
  },
  {
    name: "FILTER MASK",
    specs: ["Washable mesh shell", "Swap-in filter insert", "Magnetic quick release"],
    hit: (x, y) => x >= 624 && x <= 792 && y >= 300 && y <= 420,
  },
  {
    name: "STORM HOOD",
    specs: ["Three-point adjust", "Wired brim holds shape", "Glove-friendly cord locks"],
    hit: (x, y) => Math.pow((x - 705) / 150, 2) + Math.pow((y - 235) / 180, 2) <= 1,
  },
  {
    name: "DRY SLING",
    specs: ["Welded roll-top body", "Four litre volume", "One-hand buckle release"],
    hit: (x, y) =>
      (x >= 585 && x <= 915 && y >= 590 && y <= 900) ||
      (x >= 505 && x <= 640 && y >= 470 && y <= 640),
  },
  {
    name: "TAPED SHELL",
    specs: ["Three-layer membrane", "Fully taped seams", "Pit zips for airflow"],
    hit: (x, y) =>
      y > 420 &&
      x >= 270 &&
      x <= 1125 &&
      Math.pow((x - 697) / 440, 2) + Math.pow((y - 930) / 520, 2) <= 1,
  },
];

const SLICE_OFFSETS = [-115, 88, -62, 128, -94, 52];
const STRIP_DELAYS = [20, 110, 45, 160, 0, 85, 140, 60, 125, 30];

export default function MonsHero() {
  const stageRef = useRef(null);
  const frameRef = useRef(null);
  const texRef = useRef(null);
  const wmRef = useRef(null);
  const g1Ref = useRef(null);
  const g2Ref = useRef(null);
  const chevLRef = useRef(null);
  const chevTRRef = useRef(null);
  const decoRef = useRef(null);
  const tagsRef = useRef(null);
  const modelRef = useRef(null);
  const canvasRef = useRef(null);
  const cardRef = useRef(null);
  const hintRef = useRef(null);
  const barRef = useRef(null);
  const loaderRef = useRef(null);

  const [contourUrl, setContourUrl] = useState("");
  const [showLoader, setShowLoader] = useState(true);
  const [showSlices, setShowSlices] = useState(true);
  const [tip, setTip] = useState({ on: false, name: "", x: 0, y: 0 });
  const [spec, setSpec] = useState(null); // { piece, style }

  // Store live layout/parallax values in refs to avoid React re-renders per frame.
  const layoutRef = useRef({ s: 1, fx: 0, fy: 0, k: 1 });
  const rendererRef = useRef(null);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("mons-active");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) html.classList.add("mons-anim");

    setContourUrl(buildContourDataUrl());

    const stage = stageRef.current;
    const wm = wmRef.current;
    const card = cardRef.current;
    const hint = hintRef.current;
    const timeouts = [];
    const schedule = (fn, ms) => {
      const id = window.setTimeout(fn, ms);
      timeouts.push(id);
      return id;
    };

    // --- Three-tier responsive layout (L, S, P) ---
    const updateLayout = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const ar = vw / vh;
      let s, fx, fy, k;

      stage.classList.remove("tier-l", "tier-s", "tier-p", "hide-tags");

      if (ar >= 1.05 && vh >= 560) {
        stage.classList.add("tier-l");
        s = vw / 1440;
        fx = 0;
        fy = ar > 1.6 ? 0 : vh - 900 * s;
        k = Math.min(vw / 1440, vh / 900);
        stage.style.setProperty("--clx", "0px");
        stage.style.setProperty("--crx", "0px");
        stage.style.setProperty("--tagx", "0px");
        wm.style.fontSize = "326px";
        wm.style.left = "70px";
        wm.style.top = "96px";
      } else if (ar >= 1.05 && vh < 560) {
        stage.classList.add("tier-s");
        s = vh / 900;
        fx = 0.64 * vw - 700 * s;
        fy = 0;
        k = s;
        const colw = Math.max(190, Math.min(330, fx + 300 * s - 32));
        stage.style.setProperty("--colw", `${colw}px`);
        const colR = 16 + colw;
        const winL = Math.max(0, (colR - fx) / s + 20 / s);
        const winR = (vw - fx) / s;
        const avail = Math.max(200, winR - 20 / s - winL);
        const font = 326 * Math.min(1, avail / 1280);
        wm.style.fontSize = `${font}px`;
        wm.style.left = `${(winL + winR - 20 / s) * 0.5 - 0.0755 * font - 1.96 * font}px`;
        wm.style.top = `${131 - 0.107 * font}px`;
        stage.style.setProperty("--clx", `${-fx / s}px`);
        stage.style.setProperty("--crx", `${winR - 1440}px`);
        stage.style.setProperty("--tagx", `${Math.max(0, (colR - fx) / s + 16 / s - 255)}px`);
        if (vw < 700) stage.classList.add("hide-tags");
      } else {
        stage.classList.add("tier-p");
        k = Math.min(1, vw / 900);
        stage.style.setProperty("--k", String(k));
        const cardH = card.offsetHeight || 90;
        const hintH = hint.offsetHeight || 56;
        hint.style.top = `${64 + cardH + 10}px`;
        const stackBottom = 64 + cardH + 10 + hintH + 12;
        s = Math.min(vw / 420, Math.max(0.25, (vh - stackBottom) / 780), (vw / 900) * 1.9);
        fx = vw / 2 - 705 * s;
        fy = vh - 900 * s;
        const winL = -fx / s + 20 / s;
        const winR = (vw - fx) / s;
        const avail = Math.max(200, winR - 20 / s - winL);
        const font = 326 * Math.min(1, avail / 1280);
        wm.style.fontSize = `${font}px`;
        wm.style.left = `${(winL + winR - 20 / s) * 0.5 - 0.0755 * font - 1.96 * font}px`;
        wm.style.top = `${131 - 0.107 * font}px`;
        stage.style.setProperty("--clx", `${-fx / s}px`);
        stage.style.setProperty("--crx", `${winR - 1440}px`);
        stage.style.setProperty("--tagx", `${Math.max(0, -fx / s + 16 / s - 255)}px`);
        if (vw < 640) stage.classList.add("hide-tags");
      }

      if (!stage.classList.contains("tier-p")) {
        hint.style.top = "";
      }

      stage.style.setProperty("--s", String(s));
      stage.style.setProperty("--fx", `${fx}px`);
      stage.style.setProperty("--fy", `${fy}px`);
      stage.style.setProperty("--k", String(k));
      layoutRef.current = { s, fx, fy, k };
      rendererRef.current?.resize(s);
    };

    updateLayout();
    window.addEventListener("resize", updateLayout);

    // --- Magnetic repel parallax ---
    let tx = 0, ty = 0, cx = 0, cy = 0;
    let pRaf = null;
    let pLast = 0;

    const applyParallax = () => {
      const k = layoutRef.current.k;
      const setT = (el, d, mult = 1) => {
        if (!el) return;
        const x = (-cx * d * mult).toFixed(2);
        const y = (-cy * d * 0.7 * mult).toFixed(2);
        el.style.translate = `${x}px ${y}px`;
      };
      setT(chevLRef.current, 24);
      setT(chevTRRef.current, 24);
      setT(tagsRef.current, 20);
      setT(decoRef.current, 18);
      setT(wmRef.current, 14);
      setT(g1Ref.current, 9);
      setT(g2Ref.current, 9);
      setT(texRef.current, 8, k);
      setT(cardRef.current, 7, k);
      setT(hintRef.current, 7, k);
    };

    const pTick = (now) => {
      const dt = Math.min(64, Math.max(1, now - pLast));
      pLast = now;
      const f = 1 - Math.exp(-dt / 220);
      cx += (tx - cx) * f;
      cy += (ty - cy) * f;
      applyParallax();
      if (Math.hypot(tx - cx, ty - cy) > 0.002) {
        pRaf = requestAnimationFrame(pTick);
      } else {
        cx = tx; cy = ty;
        applyParallax();
        pRaf = null;
      }
    };

    const startParallax = (nx, ny) => {
      if (reduced) return;
      tx = nx; ty = ny;
      if (!pRaf) {
        pLast = performance.now();
        pRaf = requestAnimationFrame(pTick);
      }
    };

    // --- Coordinate helper & hit test ---
    const toFrame = (clientX, clientY) => {
      const { s, fx, fy } = layoutRef.current;
      return { x: (clientX - fx) / s, y: (clientY - fy) / s };
    };

    const findPiece = (fx, fy) => PIECES.find((p) => p.hit(fx, fy)) || null;

    const placeTip = (clientX, clientY, name) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const x = clientX + 18 + 180 > vw ? clientX - 180 : clientX + 18;
      const y = clientY + 16 + 60 > vh ? clientY - 64 : clientY + 16;
      setTip({ on: true, name, x, y });
    };

    let touchDown = false;

    const onPointerMove = (e) => {
      if (e.target.closest("#spec") || e.target.closest(".hud-nav") || e.target.closest(".hud-logo")) {
        setTip((prev) => (prev.on ? { ...prev, on: false } : prev));
        stage.classList.remove("is-pointer");
        return;
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      startParallax((e.clientX / vw) * 2 - 1, (e.clientY / vh) * 2 - 1);

      const fp = toFrame(e.clientX, e.clientY);
      const isMouse = e.pointerType === "mouse" || !e.pointerType;

      if (!reduced && (isMouse || touchDown)) {
        rendererRef.current?.addPoint(fp.x, fp.y);
      }

      if (isMouse) {
        const hit = findPiece(fp.x, fp.y);
        if (hit) {
          stage.classList.add("is-pointer");
          placeTip(e.clientX, e.clientY, hit.name);
        } else {
          stage.classList.remove("is-pointer");
          setTip((prev) => (prev.on ? { ...prev, on: false } : prev));
        }
      }
    };

    const onPointerDown = (e) => {
      if (e.pointerType !== "mouse") {
        touchDown = true;
        const fp = toFrame(e.clientX, e.clientY);
        if (!reduced) rendererRef.current?.addPoint(fp.x, fp.y);
      }
    };

    const onPointerUp = (e) => {
      if (e.pointerType !== "mouse") {
        touchDown = false;
        rendererRef.current?.resetStroke();
        startParallax(0, 0);
      }
    };

    const onPointerLeave = () => {
      startParallax(0, 0);
      rendererRef.current?.resetStroke();
      stage.classList.remove("is-pointer");
      setTip((prev) => (prev.on ? { ...prev, on: false } : prev));
    };

    const onStageClick = (e) => {
      if (e.target.closest("#spec") || e.target.closest(".hud-nav") || e.target.closest(".hud-logo")) return;
      const fp = toFrame(e.clientX, e.clientY);
      const hit = findPiece(fp.x, fp.y);
      if (!hit) {
        setSpec(null);
        return;
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw < 640) {
        setSpec({ piece: hit, style: { left: "calc(50% - 130px)", bottom: "16px" } });
      } else {
        let left = e.clientX + 20;
        if (left + 260 > vw - 12) left = Math.max(12, e.clientX - 280);
        const top = Math.max(12, Math.min(vh - 200, e.clientY - 80));
        setSpec({ piece: hit, style: { left: `${left}px`, top: `${top}px` } });
      }
    };

    const onKeyDown = (e) => {
      if (e.key === "Escape") setSpec(null);
    };

    stage.addEventListener("pointermove", onPointerMove);
    stage.addEventListener("pointerdown", onPointerDown);
    stage.addEventListener("pointerup", onPointerUp);
    stage.addEventListener("pointerleave", onPointerLeave);
    stage.addEventListener("click", onStageClick);
    window.addEventListener("keydown", onKeyDown);

    // --- Load images + fonts & run opening sequence ---
    const loadImage = (src) =>
      new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    let finished = false;
    const finishIntro = (imgA, imgB) => {
      if (finished) return;
      finished = true;

      if (!reduced && imgA && imgB && canvasRef.current && !rendererRef.current) {
        const r = createUnmaskRenderer(canvasRef.current, imgA, imgB);
        if (r) {
          rendererRef.current = r;
          r.resize(layoutRef.current.s);
          modelRef.current?.classList.add("gl");
        }
      }

      if (reduced) {
        setShowLoader(false);
        setShowSlices(false);
        stage.classList.add("done", "intro-model", "intro-chevL", "intro-chevR", "intro-wm-solid");
        return;
      }

      if (barRef.current) {
        barRef.current.style.transition = "transform 90ms linear, opacity 80ms ease";
        barRef.current.style.transform = "scaleX(1)";
      }

      schedule(() => {
        loaderRef.current?.classList.add("out");
        schedule(() => stage.classList.add("intro-wm-slice"), 60);
        schedule(() => stage.classList.add("intro-model"), 120);
        schedule(() => stage.classList.add("intro-chevL"), 180);
        schedule(() => stage.classList.add("intro-chevR"), 240);
        schedule(() => stage.classList.add("done"), 360);
        schedule(() => stage.classList.add("intro-wm-solid"), 440);
        schedule(() => setShowSlices(false), 520);
        schedule(() => setShowLoader(false), 700);
      }, 90);
    };

    if (reduced) {
      finishIntro(null, null);
    } else {
      if (barRef.current) {
        barRef.current.style.transition = "transform 420ms cubic-bezier(.3,.6,.3,1)";
        requestAnimationFrame(() => {
          if (barRef.current) barRef.current.style.transform = "scaleX(0.8)";
        });
      }

      const waitMin = new Promise((r) => schedule(r, 420));
      const waitFonts = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();
      const failsafe = schedule(() => finishIntro(null, null), 5000);

      Promise.all([loadImage(IMG_A_URL), loadImage(IMG_B_URL), waitFonts, waitMin]).then(
        ([imgA, imgB]) => {
          clearTimeout(failsafe);
          finishIntro(imgA, imgB);
        }
      );
    }

    return () => {
      timeouts.forEach(clearTimeout);
      if (pRaf) cancelAnimationFrame(pRaf);
      window.removeEventListener("resize", updateLayout);
      window.removeEventListener("keydown", onKeyDown);
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerdown", onPointerDown);
      stage.removeEventListener("pointerup", onPointerUp);
      stage.removeEventListener("pointerleave", onPointerLeave);
      stage.removeEventListener("click", onStageClick);
      rendererRef.current?.destroy();
      rendererRef.current = null;
      html.classList.remove("mons-active", "mons-anim");
    };
  }, []);

  return (
    <div id="stage" ref={stageRef} aria-label="MONS rain shell hero">
      {/* 5.1 Contour texture */}
      <div
        className="tex"
        ref={texRef}
        style={contourUrl ? { backgroundImage: `url("${contourUrl}")` } : undefined}
      />

      {/* 1440x900 design frame */}
      <div id="frame" ref={frameRef}>
        {/* 5.2 Chevrons */}
        <svg id="chevTR" ref={chevTRRef} className="chev" viewBox="0 0 1440 900" aria-hidden="true">
          <polygon points="560,-400 723,-400 1515,195 1352,195" />
        </svg>
        <svg id="chevL" ref={chevLRef} className="chev" viewBox="0 0 1440 900" aria-hidden="true">
          <polygon points="-54,462 101,462 281,642 281,660 -60,926 -60,792 134,636" />
        </svg>

        {/* 5.3 Wordmark + slices + frosted glass panels */}
        <div id="wm" ref={wmRef} aria-hidden="true">
          <span className="band">MONS</span>
          {showSlices &&
            SLICE_OFFSETS.map((sx, j) => (
              <span
                key={j}
                className="slice"
                style={{
                  clipPath: `inset(${(j / 6) * 100}% 0 ${(1 - (j + 1) / 6) * 100}% 0)`,
                  "--sx": `${sx}px`,
                }}
              >
                MONS
              </span>
            ))}
          <div className="glass g1 rv rv-y8" ref={g1Ref} style={{ transitionDelay: "165ms" }} />
          <div className="glass g2 rv rv-y8" ref={g2Ref} style={{ transitionDelay: "220ms" }}>
            <span className="hatch" />
          </div>
        </div>

        {/* 5.4 Model (masked img fallback + WebGL unmask canvas) */}
        <div id="model" ref={modelRef}>
          <img
            src={IMG_A_URL}
            crossOrigin="anonymous"
            alt="Model in a hooded rain shell, smoked visor and face mask, with a black sling bag"
          />
          <canvas ref={canvasRef} />
        </div>

        {/* 5.5 Decorative SVG */}
        <svg
          id="deco"
          ref={decoRef}
          className="rv rv-y8"
          viewBox="0 0 1440 900"
          fill="none"
          stroke="#4D4A4E"
          strokeWidth="1"
          aria-hidden="true"
          style={{ transitionDelay: "110ms" }}
        >
          <g className="leader-group" strokeOpacity="0.75">
            <path d="M403 411 H447 L527 448" />
            <path d="M430 465 H462 L498 486" />
          </g>
          <line x1="282" y1="626" x2="462" y2="497" strokeOpacity="0.55" />
          {[[265, 83], [980, 433], [1188, 578]].map(([cx, cy]) => (
            <g key={`${cx}-${cy}`} strokeWidth="1.2" strokeOpacity="0.8">
              <circle cx={cx} cy={cy} r="7" />
              <line x1={cx - 13} y1={cy} x2={cx + 13} y2={cy} />
              <line x1={cx} y1={cy - 13} x2={cx} y2={cy + 13} />
            </g>
          ))}
        </svg>

        {/* 5.6 Kit tags & L-shaped corner brackets */}
        <div id="tags" ref={tagsRef}>
          <div className="ktag t1 rv rv-y8" style={{ transitionDelay: "275ms" }}>TRK 01 / HOOD</div>
          <div className="ktag t2 rv rv-y8" style={{ transitionDelay: "330ms" }}>TRK 02 / SHELL + SLING</div>
          <div className="brk tl1 rv rv-y8" style={{ transitionDelay: "385ms" }} />
          <div className="brk br1 rv rv-y8" style={{ transitionDelay: "385ms" }} />
          <div className="brk tl2 rv rv-y8" style={{ transitionDelay: "385ms" }} />
          <div className="brk br2 rv rv-y8" style={{ transitionDelay: "385ms" }} />
        </div>
      </div>

      {/* 5.7 Header HUD */}
      <Link href="/" className="hud-logo rv rv-y8" aria-label="MONS home" style={{ transitionDelay: "0ms" }}>
        <span /><span /><span />
      </Link>

      <nav className="hud-nav rv rv-nav" aria-label="Primary" style={{ transitionDelay: "55ms" }}>
        <Link href="/products">Shop</Link>
        <Link href="/products?category=apparel">Tech</Link>
        <Link href="/orders">Journal</Link>
      </nav>

      {/* 5.8 Copy card */}
      <div className="hud-card rv rv-y14" ref={cardRef} style={{ transitionDelay: "440ms" }}>
        <svg className="ch" viewBox="0 0 24 24" fill="none" stroke="#4D4A4E" strokeWidth="1.2" aria-hidden="true">
          <circle cx="12" cy="12" r="5" />
          <line x1="12" y1="1" x2="12" y2="23" />
          <line x1="1" y1="12" x2="23" y2="12" />
        </svg>
        <div className="eyebrow">Monsoon Commuter</div>
        <h1>
          Built for the downpour.
          <br />
          Worn every day.
        </h1>
      </div>

      {/* 5.9 Hint panel */}
      <div className="hud-hint rv rv-y14" ref={hintRef} style={{ transitionDelay: "495ms" }}>
        <span className="hatch-l" aria-hidden="true" />
        <p>Hover to unmask / click a piece to view</p>
        <p>Scroll ↓</p>
      </div>

      {/* 5.10 Hover tip */}
      <div id="tip" className={tip.on ? "on" : ""} style={{ left: `${tip.x}px`, top: `${tip.y}px` }}>
        <div className="tip-name">{tip.name}</div>
        <div className="tip-sub">
          CLICK TO VIEW <span>[SPECS]</span>
        </div>
      </div>

      {/* 5.10 Spec card */}
      <div id="spec" className={spec ? "on" : ""} style={spec?.style} role="dialog" aria-label={spec?.piece.name || "Specs"}>
        {spec && (
          <>
            <div className="spec-head">
              <div className="spec-title">
                <i aria-hidden="true" />
                {spec.piece.name}
              </div>
              <button type="button" className="spec-close" aria-label="Close specs" onClick={() => setSpec(null)}>
                ×
              </button>
            </div>
            <ul>
              {spec.piece.specs.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </>
        )}
      </div>

      {/* 7. Opening slice-glitch loader */}
      {showLoader && (
        <div id="ld" ref={loaderRef} aria-hidden="true">
          <div className="ld-strips">
            {STRIP_DELAYS.map((delay, i) => (
              <div
                key={i}
                className={`ld-strip ${i % 2 === 0 ? "even" : "odd"}`}
                style={{ transitionDelay: `${delay}ms` }}
              />
            ))}
          </div>
          <div className="ld-word">
            {["M", "O", "N", "S"].map((ch, i) => (
              <span
                key={i}
                className={`ld-ch ${i === 0 ? "ghost-host" : ""}`}
                data-ch={ch}
                style={{ animationDelay: `${40 + i * 70}ms` }}
              >
                {ch}
              </span>
            ))}
          </div>
          <div className="ld-bar" ref={barRef} />
        </div>
      )}
    </div>
  );
}
