// // REPLACE THIS FILE - Semicircle intro with particles evaporating from arc edge
// import React, { useEffect, useRef } from "react";
// import * as THREE from "three";
// import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
// import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
// import { gsap } from "gsap";
// import { ScrollTrigger } from "gsap/ScrollTrigger";

// gsap.registerPlugin(ScrollTrigger);

// export default function SemicircleScene() {
//   const mountRef = useRef(null);

//   useEffect(() => {
//     // Guard: ensure mount point exists
//     if (!mountRef.current) return;

//     // Clear any existing children to prevent duplicate canvases
//     while (mountRef.current.firstChild) {
//       mountRef.current.removeChild(mountRef.current.firstChild);
//     }

//     // Scene setup
//     const scene = new THREE.Scene();
//     scene.background = new THREE.Color(0x0a0a0a);

//     // Camera - positioned to view semicircle from front
//     const camera = new THREE.PerspectiveCamera(
//       60,
//       mountRef.current.clientWidth / mountRef.current.clientHeight,
//       0.1,
//       1000
//     );
//     camera.position.set(0, 0, 10);
//     camera.lookAt(0, 0, 0);

//     // Renderer with safe pixel ratio
//     const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
//     renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
//     renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
//     mountRef.current.appendChild(renderer.domElement);

//     // Lighting for visibility
//     const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
//     scene.add(ambientLight);
//     const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6);
//     directionalLight.position.set(5, 5, 5);
//     scene.add(directionalLight);

//     // Group for entire semicircle system
//     const semicircleGroup = new THREE.Group();
//     scene.add(semicircleGroup);

//     // SEMICIRCLE ARC - Flat ring geometry (half circle)
//     const innerRadius = 2.5;
//     const outerRadius = 3.0;
//     const segments = 64;
    
//     // Create ring geometry for top half only (0 to Math.PI)
//     const semicircleGeometry = new THREE.RingGeometry(
//       innerRadius,
//       outerRadius,
//       segments,
//       1,      // phi segments
//       0,      // phi start
//       Math.PI // phi length (half circle)
//     );

//     // Rotate so flat edge is at bottom, curve at top
//     semicircleGeometry.rotateZ(Math.PI); // Flip upside down
    
//     // Material - wireframe white with emissive glow
//     const semicircleMaterial = new THREE.MeshBasicMaterial({
//       color: 0xffffff,
//       wireframe: true,
//       transparent: true,
//       opacity: 0.8,
//     });

//     const semicircleMesh = new THREE.Mesh(semicircleGeometry, semicircleMaterial);
//     semicircleMesh.position.y = -1; // Move down slightly
//     semicircleGroup.add(semicircleMesh);

//     // TEXT ON ARC - "Welcome to Kaizen Que"
//     const fontLoader = new FontLoader();
//     const textGroup = new THREE.Group();
//     semicircleGroup.add(textGroup);

//     fontLoader.load(
//       "https://threejs.org/examples/fonts/helvetiker_regular.typeface.json",
//       (font) => {
//         const textString = "Welcome to Kaizen Que";
//         const words = textString.split(" ");
        
//         // Create text meshes for each word and position along arc
//         words.forEach((word, index) => {
//           const textGeo = new TextGeometry(word, {
//             font: font,
//             size: 0.25,
//             depth: 0.02,
//             curveSegments: 12,
//             bevelEnabled: false,
//           });

//           // Center text geometry
//           textGeo.computeBoundingBox();
//           const bbox = textGeo.boundingBox;
//           const centerX = (bbox.max.x + bbox.min.x) / 2;
//           const centerY = (bbox.max.y + bbox.min.y) / 2;
//           const centerZ = (bbox.max.z + bbox.min.z) / 2;
//           textGeo.translate(-centerX, -centerY, -centerZ);

//           const textMaterial = new THREE.MeshPhongMaterial({
//             color: 0x00ff88,
//             emissive: 0x00ff88,
//             emissiveIntensity: 0.2,
//           });

//           const textMesh = new THREE.Mesh(textGeo, textMaterial);
          
//           // Position along arc
//           const totalWords = words.length;
//           const arcSpan = Math.PI * 0.8; // Use 80% of semicircle
//           const startAngle = Math.PI + (Math.PI - arcSpan) / 2;
//           const angleStep = arcSpan / (totalWords - 1);
//           const angle = startAngle + angleStep * index;
          
//           const textRadius = outerRadius + 0.5;
//           textMesh.position.x = Math.cos(angle) * textRadius;
//           textMesh.position.y = Math.sin(angle) * textRadius - 1;
//           textMesh.position.z = 0;
          
//           // Rotate text to follow arc
//           textMesh.rotation.z = angle - Math.PI / 2;
          
//           textGroup.add(textMesh);
//         });
//       },
//       undefined,
//       (error) => {
//         console.warn("Font loading failed, text will not display:", error);
//       }
//     );

//     // PARTICLE SYSTEM - Evaporating from curved top edge
//     const particleCount = 300;
//     const particles = new THREE.BufferGeometry();
//     const positions = new Float32Array(particleCount * 3);
//     const velocities = new Float32Array(particleCount * 3);
//     const lifetimes = new Float32Array(particleCount);
//     const maxLifetimes = new Float32Array(particleCount);

//     // Initialize particles along the curved edge
//     for (let i = 0; i < particleCount; i++) {
//       // Spawn along the curved top edge of semicircle
//       const angle = Math.PI + Math.random() * Math.PI; // Top half
//       const radius = innerRadius + Math.random() * (outerRadius - innerRadius);
      
