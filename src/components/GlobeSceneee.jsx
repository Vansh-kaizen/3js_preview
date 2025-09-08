import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import img from "../assets/earth_height.png";

export default function GlobeSceneee() {
  const mountRef = useRef(null);

  useEffect(() => {
    if (!mountRef.current) return;

    while (mountRef.current.firstChild) {
      mountRef.current.removeChild(mountRef.current.firstChild);
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const camera = new THREE.PerspectiveCamera(
      60,
      mountRef.current.clientWidth / mountRef.current.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 0, 6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.domElement.style.touchAction = "none";
    mountRef.current.appendChild(renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);
    const directionalLight1 = new THREE.DirectionalLight(0xffffff, 0.6);
    directionalLight1.position.set(5, 5, 5);
    scene.add(directionalLight1);
    const directionalLight2 = new THREE.DirectionalLight(0x4488ff, 0.3);
    directionalLight2.position.set(-5, 3, -5);
    scene.add(directionalLight2);

    // Globe
    const globeGeometry = new THREE.SphereGeometry(2, 128, 128);
    const globeMaterial = new THREE.MeshPhongMaterial();
    const globe = new THREE.Mesh(globeGeometry, globeMaterial);
    scene.add(globe);

    // ---- TEXT MERGED INTO GLOBE TEXTURE ----
    const addTextToGlobe = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      canvas.width = 2048;
      canvas.height = 1024;

      const baseImg = new Image();
      baseImg.src = img;
      baseImg.onload = () => {
        // Draw Earth texture
        ctx.drawImage(baseImg, 0, 0, canvas.width, canvas.height);

        // Text setup
        const text = "That's the world we are creating";
        ctx.fillStyle = "#FFFFFF"; 
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        // Dynamic font size to avoid wrapping
        const safeWidth = canvas.width * 1;
        let fontSize = 250;
        do {
          ctx.font = `bold ${fontSize}px Arial`;
          const metrics = ctx.measureText(text);
          if (metrics.width <= safeWidth) break;
          fontSize -= 5;
        } while (fontSize > 20);

        // Draw centered text
        ctx.fillText(text, canvas.width / 2, canvas.height / 2);

        // Apply combined texture
        const combinedTexture = new THREE.CanvasTexture(canvas);
        globe.material.map = combinedTexture;
        globe.material.needsUpdate = true;
      };
    };

    addTextToGlobe();
    // ---------------------------------------

    // Drag controls
    let isDragging = false;
    let previousMouseX = 0;
    let rotationVelocity = 0;
    const damping = 0.95;

    const handleMouseDown = (event) => {
      isDragging = true;
      previousMouseX = event.clientX;
      renderer.domElement.style.cursor = "grabbing";
    };
    const handleMouseMove = (event) => {
      if (!isDragging) return;
      const deltaX = event.clientX - previousMouseX;
      rotationVelocity = deltaX * 0.01;
      previousMouseX = event.clientX;
    };
    const handleMouseUp = () => {
      isDragging = false;
      renderer.domElement.style.cursor = "grab";
    };

    const handleTouchStart = (event) => {
      isDragging = true;
      previousMouseX = event.touches[0].clientX;
    };
    const handleTouchMove = (event) => {
      if (!isDragging) return;
      const deltaX = event.touches[0].clientX - previousMouseX;
      rotationVelocity = deltaX * 0.01;
      previousMouseX = event.touches[0].clientX;
    };
    const handleTouchEnd = () => {
      isDragging = false;
    };

    renderer.domElement.style.cursor = "grab";
    renderer.domElement.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    renderer.domElement.addEventListener("touchstart", handleTouchStart);
    window.addEventListener("touchmove", handleTouchMove);
    window.addEventListener("touchend", handleTouchEnd);

    // Resize
    const handleResize = () => {
      const width = mountRef.current?.clientWidth || window.innerWidth;
      const height = mountRef.current?.clientHeight || window.innerHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    handleResize();
    renderer.render(scene, camera);
    window.addEventListener("resize", handleResize);

    // Animation
    let animationId;
    const animate = () => {
      animationId = requestAnimationFrame(animate);

      if (!isDragging) {
        globe.rotation.y += 0.003;
      }

      globe.rotation.y += rotationVelocity;
      rotationVelocity *= damping;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
      renderer.domElement.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      renderer.domElement.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("resize", handleResize);

      if (mountRef.current && renderer.domElement.parentNode === mountRef.current) {
        mountRef.current.removeChild(renderer.domElement);
      }

      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} style={{ width: "100%", height: "100vh" }} />;
}
