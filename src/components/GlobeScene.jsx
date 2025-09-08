
import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import img from '../assets/earth_height.png';

export default function GlobeScene() {
  const mountRef = useRef(null);

  useEffect(() => {
    // Guard: ensure mount point exists
    if (!mountRef.current) return;

    // Clear any existing children to prevent duplicate canvases
    while (mountRef.current.firstChild) {
      mountRef.current.removeChild(mountRef.current.firstChild);
    }

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    // Camera - standard perspective
    const camera = new THREE.PerspectiveCamera(
      60,
      mountRef.current.clientWidth / mountRef.current.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 0, 8);

    // Renderer with safe pixel ratio cap
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.domElement.style.touchAction = "none"; // Prevent touch scrolling
    mountRef.current.appendChild(renderer.domElement);




    // Lighting - three-point setup for good visibility
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);
    const directionalLight1 = new THREE.DirectionalLight(0xffffff, 0.6);
    directionalLight1.position.set(5, 5, 5);
    scene.add(directionalLight1);
    const directionalLight2 = new THREE.DirectionalLight(0x4488ff, 0.3);
    directionalLight2.position.set(-5, 3, -5);
    scene.add(directionalLight2);

    // Globe sphere - wireframe for sci-fi look
    const globeGeometry = new THREE.SphereGeometry(2, 128, 128);
    const textureLoader = new THREE.TextureLoader();
    const globeTexture = textureLoader.load(img);
    const globeMaterial = new THREE.MeshPhongMaterial({
      map: globeTexture,
    });
    const globe = new THREE.Mesh(globeGeometry, globeMaterial);
    scene.add(globe);
    // Group for text ring
    const textRingGroup = new THREE.Group();
    scene.add(textRingGroup);

    // Font loader and text creation
    const fontLoader = new FontLoader();
    const textToDisplay = "Kaizen Que";
    const pieces = 6; // Safe default: 8 copies around ring
    const ringRadius = 2.2; // Distance from center
    const textDepth = 0.08; // Small depth to avoid artifacts

    // Load font and create text geometry
    fontLoader.load(
      "https://threejs.org/examples/fonts/helvetiker_regular.typeface.json",
      (font) => {
        // Split text into pieces around the ring
        for (let i = 0; i < pieces; i++) {
          const angle = (i / pieces) * Math.PI * 2;

          // Create text geometry with safe parameters
          const textGeo = new TextGeometry(textToDisplay, {
            font: font,
            size: 0.4, // Text size
            depth: textDepth, // Extrusion depth
            curveSegments: 12, // Curve quality
            bevelEnabled: false, // Disabled for stability
            bevelThickness: 0,
            bevelSize: 0,
            bevelSegments: 0,
          });

          // Center the text geometry properly
          textGeo.computeBoundingBox();
          const bbox = textGeo.boundingBox;

          // Center X and Y via bounding box
          const centerOffsetX = (bbox.max.x + bbox.min.x) / 2;
          const centerOffsetY = (bbox.max.y + bbox.min.y) / 2;

          // Center Z explicitly to prevent spikes
          const centerOffsetZ = (bbox.max.z + bbox.min.z) / 2;

          // Apply centering translation
          textGeo.translate(-centerOffsetX, -centerOffsetY, -centerOffsetZ);

          // Convert to non-indexed for better normal computation
          if (textGeo.toNonIndexed) {
            textGeo.toNonIndexed();
          }

          // Recompute normals after translation
          textGeo.computeVertexNormals();
          // Bend the text geometry into an arc
          const bendAmount = 0.08; // smaller = gentler curve
          const positionAttr = textGeo.attributes.position;

          for (let i = 0; i < positionAttr.count; i++) {
            const x = positionAttr.getX(i);
            const z = positionAttr.getZ(i);

            // Apply curve along X (horizontal bending)
            const angle = x * bendAmount;
            const newX = Math.sin(angle) * 10;  // radius ~10 units
            const newZ = z + (Math.cos(angle) - 1) * 10;

            positionAttr.setX(i, newX);
            positionAttr.setZ(i, newZ);
          }

          positionAttr.needsUpdate = true;
          textGeo.computeVertexNormals();


          // Material with polygon offset to reduce backface artifacts
          const textMaterial = new THREE.MeshPhongMaterial({
            color: 0xffffff, // Tailwind blue-600
            emissive: 0x2563eb,
            emissiveIntensity: 0.2,
            side: THREE.FrontSide,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          });

          const textMesh = new THREE.Mesh(textGeo, textMaterial);

          // Position around globe surface
          const x = Math.cos(angle) * ringRadius;
          const z = Math.sin(angle) * ringRadius;
          const y = 0;
          textMesh.position.set(x, y, z);

          // Make text face outward & align to globe curvature
          const normal = new THREE.Vector3(x, y, z).normalize();
          textMesh.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 0, 1), // text’s default forward direction
            normal                       // target direction
          );


          textRingGroup.add(textMesh);
        }
      },
      undefined,
      (error) => {
        console.error("Font loading error:", error);
        console.log("Fallback: Text ring will not display");
      }
    );

    // Drag interaction state
    let isDragging = false;
    let previousMouseX = 0;
    let rotationVelocity = 0;
    const damping = 0.95;

    // Mouse drag handlers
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

    // Touch drag handlers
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

    // Add event listeners
    renderer.domElement.style.cursor = "grab";
    renderer.domElement.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    renderer.domElement.addEventListener("touchstart", handleTouchStart);
    window.addEventListener("touchmove", handleTouchMove);
    window.addEventListener("touchend", handleTouchEnd);

    // Window resize handler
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

    // Animation loop
    let animationId;
    const animate = () => {
      animationId = requestAnimationFrame(animate);

      // Auto-rotation when not dragging
      if (!isDragging) {
        globe.rotation.y += 0.003;
        textRingGroup.rotation.y += 0.002;
      }

      // Apply drag velocity with damping
      globe.rotation.y += rotationVelocity;
      textRingGroup.rotation.y += rotationVelocity * 0.8;
      rotationVelocity *= damping;

      renderer.render(scene, camera);
    };
    animate();

    // Cleanup function
    return () => {
      // Cancel animation
      if (animationId) {
        cancelAnimationFrame(animationId);
      }

      // Remove event listeners
      renderer.domElement.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      renderer.domElement.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("resize", handleResize);

      // Remove renderer DOM element
      if (mountRef.current && renderer.domElement.parentNode === mountRef.current) {
        mountRef.current.removeChild(renderer.domElement);
      }

      // Dispose renderer
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} style={{ width: "100%", height: "100vh" }} />;
}

/* HOW TO TUNE - Three key parameters:
 * 1. pieces (line 78): Reduce to 6 for better performance, increase to 12 for denser ring
 * 2. ringRadius (line 79): Increase to 4.0 to spread text further, decrease to 3.0 for tighter ring
 * 3. textDepth (line 80): Keep below 0.12 to avoid artifacts, 0.05 for flat look
 */