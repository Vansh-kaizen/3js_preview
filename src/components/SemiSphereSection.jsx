import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import imggg from "../assets/img.jpg";

/**
 * SemiSphereSection.fixed.jsx
 * Full fixed component containing the hemisphere and capsule-style particles.
 * - Capsule-first creation (THREE.CapsuleGeometry -> merged Cylinder+Spheres -> RoundedBox fallback)
 * - Opaque light-lavender particles with semicircular short ends
 * - All other scene code (hemisphere, lights, camera, overlay) preserved
 */

export default function SemiSphereFlatUp({
  width = "100%",
  height = "100vh",
  radius = 3,
  segments = 96,
  debug = false,
  // overlay lines
  line1 = "The Future of Marketing",
  line2 = "Starts Here",
  line1Color = "#0b0b0b",
  line2Color = "#ffffff",
  // hemisphere procedural colors (used as fallback / base)
  hemisphereTopColor = "#f6fbff",
  hemisphereMidColor = "#e3eaf8",
  hemisphereBottomColor = "#c6d3f5",
  // new: optional image texture url (default placeholder path)
}) {
  const mountRef = useRef(null);

  useEffect(() => {
    if (!mountRef.current) return;

    // cleanup previous canvas children (if any)
    while (mountRef.current.firstChild) {
      mountRef.current.removeChild(mountRef.current.firstChild);
    }

    // Scene / Camera / Renderer
    const scene = new THREE.Scene();
    const W = mountRef.current.clientWidth || window.innerWidth;
    const H = mountRef.current.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(45, W / H, 0.01, 1000);
    camera.position.set(0, 0.9 * radius, radius * 2.2);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setClearColor(0x000000, 0);
    mountRef.current.appendChild(renderer.domElement);

    // Lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.38);
    scene.add(ambient);

    const key = new THREE.DirectionalLight(0xffffff, 0.95);
    key.position.set(0.6 * radius, 1.4 * radius, 1.0 * radius);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xbfeeff, 0.28);
    rim.position.set(-1.2 * radius, -0.9 * radius, -1.2 * radius);
    scene.add(rim);

    const fill = new THREE.PointLight(0xffffff, 0.15);
    fill.position.set(radius, radius * 0.4, radius);
    scene.add(fill);

    // Procedural canvas texture (fallback)
    const makeHemisphereCanvasTexture = (size = 2048) => {
      const c = document.createElement("canvas");
      c.width = size;
      c.height = Math.floor(size / 2);
      const ctx = c.getContext("2d");

      const g = ctx.createLinearGradient(0, 0, 0, c.height);
      g.addColorStop(0, hemisphereTopColor);
      g.addColorStop(0.6, hemisphereMidColor);
      g.addColorStop(1, hemisphereBottomColor);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, c.width, c.height);

      const cx = c.width * 0.55;
      const cy = c.height * 0.34;
      const rg = ctx.createRadialGradient(cx, cy, 10, cx, cy, c.width * 0.6);
      rg.addColorStop(0, "rgba(255,255,255,0.65)");
      rg.addColorStop(0.12, "rgba(255,255,255,0.25)");
      rg.addColorStop(0.28, "rgba(200,220,255,0.08)");
      rg.addColorStop(1, "rgba(255,255,255,0.0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, c.width, c.height);

      const vg = ctx.createRadialGradient(cx, cy, c.width * 0.2, cx, cy, c.width);
      vg.addColorStop(0, "rgba(255,255,255,0)");
      vg.addColorStop(1, "rgba(10,14,28,0.03)");
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, c.width, c.height);

      ctx.beginPath();
      ctx.fillStyle = "rgba(160,185,255,0.12)";
      ctx.ellipse(c.width * 0.16, c.height * 0.85, c.width * 0.12, c.height * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();

      const canvasTex = new THREE.CanvasTexture(c);
      canvasTex.encoding = THREE.sRGBEncoding;
      canvasTex.needsUpdate = true;

      return { canvasTex, dispose: () => canvasTex.dispose() };
    };

    const { canvasTex } = makeHemisphereCanvasTexture(2048);

    // Hemisphere
    const sphereGeom = new THREE.SphereGeometry(
      radius,
      segments,
      segments,
      0,
      Math.PI * 2,
      Math.PI / 2,
      Math.PI / 2
    );

    const hemiMat = new THREE.MeshStandardMaterial({
      map: canvasTex,
      roughness: 0.36,
      metalness: 0,
      side: THREE.FrontSide,
    });
    hemiMat.color = new THREE.Color(0xffffff);
    hemiMat.needsUpdate = true;

    const hemisphere = new THREE.Mesh(sphereGeom, hemiMat);
    hemisphere.rotation.set(-0.06, 0, 0.12);
    hemisphere.position.y = 0.0;
    scene.add(hemisphere);

    // Shadow
    const makeShadowTex = (size = 1024) => {
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      const ctx = c.getContext("2d");
      const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.02, size / 2, size / 2, size / 2);
      g.addColorStop(0, "rgba(0,0,0,0.45)");
      g.addColorStop(0.25, "rgba(0,0,0,0.25)");
      g.addColorStop(0.6, "rgba(0,0,0,0.08)");
      g.addColorStop(1, "rgba(0,0,0,0.0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      const tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    };

    const shadowTex = makeShadowTex(1024);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.95,
    });

    const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.6, radius * 1.3), shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = -radius * 0.55;
    shadowMesh.renderOrder = 1;
    scene.add(shadowMesh);

    if (debug) {
      const axes = new THREE.AxesHelper(radius * 1.2);
      scene.add(axes);
      const wire = new THREE.Mesh(sphereGeom, new THREE.MeshBasicMaterial({ color: 0x00ff00, wireframe: true }));
      scene.add(wire);
    }

    // Attempt to load image texture (if imggg is provided)
    let loadedImageTex = null;
    if (imggg) {
      const loader = new THREE.TextureLoader();
      loader.load(
        imggg,
        (tex) => {
          tex.encoding = THREE.sRGBEncoding;
          tex.anisotropy = renderer.capabilities.getMaxAnisotropy
            ? renderer.capabilities.getMaxAnisotropy()
            : 1;
          tex.needsUpdate = true;
          const prevMap = hemiMat.map;
          hemiMat.map = tex;
          hemiMat.needsUpdate = true;
          loadedImageTex = tex;
          if (prevMap && prevMap.dispose) prevMap.dispose();
        },
        undefined,
        () => {
          // keep canvasTex
        }
      );
    }

    // Frame camera
    hemisphere.updateWorldMatrix(true, false);
    const bbox = new THREE.Box3().setFromObject(hemisphere);
    const sizeVec = bbox.getSize(new THREE.Vector3());
    const center = bbox.getCenter(new THREE.Vector3());
    const maxDim = Math.max(sizeVec.x, sizeVec.y, sizeVec.z);
    const fov = (camera.fov * Math.PI) / 180;
    const distance = Math.abs(maxDim / (2 * Math.tan(fov / 2))) * 1.45;
    camera.position.set(center.x, center.y + radius * 0.25, center.z + distance);
    camera.lookAt(center);
    camera.near = Math.max(0.01, distance * 0.001);
    camera.updateProjectionMatrix();

    // ---------------------------
    // Particle system (capsule-style)
    // ---------------------------
    const particleGroup = new THREE.Group();
    hemisphere.add(particleGroup);

    const particles = [];
    const PARTICLE_COUNT = 36;

    // outer reference so cleanup can access
    let particleGeom = null;

    const lavenderHex = 0xe6e6fa;
    const particleMatProto = new THREE.MeshStandardMaterial({
      color: lavenderHex,
      emissive: lavenderHex,
      emissiveIntensity: 0.28,
      roughness: 0.42,
      metalness: 0.0,
      transparent: false,
      depthWrite: true,
      side: THREE.FrontSide,
    });

    // spawn helper
    const spawnParticle = (p) => {
      const phi = Math.random() * Math.PI * 2;
      const theta = Math.PI / 2;
      const sinT = Math.sin(theta);
      const x = radius * sinT * Math.cos(phi);
      const y = radius * Math.cos(theta);
      const z = radius * sinT * Math.sin(phi);

      const inset = 0.94 + Math.random() * 0.03;
      const startPos = new THREE.Vector3(x * inset, y + (0.02 * radius) + (Math.random() * 0.02 * radius), z * inset);

      const outward = new THREE.Vector3(x, 0, z).normalize();
      const upBias = new THREE.Vector3(0, 1.15 + Math.random() * 0.6, 0);
      const dir = new THREE.Vector3().copy(outward).multiplyScalar(0.12 + Math.random() * 0.08).add(upBias).normalize();

      const wobbleAxis = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();

      const life = 0.9 + Math.random() * 1.2;
      const speed = 0.35 + Math.random() * 0.6;

      const sx = 0.55 + Math.random() * 0.9;
      const sy = 0.75 + Math.random() * 1.6;
      const sz = 0.55 + Math.random() * 0.9;

      p.mesh.position.copy(startPos);
      p.mesh.scale.set(sx, sy, sz);
      p.dir.copy(dir);
      p.wobbleAxis.copy(wobbleAxis);
      p.life = life;
      p.age = 0;
      p.speed = speed;
      p.active = true;
      p.mesh.visible = true;
      p.mesh.rotation.y = (Math.random() - 0.5) * 0.6;
    };

    // async geometry builder
    (async () => {
      const baseW = 0.06 * radius; // short side diameter (capsule radius*2)
      const baseH = 0.32 * radius;
      const baseD = 0.04 * radius;

      // 1) try THREE.CapsuleGeometry
      if (typeof THREE.CapsuleGeometry !== "undefined") {
        try {
          const capRadius = baseW * 0.5;
          const cylinderLength = Math.max(0.001, baseH - 2 * capRadius);
          particleGeom = new THREE.CapsuleGeometry(capRadius, cylinderLength, 6, 12);
          particleGeom.translate(0, baseH * 0.5, 0);
        } catch (e) {
          particleGeom = null;
        }
      }

      // 2) dynamic merge of cylinder + spheres
      if (!particleGeom) {
        try {
          const capRadius = baseW * 0.5;
          const cylinderLength = Math.max(0.001, baseH - 2 * capRadius);
          const cyl = new THREE.CylinderGeometry(capRadius, capRadius, cylinderLength, 20, 1, true);
          const topSphere = new THREE.SphereGeometry(capRadius, 12, 8);
          const bottomSphere = new THREE.SphereGeometry(capRadius, 12, 8);

          // position parts
          cyl.translate(0, capRadius + cylinderLength * 0.5, 0);
          topSphere.translate(0, capRadius + cylinderLength + capRadius, 0);
          bottomSphere.translate(0, capRadius, 0);

          // merge via BufferGeometryUtils
          const { mergeBufferGeometries } = await import("three/examples/jsm/utils/BufferGeometryUtils.js");
          const geoms = [cyl, topSphere, bottomSphere].map((g) => (g.toNonIndexed ? g.toNonIndexed() : g));
          particleGeom = mergeBufferGeometries(geoms, true);
          particleGeom.computeVertexNormals();
          particleGeom.translate(0, baseH * 0.5, 0);
        } catch (e) {
          particleGeom = null;
        }
      }

      // 3) fallback to RoundedBox
      if (!particleGeom) {
        try {
          const roundRadius = Math.min(baseW, baseH, baseD) * 0.45;
          particleGeom = new RoundedBoxGeometry(baseW, baseH, baseD, roundRadius, 4);
          particleGeom.translate(0, baseH * 0.5, 0);
        } catch (e) {
          particleGeom = new THREE.BoxGeometry(baseW, baseH, baseD);
          particleGeom.translate(0, baseH * 0.5, 0);
        }
      }

      // create pool
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const mesh = new THREE.Mesh(particleGeom, particleMatProto.clone());
        mesh.visible = false;
        mesh.renderOrder = 5;
        particleGroup.add(mesh);
        particles.push({
          mesh,
          dir: new THREE.Vector3(),
          wobbleAxis: new THREE.Vector3(),
          life: 1,
          age: 0,
          speed: 0.3,
          active: false,
          delay: Math.random() * 2.5,
        });
      }
    })();

    // Render loop
    let animId;
    let prevTime = performance.now();
    const render = () => {
      animId = requestAnimationFrame(render);
      const now = performance.now();
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!p.active) {
          if (p.delay > 0) {
            p.delay -= dt;
            continue;
          } else {
            spawnParticle(p);
          }
        }

        p.mesh.position.addScaledVector(p.dir, p.speed * dt * radius);
        const wobbleStrength = 0.02 * radius;
        const wob = Math.sin((p.age + now * 0.001) * (3 + i * 0.01)) * wobbleStrength;
        p.mesh.position.addScaledVector(p.wobbleAxis, wob * dt);

        p.age += dt;
        const t = p.age / p.life;
        const shrink = 1 - t * 0.45;
        p.mesh.scale.y = Math.max(0.08, p.mesh.scale.y * shrink);

        if (p.age >= p.life) {
          p.active = false;
          p.delay = 0.15 + Math.random() * 1.9;
          p.mesh.visible = false;
          p.mesh.scale.set(1, 1, 1);
        }
      }

      renderer.render(scene, camera);
    };
    render();

    // Resize
    const handleResize = () => {
      const w = mountRef.current?.clientWidth || window.innerWidth;
      const h = mountRef.current?.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    // Cleanup
    return () => {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      if (mountRef.current && renderer.domElement.parentNode === mountRef.current) {
        mountRef.current.removeChild(renderer.domElement);
      }

      try {
        particles.forEach((p) => {
          if (p.mesh) {
            if (p.mesh.geometry && p.mesh.geometry.dispose) p.mesh.geometry.dispose();
            if (p.mesh.material && p.mesh.material.dispose) p.mesh.material.dispose();
            if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
          }
        });
      } catch (e) {}

      try {
        if (particleGeom && particleGeom.dispose) particleGeom.dispose();
      } catch (e) {}

      if (hemiMat.map && hemiMat.map.dispose) hemiMat.map.dispose();
      if (hemiMat.dispose) hemiMat.dispose();
      if (sphereGeom.dispose) sphereGeom.dispose();
      if (shadowMat.map && shadowMat.map.dispose) shadowMat.map.dispose();
      if (shadowMat.dispose) shadowMat.dispose();

      if (loadedImageTex && loadedImageTex.dispose) loadedImageTex.dispose();

      try {
        if (canvasTex && canvasTex.dispose) canvasTex.dispose();
      } catch (e) {}

      try {
        if (hemisphere && particleGroup && hemisphere.children.includes(particleGroup)) {
          hemisphere.remove(particleGroup);
        }
      } catch (e) {}

      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    width,
    height,
    radius,
    segments,
    debug,
    line1,
    line2,
    line1Color,
    line2Color,
    hemisphereTopColor,
    hemisphereMidColor,
    hemisphereBottomColor,
    imggg,
  ]);

  // Wrapper + overlay (unchanged visual setup)
  const wrapperStyle = {
    width,
    height,
    position: "relative",
    overflow: "hidden",
    background:
      "linear-gradient(135deg, #050505 0%, #050505 48%, rgba(10,10,10,0.7) 52%, rgba(255,255,255,0.95) 58%, #ffffff 100%)",
  };

  const brightBandStyle = {
    position: "absolute",
    right: "-12%",
    top: "18%",
    width: "60%",
    height: "140%",
    transform: "rotate(22deg)",
    background: "linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.6) 30%, rgba(255,255,255,0.0) 60%)",
    filter: "blur(28px)",
    pointerEvents: "none",
    mixBlendMode: "normal",
  };

  const canvasContainerStyle = { width, height };

  const overlayWrap = {
    position: "absolute",
    left: "50%",
    top: "46%",
    transform: "translate(-50%, -50%)",
    pointerEvents: "none",
    textAlign: "center",
    whiteSpace: "nowrap",
    width: "90%",
    maxWidth: "1400px",
  };

  const line1Style = {
    margin: 0,
    fontFamily: "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, Arial",
    fontWeight: 700,
    fontSize: "clamp(18px, 3.4vw, 26px)",
    lineHeight: 1,
    color: line1Color,
    marginBottom: "0.28rem",
    textShadow: "0 6px 20px rgba(0,0,0,0.25)",
  };

  const line2Style = {
    margin: 0,
    fontFamily: "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, Arial",
    fontWeight: 700,
    fontSize: "clamp(36px, 7.2vw, 40px)",
    lineHeight: 1.02,
    color: line2Color,
    letterSpacing: "-0.03em",
    textShadow: line2Color === "#ffffff" ? "0 12px 34px rgba(0,0,0,0.45)" : "0 6px 20px rgba(0,0,0,0.25)",
  };

  return (
    <div style={wrapperStyle}>
      <div style={brightBandStyle} />
      <div ref={mountRef} style={canvasContainerStyle} />
      <div style={overlayWrap} aria-hidden>
        <p style={line1Style}>{line1}</p>
        <p style={line2Style}>{line2}</p>
      </div>
    </div>
  );
}
