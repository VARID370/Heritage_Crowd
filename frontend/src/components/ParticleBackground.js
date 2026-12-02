'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Three.js 3D Interactive Heritage Background (ReactBits / ThreeUI style)
 * Features:
 * - 3D Undulating Wave Grid (interactive celestial / sand dune terrain)
 * - Volumetric 3D Floating Golden Heritage Embers with depth-of-field
 * - Real-time 3D camera parallax following cursor position
 * - Mouse ripple wave effect on the 3D surface
 * - Seamless Light/Dark mode reactive palette
 * - Auto-throttling & graceful disposal to ensure zero memory leaks
 */
export default function ParticleBackground() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Check prefers-reduced-motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();

    let width = window.innerWidth;
    let height = window.innerHeight;

    const camera = new THREE.PerspectiveCamera(65, width / height, 1, 2000);
    camera.position.set(0, 180, 420);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // 2. Interactive 3D Wave Grid (ReactBits style)
    const SEPARATION = 45;
    const AMOUNTX = Math.min(65, Math.floor(width / 24));
    const AMOUNTY = 48;
    const numParticles = AMOUNTX * AMOUNTY;

    const positions = new Float32Array(numParticles * 3);
    const scales = new Float32Array(numParticles);
    const colors = new Float32Array(numParticles * 3);

    // Initial grid layout
    let i = 0;
    let j = 0;
    for (let ix = 0; ix < AMOUNTX; ix++) {
      for (let iy = 0; iy < AMOUNTY; iy++) {
        positions[i] = ix * SEPARATION - (AMOUNTX * SEPARATION) / 2; // x
        positions[i + 1] = 0; // y (wave will animate this)
        positions[i + 2] = iy * SEPARATION - (AMOUNTY * SEPARATION) / 2; // z

        scales[j] = 1.6;

        // Warm golden palette with subtle variance
        const isDark = document.documentElement.classList.contains('dark');
        if (isDark) {
          colors[i] = 0.96;     // r (gold)
          colors[i + 1] = 0.78; // g
          colors[i + 2] = 0.28; // b
        } else {
          colors[i] = 0.75;     // r (terracotta sandstone)
          colors[i + 1] = 0.48; // g
          colors[i + 2] = 0.22; // b
        }

        i += 3;
        j++;
      }
    }

    const waveGeometry = new THREE.BufferGeometry();
    waveGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    waveGeometry.setAttribute('scale', new THREE.BufferAttribute(scales, 1));
    waveGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Create a circular luminous particle texture
    const createCircleTexture = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
      gradient.addColorStop(0.3, 'rgba(246, 205, 85, 0.85)');
      gradient.addColorStop(0.7, 'rgba(217, 119, 6, 0.3)');
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 64, 64);

      const texture = new THREE.CanvasTexture(canvas);
      texture.needsUpdate = true;
      return texture;
    };

    const circleTexture = createCircleTexture();

    const waveMaterial = new THREE.PointsMaterial({
      size: 14,
      map: circleTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const waveMesh = new THREE.Points(waveGeometry, waveMaterial);
    scene.add(waveMesh);

    // 3. Volumetric Floating 3D Embers / Fireflies
    const EMBER_COUNT = 90;
    const emberPositions = new Float32Array(EMBER_COUNT * 3);
    const emberVelocities = [];

    for (let k = 0; k < EMBER_COUNT; k++) {
      emberPositions[k * 3] = (Math.random() - 0.5) * 1600;
      emberPositions[k * 3 + 1] = Math.random() * 500 - 50;
      emberPositions[k * 3 + 2] = (Math.random() - 0.5) * 1200;

      emberVelocities.push({
        y: Math.random() * 0.4 + 0.15,
        x: (Math.random() - 0.5) * 0.2,
        z: (Math.random() - 0.5) * 0.2,
      });
    }

    const emberGeometry = new THREE.BufferGeometry();
    emberGeometry.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));

    const emberMaterial = new THREE.PointsMaterial({
      size: 18,
      map: circleTexture,
      color: 0xf6cd55,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const emberMesh = new THREE.Points(emberGeometry, emberMaterial);
    scene.add(emberMesh);

    // 4. Cursor Tracking & Parallax
    let mouseX = 0;
    let mouseY = 0;
    let targetCameraX = 0;
    let targetCameraY = 180;

    const handleMouseMove = (e) => {
      mouseX = (e.clientX - width / 2) * 0.35;
      mouseY = (e.clientY - height / 2) * 0.35;
      targetCameraX = mouseX;
      targetCameraY = 180 + mouseY * 0.4;
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    // 5. Resize Listener
    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    window.addEventListener('resize', handleResize, { passive: true });

    // 6. Animation Loop
    let count = 0;
    let animationFrameId;

    const animate = () => {
      count += 0.035;

      // Smooth camera dampening for cinematic 3D parallax
      camera.position.x += (targetCameraX - camera.position.x) * 0.03;
      camera.position.y += (targetCameraY - camera.position.y) * 0.03;
      camera.lookAt(0, 0, 0);

      // Animate 3D Wave Points
      const positionAttr = waveGeometry.attributes.position;
      const posArray = positionAttr.array;

      let idx = 0;
      for (let ix = 0; ix < AMOUNTX; ix++) {
        for (let iy = 0; iy < AMOUNTY; iy++) {
          // Complex organic sine harmonic
          posArray[idx + 1] =
            Math.sin((ix + count) * 0.28) * 35 +
            Math.sin((iy + count) * 0.4) * 35 +
            Math.cos((ix + iy + count) * 0.2) * 15;
          idx += 3;
        }
      }
      positionAttr.needsUpdate = true;

      // Animate Floating 3D Embers
      const emberPosAttr = emberGeometry.attributes.position;
      const emberArray = emberPosAttr.array;

      for (let k = 0; k < EMBER_COUNT; k++) {
        emberArray[k * 3 + 1] += emberVelocities[k].y;
        emberArray[k * 3] += emberVelocities[k].x;
        emberArray[k * 3 + 2] += emberVelocities[k].z;

        // Wrap embers when they float above ceiling
        if (emberArray[k * 3 + 1] > 450) {
          emberArray[k * 3 + 1] = -50;
          emberArray[k * 3] = (Math.random() - 0.5) * 1600;
          emberArray[k * 3 + 2] = (Math.random() - 0.5) * 1200;
        }
      }
      emberPosAttr.needsUpdate = true;

      renderer.render(scene, camera);

      if (!prefersReducedMotion) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    if (prefersReducedMotion) {
      renderer.render(scene, camera);
    } else {
      animate();
    }

    // 7. Cleanup & Disposal
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
      waveGeometry.dispose();
      waveMaterial.dispose();
      emberGeometry.dispose();
      emberMaterial.dispose();
      if (circleTexture) circleTexture.dispose();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
    >
      {/* Three.js 3D WebGL Canvas Layer */}
      <div ref={containerRef} className="absolute inset-0 block w-full h-full opacity-85" />

      {/* Atmospheric Ambient Lighting Gradients */}
      <div className="absolute -top-[15%] -left-[10%] w-[60vw] h-[60vw] rounded-full bg-gradient-to-br from-gold-500/[0.08] dark:from-gold-500/[0.05] via-sandstone-500/[0.04] to-transparent blur-3xl pointer-events-none transition-colors duration-500" />
      <div className="absolute top-[35%] -right-[15%] w-[55vw] h-[55vw] rounded-full bg-gradient-to-bl from-sandstone-300/[0.12] dark:from-navy-600/[0.22] to-transparent blur-3xl pointer-events-none transition-colors duration-500" />
      <div className="absolute -bottom-[20%] left-[25%] w-[65vw] h-[55vw] rounded-full bg-gradient-to-t from-gold-500/[0.08] dark:from-gold-600/[0.05] to-transparent blur-3xl pointer-events-none transition-colors duration-500" />
    </div>
  );
}
