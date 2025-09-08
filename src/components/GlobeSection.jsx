import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * GlobeSection v8 — ensures globe is always visible initially
 * - Camera FOV and distance adjusted to guarantee globe fits viewport
 * - Globe constant #8A2BE2, centered
 * - Initial text front‑center, visible, static before scroll
 * - Ring text straight, white, tall, not mirrored
 * - Drag Y‑axis only (after ring appears)
 */

export default function GlobeSection({
  sectionId = "globe-section",
  initialTop = "Imagine",
  initialBottom = "A World",
  ringText = "That's the World ",
  scrollDistancePx = 2000,
  phaseASpin = Math.PI * 0.5,
  globeRadius = 1.2,
  ringRadius = 1.38,
  ringBandHeight = 0.3,
  ringTextRepeat = 3,
  ringSpinSpeed = 0.5,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  const rendererRef = useRef(null);
  const cameraRef = useRef(null);
  const sceneRef = useRef(null);

  const rootGroupRef = useRef(null);
  const globeRef = useRef(null);
  const textSphereRef = useRef(null);
  const textSphereMatRef = useRef(null);
  const ringGroupRef = useRef(null);
  const ringBandRef = useRef(null);
  const ringMatRef = useRef(null);

  const dragEnabledRef = useRef(false);
  const isDraggingRef = useRef(false);
  const dragOriginXRef = useRef(0);
  const dragBaseYRef = useRef(0);
  const dragRotYRef = useRef(0);
  const scrollRotYRef = useRef(0);
  const ringSpinRef = useRef(0);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    rendererRef.current = renderer;

    // Scene & Camera
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#ffffff");
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100); // slightly wider FOV
    camera.position.set(0, 0, 6); // moved further so globe is always visible
    cameraRef.current = camera;

    // Root group
    const root = new THREE.Group();
    scene.add(root);
    rootGroupRef.current = root;

    // Globe
    const globeGeo = new THREE.SphereGeometry(globeRadius, 192, 192);
    const globeMat = new THREE.MeshBasicMaterial({ color: "#8A2BE2" });
    const globe = new THREE.Mesh(globeGeo, globeMat);
    globeRef.current = globe;
    root.add(globe);

    // Initial text
    const labelTexture = buildTwoLineCenteredTexture({ width: 2048, height: 1024, top: initialTop, bottom: initialBottom, color: "#ffffff" });
    const textMat = new THREE.MeshBasicMaterial({ map: labelTexture, transparent: true, opacity: 1, depthWrite: false });
    textSphereMatRef.current = textMat;
    const textSphere = new THREE.Mesh(new THREE.SphereGeometry(globeRadius * 1.002, 192, 192), textMat);
    textSphere.rotation.y = -Math.PI / 2; // keep text front‑center
    textSphereRef.current = textSphere;
    root.add(textSphere);

    // Ring
    const ringGroup = new THREE.Group();
    ringGroup.visible = false;
    ringGroupRef.current = ringGroup;
    root.add(ringGroup);

    const cylGeo = new THREE.CylinderGeometry(ringRadius, ringRadius, ringBandHeight, 720, 1, true);
    const { texture: ringTex } = buildRingTextTexture({ text: ringText, repeat: ringTextRepeat, color: "#ffffff" });
    ringTex.wrapS = THREE.RepeatWrapping;
    ringTex.wrapT = THREE.ClampToEdgeWrapping;

    const ringMat = new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, opacity: 0, side: THREE.FrontSide, depthWrite: false });
    ringMatRef.current = ringMat;

    const band = new THREE.Mesh(cylGeo, ringMat);
    band.rotation.y = Math.PI / 2; // seam moved offscreen
    ringBandRef.current = band;
    ringGroup.add(band);

    // Resize
    const resize = () => {
      const cw = container.clientWidth, ch = container.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setSize(cw, ch, false); renderer.setPixelRatio(dpr);
      camera.aspect = cw / ch; camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize);

    // Scroll phases
    const PHASE_A_END = 0.45;
    const CROSS_END = 0.60;

    const st = ScrollTrigger.create({
      trigger: `#${sectionId}`,
      start: "top top",
      end: `+=${scrollDistancePx}`,
      pin: true,
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        const scrollY = p <= PHASE_A_END
          ? THREE.MathUtils.lerp(0, phaseASpin, p / PHASE_A_END)
          : THREE.MathUtils.lerp(phaseASpin, phaseASpin + Math.PI * 0.25, (p - PHASE_A_END) / (1 - PHASE_A_END));
        scrollRotYRef.current = scrollY;

        if (p < PHASE_A_END) {
          textMat.opacity = 1.0; ringGroup.visible = false; dragEnabledRef.current = false;
        } else if (p >= PHASE_A_END && p <= CROSS_END) {
          const t = (p - PHASE_A_END) / (CROSS_END - PHASE_A_END);
          textMat.opacity = 1 - t; ringGroup.visible = true; ringMat.opacity = t; dragEnabledRef.current = false;
        } else {
          textMat.opacity = 0; ringGroup.visible = true; ringMat.opacity = 1; dragEnabledRef.current = true;
        }
      },
    });

    // Drag Y only
    const onPointerDown = (e) => {
      if (!dragEnabledRef.current) return;
      isDraggingRef.current = true;
      dragOriginXRef.current = e.clientX;
      dragBaseYRef.current = dragRotYRef.current;
      canvas.style.cursor = "grabbing";
      e.preventDefault();
    };
    const onPointerMove = (e) => {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - dragOriginXRef.current;
      const speed = 0.01;
      dragRotYRef.current = dragBaseYRef.current + dx * speed;
    };
    const onPointerUp = () => { isDraggingRef.current = false; canvas.style.cursor = dragEnabledRef.current ? "grab" : "default"; };

    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    canvas.style.cursor = "default";

    // Loop
    const clock = new THREE.Clock();
    let raf = 0;
    const loop = () => {
      const dt = Math.min(clock.getDelta(), 0.033);
      ringSpinRef.current += ringSpinSpeed * dt;
      if (ringGroupRef.current) {
        ringGroupRef.current.rotation.y = ringSpinRef.current;
      }
      const totalY = scrollRotYRef.current + dragRotYRef.current;
      root.rotation.set(0, totalY, 0);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      st && st.kill();
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      renderer.dispose();
      globeGeo.dispose(); globeMat.dispose();
      textSphereRef.current?.geometry.dispose(); textSphereMatRef.current?.map.dispose(); textSphereMatRef.current?.dispose();
      cylGeo.dispose(); ringMat.map.dispose(); ringMat.dispose();
    };
  }, [initialTop, initialBottom, ringText, globeRadius, ringRadius, ringBandHeight, ringTextRepeat, ringSpinSpeed, scrollDistancePx, phaseASpin, sectionId]);

  return (
    <section id={sectionId} className="relative w-full min-h-screen bg-white text-black">
      <div ref={containerRef} className="sticky top-0 h-screen w-full overflow-hidden flex items-center justify-center">
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>
      <div className="h-[15vh]" />
    </section>
  );
}

