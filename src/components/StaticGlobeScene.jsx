// StaticGlobeScene.jsx
import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import img from "../assets/earth_height.png";

export default function StaticGlobeScene() {
  const mountRef = useRef(null);

  useEffect(() => {
    if (!mountRef.current) return;

    // Ensure font is loaded (inject Google Poppins if not present)
    const fontHref =
      "https://fonts.googleapis.com/css2?family=Poppins:wght@600;700;800&display=swap";
    if (![...document.styleSheets].some(s => s.href === fontHref)) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = fontHref;
      document.head.appendChild(link);
    }

    // Clear previous children (canvas or overlay)
    while (mountRef.current.firstChild) {
      mountRef.current.removeChild(mountRef.current.firstChild);
    }

    // Ensure the wrapper has a stacking context and size
    mountRef.current.style.position = "relative";
    mountRef.current.style.width = "100%";
    if (!mountRef.current.style.height) mountRef.current.style.height = "100vh";
    mountRef.current.style.overflow = "hidden";

    // Scene + camera
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const camera = new THREE.PerspectiveCamera(
      60,
      mountRef.current.clientWidth / mountRef.current.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 0, 6);

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;

    // Make canvas absolutely positioned and below the overlay
    renderer.domElement.style.position = "absolute";
    renderer.domElement.style.top = "0";
    renderer.domElement.style.left = "0";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.zIndex = "0";
    renderer.domElement.style.touchAction = "none";

    mountRef.current.appendChild(renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    const directionalLight1 = new THREE.DirectionalLight(0xffffff, 0.6);
    directionalLight1.position.set(5, 5, 5);
    scene.add(directionalLight1);
    const directionalLight2 = new THREE.DirectionalLight(0x4488ff, 0.25);
    directionalLight2.position.set(-5, 3, -5);
    scene.add(directionalLight2);

    // Globe (same radius & segments)
    const globeRadius = 2;
    const globeGeometry = new THREE.SphereGeometry(globeRadius, 128, 128);
    const globeMaterial = new THREE.MeshPhongMaterial({
      color: 0x777777,
      shininess: 15,
    });
    const globe = new THREE.Mesh(globeGeometry, globeMaterial);
    scene.add(globe);

    // Texture load and render after load
    let loadedTexture = null;
    const textureLoader = new THREE.TextureLoader();
    textureLoader.load(
      img,
      texture => {
        if (texture) {
          texture.encoding = THREE.sRGBEncoding;
          globeMaterial.map = texture;
          globeMaterial.needsUpdate = true;
          loadedTexture = texture;
        }
        renderer.render(scene, camera);
      },
      undefined,
      err => {
        console.error("Texture load failed:", err);
      }
    );

    // Initial render (neutral sphere visible until texture loads)
    renderer.render(scene, camera);

    // Create overlay container programmatically to guarantee it's above canvas
    const overlay = document.createElement("div");
    overlay.setAttribute("aria-hidden", "true");
    overlay.style.position = "absolute";
    overlay.style.left = "50%";
    overlay.style.top = "50%";
    overlay.style.transform = "translate(-50%, -38%)";
    overlay.style.textAlign = "center";
    overlay.style.pointerEvents = "none";
    overlay.style.userSelect = "none";
    overlay.style.zIndex = "2";
    overlay.style.width = "80%";
    overlay.style.maxWidth = "900px";
    overlay.style.webkitFontSmoothing = "antialiased";
    overlay.style.fontSmooth = "always";

    // small line
    const smallLine = document.createElement("div");
    smallLine.textContent = "Imagine";
    smallLine.style.fontFamily = "'Poppins', 'Helvetica Neue', Arial, sans-serif";
    smallLine.style.fontWeight = "700";
    smallLine.style.color = "#808080"; 
    smallLine.style.lineHeight = "1";
    smallLine.style.fontSize = "clamp(18px, 2.6vw, 90px)";
    smallLine.style.marginBottom = "0.18em";
    smallLine.style.textShadow = "0 2px 8px rgba(0,0,0,0.35)"; 

    // big line
    const bigLine = document.createElement("div");
    bigLine.textContent = "A World";
    bigLine.style.fontFamily = "'Poppins', 'Helvetica Neue', Arial, sans-serif";
    bigLine.style.fontWeight = "800";
    bigLine.style.color = "#808080"; 
    bigLine.style.lineHeight = "0.95";
    bigLine.style.fontSize = "clamp(36px, 9.2vw, 80px)";
    bigLine.style.letterSpacing = "-0.02em";
    bigLine.style.margin = "0";
    bigLine.style.textShadow = "0 6px 22px rgba(0,0,0,0.4)"; 
    overlay.appendChild(smallLine);
    overlay.appendChild(bigLine);

    // Append overlay after canvas so it reliably sits on top
    mountRef.current.appendChild(overlay);

    console.log("[StaticGlobeScene] overlay appended, canvas appended, rendering done");

    // Resize handler
    const handleResize = () => {
      if (!mountRef.current) return;
      const width = mountRef.current.clientWidth || window.innerWidth;
      const height = mountRef.current.clientHeight || window.innerHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      renderer.render(scene, camera);
    };
    window.addEventListener("resize", handleResize);

    // Cleanup
    return () => {
      window.removeEventListener("resize", handleResize);
      if (overlay && overlay.parentNode === mountRef.current) {
        mountRef.current.removeChild(overlay);
      }
      if (renderer.domElement && renderer.domElement.parentNode === mountRef.current) {
        mountRef.current.removeChild(renderer.domElement);
      }

      globeGeometry.dispose();
      if (loadedTexture) loadedTexture.dispose();
      if (globeMaterial.map) globeMaterial.map = null;
      globeMaterial.dispose();

      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} style={{ width: "100%", height: "100vh" }} />;
}
