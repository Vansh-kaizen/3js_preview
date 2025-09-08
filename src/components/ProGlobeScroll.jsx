// src/components/ProGlobeScroll.jsx
import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function ProGlobeScroll() {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const frameRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

 
    const BG = 0x0b0b10;
    const globeRadius = 1.6;
    const initialCameraZ = 6.2; 
    const semicircleY = 1.1; // where semicircle sits in top section
    const ringGap = 0.08; // very small gap so text appears almost touching the globe
    const maxPieces = 20;
    const minPieces = 5;
    const particleCount = 240;
    const particleSize = 0.06; // big enough to see
    const particleSpread = globeRadius * 1.8;

    /** -----------------------
     *  Basic Three setup
     *  ----------------------- */
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(BG);

    const width = window.innerWidth;
    const height = window.innerHeight;
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 0.12, initialCameraZ);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    rendererRef.current = renderer;

    // Make a DOM mount element fixed on the viewport so we can pin it with ScrollTrigger
    const mount = document.createElement("div");
    mount.style.position = "fixed";
    mount.style.top = "0";
    mount.style.left = "0";
    mount.style.width = "100vw";
    mount.style.height = "100vh";
    mount.style.pointerEvents = "auto";
    mount.appendChild(renderer.domElement);
    canvasRef.current = mount;
    containerRef.current.appendChild(mount);

    // Lighting - production-friendly
    const ambient = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambient);
    const key = new THREE.DirectionalLight(0xffffff, 0.9);
    key.position.set(4, 8, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    scene.add(key);
    const fill = new THREE.PointLight(0xffffff, 0.18);
    fill.position.set(-6, -3, 5);
    scene.add(fill);

    /** -----------------------
     *  Globe
     *  ----------------------- */
    const globeGeo = new THREE.SphereGeometry(globeRadius, 64, 64);
    const globeMat = new THREE.MeshStandardMaterial({
      color: 0xf1f1f1,
      roughness: 0.45,
      metalness: 0.05,
      envMapIntensity: 0.6
    });
    const globe = new THREE.Mesh(globeGeo, globeMat);
    globe.castShadow = true;
    globe.receiveShadow = true;
    globe.position.set(0, -0.08, 0); // final globe sits slightly lower; we will animate it in
    globe.scale.set(0.8, 0.8, 0.8); // start slightly smaller for smooth morph
    scene.add(globe);

    /** -----------------------
     *  Flat ring text (close to globe)
     *  ----------------------- */
    const ringGroup = new THREE.Group();
    scene.add(ringGroup);

    const textMat = new THREE.MeshStandardMaterial({
      color: 0x2a79ff,
      metalness: 0.35,
      roughness: 0.25,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0 // fade in later
    });

    // We'll compute the number of pieces from a sample geometry once font is loaded
    const fontLoader = new FontLoader();

    fontLoader.load(
      "https://threejs.org/examples/fonts/helvetiker_regular.typeface.json",
      (font) => {
        const sample = font.generateShapes("Kaizen Que", 0.32, 12);
        const sampleGeo = new THREE.ShapeGeometry(sample);
        sampleGeo.computeBoundingBox();
        const sampleWidth = sampleGeo.boundingBox ? (sampleGeo.boundingBox.max.x - sampleGeo.boundingBox.min.x) : 0.9;

        const ringRadius = globeRadius + ringGap;
        const circumference = 2 * Math.PI * ringRadius;
        const estimate = Math.floor(circumference / (sampleWidth * 1.04));
        const pieces = Math.max(minPieces, Math.min(maxPieces, estimate || 8));

        // Build repeated flat text using shared geometry approach
        for (let i = 0; i < pieces; i++) {
          const shapes = font.generateShapes("Kaizen Que", 0.32, 12);
          const geo = new THREE.ShapeGeometry(shapes);
          geo.computeBoundingBox();
          const bbox = geo.boundingBox;
          const xOffset = - (bbox.max.x + bbox.min.x) / 2;
          const yOffset = - (bbox.max.y + bbox.min.y) / 2;
          geo.translate(xOffset, yOffset, 0);

          const mesh = new THREE.Mesh(geo, textMat);
          mesh.castShadow = true;
          mesh.receiveShadow = false;

          const angle = (i / pieces) * Math.PI * 2;
          const x = Math.cos(angle) * ringRadius;
          const z = Math.sin(angle) * ringRadius;
          mesh.position.set(x, 0.02, z);

          // face outward
          mesh.lookAt(new THREE.Vector3(0, 0.02, 0));
          mesh.rotateY(Math.PI);
          // small extra outward padding so text reads as "touching" the globe
          const out = new THREE.Vector3(x, 0.02, z).sub(new THREE.Vector3(0, 0.02, 0)).normalize();
          mesh.position.add(out.multiplyScalar(0.015));

          ringGroup.add(mesh);
        }
      },
      undefined,
      (err) => {
        console.error("font load error", err);
      }
    );

    /** -----------------------
     *  Semicircle + particle "evaporate"
     *  ----------------------- */
    const semicircleGroup = new THREE.Group();
    semicircleGroup.position.set(0, semicircleY, 0);
    scene.add(semicircleGroup);

    const semiRadius = globeRadius * 1.15;
    const semiGeo = new THREE.RingGeometry(semiRadius - 0.08, semiRadius + 0.02, 64, 1, Math.PI * -0.25, Math.PI * 1.5);
    // RingGeometry can look thin; use mesh with slight thickness effect by material
    const semiMat = new THREE.MeshStandardMaterial({
      color: 0x2a79ff,
      metalness: 0.15,
      roughness: 0.3,
      transparent: true,
      opacity: 1
    });
    const semicircle = new THREE.Mesh(semiGeo, semiMat);
    // rotate so ring appears vertical-ish like a crescent; tilt right slightly
    semicircle.rotation.x = -Math.PI / 2;
    semicircle.rotation.z = THREE.MathUtils.degToRad(22);
    semicircle.castShadow = false;
    semicircle.receiveShadow = false;
    semicircleGroup.add(semicircle);

    // Points system for evaporating particles - easily visible and performant
    const particlePositions = new Float32Array(particleCount * 3);
    const particleVel = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      // distribute along an arc region near the semicircle
      const a = (Math.random() * Math.PI) - Math.PI / 2;
      const r = semiRadius * (0.92 + Math.random() * 0.16);
      const x = Math.cos(a) * r;
      const y = semicircleY + (0.02 + Math.random() * 0.06);
      const z = Math.sin(a) * r;
      particlePositions[i * 3 + 0] = x;
      particlePositions[i * 3 + 1] = y;
      particlePositions[i * 3 + 2] = z;

      // small random initial velocity
      particleVel[i * 3 + 0] = (Math.random() - 0.5) * 0.002;
      particleVel[i * 3 + 1] = 0.001 + Math.random() * 0.003;
      particleVel[i * 3 + 2] = (Math.random() - 0.5) * 0.002;
    }
    const particlesGeo = new THREE.BufferGeometry();
    particlesGeo.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
    particlesGeo.setAttribute("vel", new THREE.BufferAttribute(particleVel, 3));

    const particlesMat = new THREE.PointsMaterial({
      size: particleSize,
      sizeAttenuation: true,
      color: 0x2a79ff,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const particles = new THREE.Points(particlesGeo, particlesMat);
    semicircleGroup.add(particles);

    /** -----------------------
     *  Interaction (drag to rotate globe)
     *  ----------------------- */
    let isDragging = false;
    let prevX = 0;
    let velocity = 0;
    let lastTs = performance.now();
    const getX = (e) => (e.touches ? e.touches[0].clientX : e.clientX);

    const handleDown = (e) => {
      isDragging = true;
      prevX = getX(e);
      velocity = 0;
      lastTs = performance.now();
      e.preventDefault && e.preventDefault();
    };
    const handleMove = (e) => {
      if (!isDragging) return;
      const x = getX(e);
      const dx = x - prevX;
      prevX = x;
      const delta = dx * 0.006;
      globe.rotation.y += delta;
      ringGroup.rotation.y += delta;
      const now = performance.now();
      const dt = Math.max(1, now - lastTs);
      velocity = delta / (dt / 16.6667);
      lastTs = now;
    };
    const handleUp = () => { isDragging = false; };

    renderer.domElement.addEventListener("mousedown", handleDown);
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    renderer.domElement.addEventListener("touchstart", handleDown, { passive: false });
    window.addEventListener("touchmove", handleMove, { passive: false });
    window.addEventListener("touchend", handleUp);

    // nice cursor
    renderer.domElement.addEventListener("pointerover", () => (renderer.domElement.style.cursor = "grab"));
    renderer.domElement.addEventListener("pointerdown", () => (renderer.domElement.style.cursor = "grabbing"));
    renderer.domElement.addEventListener("pointerup", () => (renderer.domElement.style.cursor = "grab"));

    /** -----------------------
     *  GSAP Scroll timeline (pin the canvas during the transition)
     *  ----------------------- */
    // We'll pin the fixed canvas and map one viewport's worth of scroll to the transition.
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: containerRef.current,
        start: "top top",
        end: "bottom top",
        scrub: 0.6,
        pin: mount, // pin the canvas element (fixed container)
        anticipatePin: 1,
      }
    });

    // timeline keyframes:
    // 1) semicircle rotates & moves inwards
    tl.to(semicircleGroup.rotation, { y: "+=" + (Math.PI * 1.0), duration: 1.2, ease: "power2.inOut" }, 0);
    tl.to(semicircleGroup.position, { y: "-=0.7", x: "+=0.18", duration: 1.2, ease: "power2.inOut" }, 0);

    // 2) particles are "pulled" towards the globe (we animate a numeric value and read it in render loop)
    const particleState = { t: 0 };
    tl.to(particleState, { t: 1, duration: 1.2, ease: "power2.inOut" }, 0.05);

    // 3) fade semicircle and particles out while globe fades/scale in
    tl.to([semicircle.material, particles.material], { opacity: 0, duration: 0.7, ease: "power1.out" }, 0.8);
    tl.to(globe.scale, { x: 1, y: 1, z: 1, duration: 0.9, ease: "power1.out" }, 0.8);
    tl.to(globe.material, { opacity: 1, duration: 0.9, ease: "power1.out" }, 0.8);
    // finally fade in ring text once font created
    tl.to({}, { duration: 0.01, onComplete: () => {
      ringGroup.children.forEach((c, idx) => {
        if (c.material) gsap.to(c.material, { opacity: 1, duration: 0.6, delay: idx * 0.02 });
      });
    }}, 0.9);

    /** -----------------------
     *  Render loop and particle pulling logic (production tuned)
     *  ----------------------- */
    const posAttr = particlesGeo.getAttribute("position");
    const velAttr = particlesGeo.getAttribute("vel");

    // keep a copy of initial base positions to interpolate from
    const basePos = new Float32Array(posAttr.array);

    const render = () => {
      frameRef.current = requestAnimationFrame(render);

      // animate particles: small float + when particleState.t grows, pull them to globe
      const tNow = performance.now() * 0.001;

      for (let i = 0; i < particleCount; i++) {
        const ix = i * 3;
        let bx = basePos[ix + 0];
        let by = basePos[ix + 1];
        let bz = basePos[ix + 2];

        // small procedural drift
        const driftX = Math.sin(tNow * 1.6 + i) * 0.01;
        const driftY = Math.cos(tNow * 0.9 + i) * 0.006;
        const driftZ = Math.cos(tNow * 1.3 + i) * 0.01;

        let nx = bx + driftX;
        let ny = by + Math.abs(driftY);
        let nz = bz + driftZ;

        // when timeline pulls, interpolate positions toward globe surface
        const pull = particleState.t;
        if (pull > 0) {
          // compute globe target (small offset so particles land near surface)
          const target = new THREE.Vector3().copy(globe.position).add(new THREE.Vector3(0, 0.06, 0));
          nx = THREE.MathUtils.lerp(nx, target.x + (Math.random() - 0.5) * 0.06, pull);
          ny = THREE.MathUtils.lerp(ny, target.y + Math.random() * 0.06, pull);
          nz = THREE.MathUtils.lerp(nz, target.z + (Math.random() - 0.5) * 0.06, pull);
        }

        posAttr.array[ix + 0] = nx;
        posAttr.array[ix + 1] = ny;
        posAttr.array[ix + 2] = nz;
      }
      posAttr.needsUpdate = true;

      // inertial rotation for globe/ring when not dragging
      if (!isDragging) {
        if (Math.abs(velocity) > 0.00001) {
          globe.rotation.y += velocity;
          ringGroup.rotation.y += velocity;
          velocity *= 0.96;
        } else {
          globe.rotation.y += 0.0035;
          ringGroup.rotation.y += 0.0035;
        }
      }

      renderer.render(scene, camera);
    };
    render();

    /** -----------------------
     *  Resize handling
     *  ----------------------- */
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    /** -----------------------
     *  Cleanup on unmount
     *  ----------------------- */
    return () => {
      // cancel rAF
      if (frameRef.current) cancelAnimationFrame(frameRef.current);

      // remove listeners
      renderer.domElement.removeEventListener("mousedown", handleDown);
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
      renderer.domElement.removeEventListener("touchstart", handleDown);
      window.removeEventListener("touchmove", handleMove);
      window.removeEventListener("touchend", handleUp);
      window.removeEventListener("resize", onResize);

      // dispose three objects (conservative)
      try {
        if (mount && mount.parentNode) mount.parentNode.removeChild(mount);
      } catch (err) {
        // ignore
      }
      renderer.dispose();
      ScrollTrigger.getAll().forEach(st => st.kill());
      tl.kill();
    };
  }, []);

  /**
   * Layout: we use a tall container so there is scroll space.
   * The canvas is pinned via ScrollTrigger. No external CSS required.
   */
  return (
    <div ref={containerRef} style={{ width: "100%", height: "200vh", overflow: "auto" }}>
      <div style={{ height: "100vh" }} />
      <div style={{ height: "100vh" }} />
    </div>
  );
}
