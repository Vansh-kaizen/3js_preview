import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, extend, useThree } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { OrbitControls, PerspectiveCamera, Text } from '@react-three/drei';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Register GSAP plugin
gsap.registerPlugin(ScrollTrigger);

// Semicircle Component
const Semicircle = ({ progress, isTransforming }) => {
  const semicircleRef = useRef();
  const lineRef = useRef();
  
  // Create semicircle geometry
  const semicircleGeometry = new THREE.BufferGeometry();
  const segments = 32;
  const vertices = [];
  
  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI; // Only half the circle
    const x = 2 * Math.cos(theta);
    const y = 0;
    const z = 2 * Math.sin(theta);
    vertices.push(x, y, z);
  }
  
  semicircleGeometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  
  useFrame(() => {
    if (semicircleRef.current) {
      // Rotate semicircle based on scroll progress
      semicircleRef.current.rotation.y = progress * Math.PI * 2;
      
      // Scale and transform as progress increases
      if (isTransforming) {
        const transformProgress = (progress - 0.5) * 2; // 0 to 1 during transformation
        semicircleRef.current.scale.set(1 + transformProgress * 0.5, 1 + transformProgress * 0.5, 1 + transformProgress * 0.5);
        
        // Curve the semicircle into a sphere shape
        const positions = semicircleRef.current.geometry.attributes.position;
        for (let i = 0; i < positions.count; i++) {
          const x = positions.getX(i);
          const z = positions.getZ(i);
          
          // Gradually add curvature to y-axis
          const curveAmount = transformProgress * 0.8;
          positions.setY(i, Math.sin((i / positions.count) * Math.PI) * curveAmount);
        }
        positions.needsUpdate = true;
      }
    }
  });

  return (
    <>
      <line ref={semicircleRef}>
        <bufferGeometry attach="geometry" {...semicircleGeometry} />
        <lineBasicMaterial attach="material" color="#4ecdc4" linewidth={2} />
      </line>
      {/* Add glowing effect when transforming */}
      {isTransforming && (
        <line ref={lineRef}>
          <bufferGeometry attach="geometry" {...semicircleGeometry} />
          <lineBasicMaterial attach="material" color="#ffffff" linewidth={4} transparent opacity={0.7} />
        </line>
      )}
    </>
  );
};

// Globe Component
const Globe = ({ progress, isVisible }) => {
  const globeRef = useRef();
  const [showGlobe, setShowGlobe] = useState(false);
  
  useFrame(() => {
    if (globeRef.current && isVisible) {
      // Only show globe when transformation is complete
      if (progress > 0.8 && !showGlobe) {
        setShowGlobe(true);
      }
      
      // Rotate globe slowly
      globeRef.current.rotation.y += 0.005;
      
      // Scale up as it appears
      if (showGlobe) {
        const scale = THREE.MathUtils.lerp(globeRef.current.scale.x, 1.5, 0.05);
        globeRef.current.scale.set(scale, scale, scale);
      }
    }
  });

  if (!isVisible) return null;

  return (
    <mesh ref={globeRef} visible={showGlobe} scale={[0.1, 0.1, 0.1]}>
      <sphereGeometry args={[1, 32, 32]} />
      <meshBasicMaterial color="#ff6b6b" wireframe={true} />
    </mesh>
  );
};

// Particle System
const ParticleSystem = ({ progress, isTransforming }) => {
  const particlesRef = useRef();
  const [particles] = useState(() => {
    const particleCount = 300;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    
    for (let i = 0; i < particleCount; i++) {
      // Position particles in a semicircle initially
      const theta = Math.PI * Math.random();
      const radius = 2 + Math.random() * 0.5;
      
      positions[i * 3] = Math.cos(theta) * radius;
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = Math.sin(theta) * radius;
      
      // Random colors with blue/green tint
      colors[i * 3] = 0.2 + Math.random() * 0.3;     // R
      colors[i * 3 + 1] = 0.7 + Math.random() * 0.3; // G
      colors[i * 3 + 2] = 0.8 + Math.random() * 0.2; // B
    }
    
    return { positions, colors };
  });

  useFrame(() => {
    if (particlesRef.current && isTransforming) {
      const transformProgress = (progress - 0.5) * 2; // 0 to 1 during transformation
      const positions = particlesRef.current.geometry.attributes.position;
      
      for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i);
        const y = positions.getY(i);
        const z = positions.getZ(i);
        
        // Move particles upward and outward during transformation
        if (transformProgress > 0) {
          // Calculate target position on sphere
          const length = Math.sqrt(x*x + z*z);
          const targetX = (x / length) * 1.5;
          const targetY = Math.sin((i / positions.count) * Math.PI) * 1.5;
          const targetZ = (z / length) * 1.5;
          
          // Interpolate toward target position
          positions.setX(i, x + (targetX - x) * transformProgress);
          positions.setY(i, y + (targetY - y) * transformProgress);
          positions.setZ(i, z + (targetZ - z) * transformProgress);
        }
      }
      
      positions.needsUpdate = true;
    }
  });

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={particles.positions.length / 3}
          array={particles.positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={particles.colors.length / 3}
          array={particles.colors}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial size={0.05} vertexColors transparent opacity={0.8} />
    </points>
  );
};

// 3D Scene Component
const Scene = ({ progress }) => {
  const isTransforming = progress > 0.5;
  const showGlobe = progress > 0.7;
  
  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} />
      <Semicircle progress={progress} isTransforming={isTransforming} />
      <ParticleSystem progress={progress} isTransforming={isTransforming} />
      <Globe progress={progress} isVisible={showGlobe} />
    </>
  );
};

// Text Overlay Component
const TextOverlay = ({ progress }) => {
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <div className="text-center text-white">
        {progress < 0.2 && (
          <h1 className="text-4xl md:text-6xl font-bold mb-4">Scroll to see the magic</h1>
        )}
        {progress > 0.2 && progress < 0.4 && (
          <h2 className="text-3xl md:text-5xl font-bold mb-2">The Future of Marketing</h2>
        )}
        {progress > 0.3 && progress < 0.5 && (
          <h3 className="text-2xl md:text-4xl font-bold">Starts Here</h3>
        )}
        {progress > 0.5 && progress < 0.7 && (
          <h2 className="text-3xl md:text-5xl font-bold">Imagine</h2>
        )}
        {progress > 0.6 && progress < 0.8 && (
          <h3 className="text-2xl md:text-4xl font-bold">A World</h3>
        )}
        {progress > 0.9 && (
          <h2 className="text-3xl md:text-5xl font-bold">All done!</h2>
        )}
      </div>
    </div>
  );
};

// Main Component
export default function SemicircleToGlobe() {
  const [scrollProgress, setScrollProgress] = useState(0);
  const containerRef = useRef();
  const canvasRef = useRef();

  useEffect(() => {
    // Set up scroll animation with GSAP ScrollTrigger
    gsap.to(containerRef.current, {
      scrollTrigger: {
        trigger: containerRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          setScrollProgress(self.progress);
        }
      }
    });
  }, []);

  return (
    <div ref={containerRef} className="relative h-[300vh] bg-gradient-to-b from-blue-900 to-purple-900">
      <div ref={canvasRef} className="sticky top-0 h-screen">
        <Canvas>
          <PerspectiveCamera makeDefault position={[0, 0, 5]} />
          <OrbitControls enableZoom={false} enablePan={false} />
          <Scene progress={scrollProgress} />
          <EffectComposer>
            <Bloom intensity={0.5} luminanceThreshold={0.2} />
          </EffectComposer>
        </Canvas>
        <TextOverlay progress={scrollProgress} />
      </div>
    </div>
  );
}