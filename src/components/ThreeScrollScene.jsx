// src/components/ThreeScrollScene.jsx
import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function ThreeScrollScene() {
  const containerRef = useRef(null);
  const mountRef = useRef(null);
  const rendererRef = useRef(null);
  const frameRef = useRef(null);

  useEffect(() => {
    if (!mountRef.current) return;

    // ---- Basic three setup ----
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0b10);

    const width = mountRef.current.clientWidth || window.innerWidth;
    const height = mountRef.current.clientHeight || window.innerHeight;

    // Camera: place slightly higher so globe appears vertically centered visually.
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 0.9, 8); // adjust Y to center globe visually

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(window.devicePixelRatio || 1);
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mountRef.current.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    rendererRef.current = renderer;

    // Lights
    scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    const hemi = new THREE.HemisphereLight(0xffffee, 0x222233, 0.6);
    scene.add(hemi);
    const dir = new THREE.DirectionalLight(0xffffff, 0.9);
    dir.position.set(6, 10, 6);
    dir.castShadow = true;
    scene.add(dir);
    const backLight = new THREE.PointLight(0xffffff, 0.25);
    backLight.position.set(-8, -6, 6);
    scene.add(backLight);

    // ---- Geometry values ----
    const globeRadius = 1.6;
    const globeSegments = 64;

    // --- Globe (initially hidden for the top semicircle section) ---
    const globeGeo = new THREE.SphereGeometry(globeRadius, globeSegments, globeSegments);
    const globeMat = new THREE.MeshStandardMaterial({
      color: 0xf1f1f1,
      roughness: 0.45,
      metalness: 0.05,
      transparent: true,
      opacity: 0 // start invisible — will fade in during transition
    });
    const globeMesh = new THREE.Mesh(globeGeo, globeMat);
    globeMesh.receiveShadow = true;
    globeMesh.castShadow = true;
    scene.add(globeMesh);

    // --- Ring group with flat (2D) text close to globe ---
    const ringGroup = new THREE.Group();
    scene.add(ringGroup);
    // material for flat text
    const textMat = new THREE.MeshStandardMaterial({
      color: 0x2a79ff,
      metalness: 0.35,
      roughness: 0.25,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 1
    });

    // Text parameters tuned to sit very close to globe (small gap)
    const textString = "Kaizen Que";
    const textSize = 0.28; // smaller so we can fit more repeats
    const textDepthGap = 0.06; // not used for flat text but kept for reference
    const ringGap = 0.12; // how far from the globe surface the text sits
    const ringRadius = globeRadius + ringGap; // close to the globe

    // We'll calculate how many repeats to place around the ring to avoid overlaps.
    // A safe approach: approximate one text angular width by trial using a temporary geometry.
    const loader = new FontLoader();

    loader.load(
      "https://threejs.org/examples/fonts/helvetiker_regular.typeface.json",
      (font) => {
        // Create one sample ShapeGeometry to estimate width (X size)
        const sampleShapes = font.generateShapes(textString, textSize, 12);
        const sampleGeo = new THREE.ShapeGeometry(sampleShapes);
        sampleGeo.computeBoundingBox();
        const sampleBbox = sampleGeo.boundingBox;
        const sampleWidth = sampleBbox.max.x - sampleBbox.min.x;

        // Circumference = 2 * PI * ringRadius
        const circumference = Math.PI * 2 * ringRadius;
        // Estimate how many pieces fit without overlapping (add small spacing)
        const estimatedCount = Math.floor(circumference / (sampleWidth * 1.05));
        const pieces = Math.max(4, Math.min(24, estimatedCount)); // clamp between 4 and 24

        // Create repeated flat text pieces
        for (let i = 0; i < pieces; i++) {
          const shapes = font.generateShapes(textString, textSize, 12);
          const textGeo = new THREE.ShapeGeometry(shapes);
          textGeo.computeBoundingBox();
          const bbox = textGeo.boundingBox;
          const xOffset = -(bbox.max.x + bbox.min.x) / 2;
          const yOffset = -(bbox.max.y + bbox.min.y) / 2;
          textGeo.translate(xOffset, yOffset, 0);

          const mesh = new THREE.Mesh(textGeo, textMat);
          mesh.castShadow = true;
          mesh.receiveShadow = false;

          // place on circle
          const angle = (i / pieces) * Math.PI * 2;
          const x = Math.cos(angle) * ringRadius;
          const z = Math.sin(angle) * ringRadius;
          mesh.position.set(x, 0.05, z);

          // face outward
          mesh.lookAt(0, 0.05, 0);
          mesh.rotateY(Math.PI);
          // tiny outward offset so it looks like it's touching very close
          const outward = new THREE.Vector3().subVectors(mesh.position, new THREE.Vector3(0, 0.05, 0)).normalize();
          mesh.position.add(outward.multiplyScalar(0.02));

          ringGroup.add(mesh);
        }

        // Initially make ringGroup invisible to allow smooth transition (we'll fade in)
        ringGroup.children.forEach((c) => {
          if (c.material) c.material.opacity = 0;
        });
      },
      undefined,
      (err) => {
        console.error("Font load failed:", err);
      }
    );

    // --- Semicircle (top section) ---
    const semicircleGroup = new THREE.Group();
    scene.add(semicircleGroup);

    const semiRadius = 1.8;
    // CircleGeometry can be limited by thetaLength to make a semicircle
    const semiGeo = new THREE.CircleGeometry(semiRadius, 64, Math.PI * 0.5, Math.PI); // start at 90deg, length=180deg
    // Material with slight emissive look
    const semiMat = new THREE.MeshStandardMaterial({
      color: 0x2a79ff,
      metalness: 0.2,
      roughness: 0.35,
      transparent: true,
      opacity: 1
    });
    // Flip so normal faces camera: rotate the circle around X because CircleGeometry faces +Z
    const semicircleMesh = new THREE.Mesh(semiGeo, semiMat);
    semicircleMesh.rotation.x = -Math.PI / 2; // lay flat horizontally (we'll tilt it)
    semicircleMesh.position.set(0, 0.2, 0); // slight lift
    semicircleMesh.rotateZ(THREE.MathUtils.degToRad(20)); // small tilt to the right like moon
    semicircleGroup.add(semicircleMesh);

    // --- Particle system that "evaporates" from the semicircle ---
    const particleCount = 180;
    const particlesGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const initialOffsets = new Float32Array(particleCount); // store random offsets used for behavior
    const particleBaseRadius = semiRadius * 0.9;

    for (let i = 0; i < particleCount; i++) {
      // generate points distributed around the semicircle edge/randomly inside
      const t = Math.random() * Math.PI; // angle along semicircle
      const r = particleBaseRadius * (0.85 + Math.random() * 0.25);
      const x = Math.cos(t - Math.PI / 2) * r;
      const y = 0.28 + Math.random() * 0.08;
      const z = Math.sin(t - Math.PI / 2) * r;
      positions[i * 3 + 0] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      initialOffsets[i] = Math.random();
    }
    particlesGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particlesGeo.setAttribute("aOffset", new THREE.BufferAttribute(initialOffsets, 1));

    const particlesMat = new THREE.PointsMaterial({
      size: 0.04,
      color: 0x2a79ff,
      transparent: true,
      opacity: 1,
    });
    const particles = new THREE.Points(particlesGeo, particlesMat);
    semicircleGroup.add(particles);

    // Particle behavior control (we will animate this variable with gsap during scroll)
    const particleState = { push: 0 }; // 0 = normal evaporate, 1 = carried toward globe

    // Position groups such that semicircle appears in top section visually:
    // We place the semicircle higher in world space so when the page sits on first section
    // the semicircle sits centered in view; globe sits slightly below (it will be centered for second section)
    semicircleGroup.position.set(0, 0.9, 0); // top section center-ish
    globeMesh.position.set(0, -0.1, 0); // globe slightly lower — visually will look centered in second section

    // Make globe small initially (it will scale up during transition)
    globeMesh.scale.set(0.8, 0.8, 0.8);

    // ----- Interaction: drag to rotate globe/ring -----
    let isDragging = false;
    let prevX = 0;
    let velocity = 0;
    let lastTime = 0;
    const getX = (e) => (e.touches ? e.touches[0].clientX : e.clientX);

    const down = (e) => {
      isDragging = true;
      prevX = getX(e);
      velocity = 0;
      lastTime = performance.now();
      e.preventDefault && e.preventDefault();
    };
    const move = (e) => {
      if (!isDragging) return;
      const x = getX(e);
      const dx = x - prevX;
      prevX = x;
      const delta = dx * 0.006;
      globeMesh.rotation.y += delta;
      ringGroup.rotation.y += delta;
      const now = performance.now();
      const dt = Math.max(1, now - lastTime);
      velocity = delta / (dt / 16.6667);
      lastTime = now;
    };
    const up = () => {
      isDragging = false;
    };

    renderer.domElement.addEventListener("mousedown", down);
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    renderer.domElement.addEventListener("touchstart", down, { passive: false });
    window.addEventListener("touchmove", move, { passive: false });
    window.addEventListener("touchend", up);

    // cursor hints
    renderer.domElement.addEventListener("pointerover", () => (renderer.domElement.style.cursor = "grab"));
    renderer.domElement.addEventListener("pointerdown", () => (renderer.domElement.style.cursor = "grabbing"));
    renderer.domElement.addEventListener("pointerup", () => (renderer.domElement.style.cursor = "grab"));

    // ---- GSAP ScrollTrigger timeline ----
    // We'll map page scroll to a timeline that:
    // 1) Causes semicircle to rotate to the right and move, carrying particles (particleState.push -> 1)
    // 2) fades semicircle out while scaling/fading in the globe and its ring text
    // We set scrub:true so the animation follows the scroll position (smooth).

    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: containerRef.current,
        start: "top top",
        end: "bottom top",
        scrub: 0.6,
        pin: false,
      },
    });

    // Step A: rotate semicircle around Y and translate a bit to look like it's circling
    timeline.to(semicircleGroup.rotation, {
      y: "+=" + Math.PI * 1.1, // rotate ~198°
      duration: 1,
      ease: "power1.inOut",
    }, 0);

    // Move semicircle downward toward globe and rotate X slightly (so it "orbits" into globe).
    timeline.to(semicircleGroup.position, {
      y: "+=-0.6",
      x: "+=0.2",
      duration: 1,
      ease: "power2.inOut",
    }, 0);

    // Step B: start carrying particles inwards by animating particleState.push 0->1
    timeline.to(particleState, {
      push: 1,
      duration: 1,
      ease: "power1.out",
      onUpdate: () => {
        // no-op; animate loop reads particleState.push
      }
    }, 0.1);

    // Step C: fade semicircle out & fade globe & ring in (and scale globe up slightly)
    timeline.to(semicircleMesh.material, {
      opacity: 0,
      duration: 0.8,
      ease: "power1.out",
    }, 0.9);
    timeline.to(particles.material, {
      opacity: 0,
      duration: 0.8,
      ease: "power1.out",
    }, 0.9);

    timeline.to(globeMat, {
      opacity: 1,
      duration: 0.9,
      ease: "power1.out",
    }, 0.9);

    // scale globe to final size and bring ring text children opacity to 1
    timeline.to(globeMesh.scale, {
      x: 1, y: 1, z: 1, duration: 0.9, ease: "power1.out"
    }, 0.9);

    // fade in ring text pieces (if they exist)
    timeline.to({}, {
      duration: 0.01,
      onComplete: () => {
        // we stagger fade in of text children
        ringGroup.children.forEach((child, idx) => {
          if (child.material) {
            gsap.to(child.material, { opacity: 1, duration: 0.6, delay: idx * 0.02, ease: "power1.out" });
          }
        });
      }
    }, 0.95);

    // ---- Animation loop ----
    const posAttr = particlesGeo.getAttribute("position");
    const basePositions = new Float32Array(posAttr.array); // keep initial particle positions

    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);

      // Particles "evaporate" — we tween their positions every frame:
      for (let i = 0; i < particleCount; i++) {
        // base pos
        const ix = i * 3;
        let x0 = basePositions[ix + 0];
        let y0 = basePositions[ix + 1];
        let z0 = basePositions[ix + 2];

        // idle drift: small upward + noise
        const t = performance.now() * 0.001 + i;
        let ox = x0 + Math.sin(t * 1.6 + i) * 0.02;
        let oy = y0 + (Math.sin(t * 0.7 + i) * 0.02) + (Math.random() * 0.002 - 0.001);
        let oz = z0 + Math.cos(t * 1.4 + i) * 0.02;

        // if particleState.push > 0 we move particles toward globe (carried by semicircle)
        if (particleState.push > 0) {
          // world position of semicircleGroup (its transform)
          const worldPos = new THREE.Vector3().setFromMatrixPosition(semicircleGroup.matrixWorld);
          // direction toward globe center (globeMesh.position)
          const target = new THREE.Vector3().copy(globeMesh.position).add(new THREE.Vector3(0, 0.05, 0));
          // progress factor
          const p = particleState.push;
          // interpolate between semicircle local position and globe center with easing
          ox = THREE.MathUtils.lerp(ox, target.x, p);
          oy = THREE.MathUtils.lerp(oy, target.y, p * 0.9);
          oz = THREE.MathUtils.lerp(oz, target.z, p);
        } else {
          // normal evaporation: move slightly upward as if evaporating
          oy += Math.abs(Math.sin(t * 1.2 + i)) * 0.001;
        }

        posAttr.array[ix + 0] = ox;
        posAttr.array[ix + 1] = oy;
        posAttr.array[ix + 2] = oz;
      }
      posAttr.needsUpdate = true;

      // Idle rotation/inertia if not dragging
      if (!isDragging) {
        if (Math.abs(velocity) > 0.00001) {
          globeMesh.rotation.y += velocity;
          ringGroup.rotation.y += velocity;
          velocity *= 0.96;
        } else {
          globeMesh.rotation.y += 0.0035;
          ringGroup.rotation.y += 0.0035;
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    // ---- Resize handler ----
    const onResize = () => {
      const w = mountRef.current.clientWidth || window.innerWidth;
      const h = mountRef.current.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    // ---- Cleanup ----
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      renderer.domElement.removeEventListener("mousedown", down);
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      renderer.domElement.removeEventListener("touchstart", down);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("touchend", up);
      window.removeEventListener("resize", onResize);

      // dispose Three objects conservatively
      try {
        mountRef.current.removeChild(renderer.domElement);
      } catch (err) {
        // ignore
      }
      renderer.dispose();
      ScrollTrigger.getAll().forEach(st => st.kill());
      gsap.killTweensOf(particleState);
    };
  }, []);

  // Render two stacked sections: top (semicircle) and bottom (globe). The canvas covers the full viewport.
  // We use empty divs with height 100vh each so scrolling exists (ScrollTrigger maps scroll -> timeline).
  return (
    <div ref={containerRef} style={{ width: "100%", height: "200vh", overflow: "auto" }}>
      <div style={{ height: "100vh", position: "relative" }}>
        <div
          ref={mountRef}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            pointerEvents: "auto"
          }}
        />
      </div>

      {/* second section placeholder (so scroll has content). actual scene transforms during scroll */}
      <div style={{ height: "100vh" }} />
    </div>
  );
}