// Helpers
function buildTwoLineCenteredTexture({ width = 2048, height = 1024, top = "Imagine", bottom = "A World", color = "#ffffff" }) {
  const c = document.createElement("canvas"); c.width = width; c.height = height;
  const ctx = c.getContext("2d"); ctx.clearRect(0, 0, width, height);

  const maxWidth = width * 0.72;
  let sizeBottom = Math.round(height * 0.22);
  ctx.font = `800 ${sizeBottom}px Inter, ui-sans-serif, system-ui`;
  while (ctx.measureText(bottom).width > maxWidth && sizeBottom > 12) {
    sizeBottom -= 2; ctx.font = `800 ${sizeBottom}px Inter, ui-sans-serif, system-ui`;
  }
  let sizeTop = Math.round(sizeBottom * 0.95);
  ctx.font = `800 ${sizeTop}px Inter, ui-sans-serif, system-ui`;
  while (ctx.measureText(top).width > maxWidth && sizeTop > 12) {
    sizeTop -= 2; ctx.font = `800 ${sizeTop}px Inter, ui-sans-serif, system-ui`;
  }

  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = color;
  const centerY = height / 2;
  const lineGap = Math.round(sizeBottom * 0.55);
  ctx.font = `800 ${sizeTop}px Inter, ui-sans-serif, system-ui`;
  ctx.fillText(top, width / 2, centerY - lineGap / 2);
  ctx.font = `800 ${sizeBottom}px Inter, ui-sans-serif, system-ui`;
  ctx.fillText(bottom, width / 2, centerY + lineGap / 2);

  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return tex;
}

function buildRingTextTexture({ text = "", repeat = 3, color = "#ffffff" }) {
  const unitW = 1300, unitH = 640;
  const c = document.createElement("canvas"); c.width = unitW * repeat; c.height = unitH;
  const ctx = c.getContext("2d"); ctx.clearRect(0, 0, c.width, c.height);

  const fontSize = Math.round(unitH * 0.74);
  ctx.font = `800 ${fontSize}px Inter, ui-sans-serif, system-ui`;
  ctx.fillStyle = color; ctx.textAlign = "left"; ctx.textBaseline = "middle";

  const content = text.endsWith(" ") ? text : text + " ";
  let x = 0; const pad = Math.round(fontSize * 1.2);
  for (let i = 0; i < repeat; i++) {
    ctx.fillText(content, x, unitH / 2);
    x += ctx.measureText(content).width + pad;
  }

  const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8; return { texture };
}