//       positions[i * 3] = Math.cos(angle) * radius;     // X
//       positions[i * 3 + 1] = Math.sin(angle) * radius - 1; // Y (offset to match semicircle)
//       positions[i * 3 + 2] = (Math.random() - 0.5) * 0.2; // Z (small jitter)
      
//       // Upward velocity with slight variation
//       velocities[i * 3] = (Math.random() - 0.5) * 0.01;  // X velocity (small jitter)
//       velocities[i * 3 + 1] = 0.02 + Math.random() * 0.03; // Y velocity (upward)
//       velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.01; // Z velocity (small jitter)
      
//       // Random lifetime
//       lifetimes[i] = Math.random() * 100;
//       maxLifetimes[i] = 100 + Math.random() * 100;
//     }

//     particles.setAttribute('position', new THREE.BufferAttribute(positions, 3));
//     particles.setAttribute('lifetime', new THREE.BufferAttribute(lifetimes, 1));

//     // Particle material - blue with size and opacity
//     const particleMaterial = new THREE.PointsMaterial({
//       color: 0x2563eb, // Tailwind blue-600
//       size: 0.08,
//       sizeAttenuation: true,
//       transparent: true,
//       opacity: 0.8,
//       blending: THREE.AdditiveBlending,
//       vertexColors: false,
//     });

//     const particleSystem = new THREE.Points(particles, particleMaterial);
//     semicircleGroup.add(particleSystem);

//     // Update particles function
//     const updateParticles = () => {
//       const positions = particles.attributes.position.array;
//       const lifetimeAttr = particles.attributes.lifetime;
//       const lifetimes = lifetimeAttr.array;

//       for (let i = 0; i < particleCount; i++) {
//         // Update lifetime
//         lifetimes[i] += 1;
        
//         // Update position (move upward)
//         positions[i * 3] += velocities[i * 3];       // X
//         positions[i * 3 + 1] += velocities[i * 3 + 1]; // Y
//         positions[i * 3 + 2] += velocities[i * 3 + 2]; // Z
        
//         // Reset particle if lifetime exceeded
//         if (lifetimes[i] > maxLifetimes[i]) {
//           // Respawn at curved edge
//           const angle = Math.PI + Math.random() * Math.PI;
//           const radius = innerRadius + Math.random() * (outerRadius - innerRadius);
          
//           positions[i * 3] = Math.cos(angle) * radius;
//           positions[i * 3 + 1] = Math.sin(angle) * radius - 1;
//           positions[i * 3 + 2] = (Math.random() - 0.5) * 0.2;
          
//           lifetimes[i] = 0;
//         }
        
//         // Fade based on lifetime
//         const lifeRatio = lifetimes[i] / maxLifetimes[i];
//         // Material opacity will be handled globally via GSAP
//       }

//       particles.attributes.position.needsUpdate = true;
//       lifetimeAttr.needsUpdate = true;
//     };

//     // SCROLL ANIMATION with GSAP
//     const tl = gsap.timeline({
//       scrollTrigger: {
//         trigger: mountRef.current,
//         start: "top top",
//         end: "bottom top",
//         scrub: 1,
//         onUpdate: (self) => {
//           // Fade particles based on scroll progress
//           particleMaterial.opacity = 0.8 * (1 - self.progress);
//         }
//       }
//     });

//     // Rotate semicircle from right to left
//     tl.to(semicircleGroup.rotation, {
//       y: Math.PI,
//       ease: "power2.inOut",
//       duration: 1,
//     });

//     // Fade out entire group
//     tl.to(semicircleMaterial, {
//       opacity: 0,
//       ease: "power2.inOut",
//       duration: 0.3,
//     }, "-=0.3");

//     // Fade text if it exists
//     tl.to(textGroup.children, {
//       opacity: 0,
//       ease: "power2.inOut",
//       duration: 0.3,
//       onUpdate: function() {
//         textGroup.children.forEach(child => {
//           if (child.material) {
//             child.material.opacity = this.progress() < 0.5 ? 1 : 1 - (this.progress() - 0.5) * 2;
//             child.material.transparent = true;
//           }
//         });
//       }
//     }, "-=0.3");

//     // Window resize handler
//     const handleResize = () => {
//       const width = mountRef.current?.clientWidth || window.innerWidth;
//       const height = mountRef.current?.clientHeight || window.innerHeight;
//       camera.aspect = width / height;
//       camera.updateProjectionMatrix();
//       renderer.setSize(width, height);
//     };
//     window.addEventListener("resize", handleResize);

//     // Animation loop
//     let animationId;
//     const animate = () => {
//       animationId = requestAnimationFrame(animate);

//       // Update particles
//       updateParticles();

//       // Gentle idle rotation
//       if (!ScrollTrigger.isScrolling()) {
//         semicircleGroup.rotation.z += 0.0005;
//       }

//       renderer.render(scene, camera);
//     };
//     animate();

//     // Cleanup function
//     return () => {
//       // Cancel animation
//       if (animationId) {
//         cancelAnimationFrame(animationId);
//       }

//       // Kill ScrollTrigger instances
//       ScrollTrigger.getAll().forEach(trigger => trigger.kill());

//       // Remove event listeners
//       window.removeEventListener("resize", handleResize);

//       // Dispose geometries and materials
//       semicircleGeometry.dispose();
//       semicircleMaterial.dispose();
//       particles.dispose();
//       particleMaterial.dispose();

//       // Remove renderer
//       if (mountRef.current && renderer.domElement.parentNode === mountRef.current) {
//         mountRef.current.removeChild(renderer.domElement);
//       }
//       renderer.dispose();
//     };
//   }, []);
 
//   return (
//     <div ref={mountRef} className="w-full h-screen" />
//   );
// }
