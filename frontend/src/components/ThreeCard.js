'use client';

import { useState, useRef, useCallback } from 'react';

/**
 * ThreeCard - ThreeUI-inspired interactive 3D perspective card
 * Features:
 * - 3D Gyroscope/Mouse perspective tilt with dampening
 * - Dynamic specular light sheen / glare following mouse position
 * - Multi-layer 3D depth (children can use preserve-3d and translate-z)
 * - Holographic shimmer edge reflection on hover
 */
export default function ThreeCard({
  children,
  className = '',
  maxTilt = 12,
  glare = true,
  scale = 1.02,
  holographic = false,
  ...props
}) {
  const cardRef = useRef(null);
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);
  const [transform, setTransform] = useState('');

  const handleMouseMove = useCallback((e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Normalize coordinates between -1 and 1
    const normX = (x / rect.width) * 2 - 1;
    const normY = (y / rect.height) * 2 - 1;

    const tiltX = -normY * maxTilt;
    const tiltY = normX * maxTilt;

    setCoords({
      x: (x / rect.width) * 100,
      y: (y / rect.height) * 100,
    });

    setTransform(`perspective(1000px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) scale3d(${scale}, ${scale}, ${scale})`);
  }, [maxTilt, scale]);

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setTransform('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: transform,
        transformStyle: 'preserve-3d',
        transition: isHovered
          ? 'transform 0.1s ease-out'
          : 'transform 0.5s cubic-bezier(0.23, 1, 0.32, 1)',
      }}
      className={`relative group will-change-transform ${className}`}
      {...props}
    >
      {/* 3D Children Container */}
      <div style={{ transformStyle: 'preserve-3d' }} className="w-full h-full">
        {children}
      </div>

      {/* Dynamic Specular Sheen / Light Reflection Overlay */}
      {glare && isHovered && (
        <div
          className="pointer-events-none absolute inset-0 rounded-[inherit] z-30 transition-opacity duration-300"
          style={{
            background: `radial-gradient(circle 280px at ${coords.x}% ${coords.y}%, rgba(255, 255, 255, 0.18), transparent 75%)`,
            mixBlendMode: 'overlay',
          }}
        />
      )}

      {/* Holographic Iridescent Edge Shimmer (ThreeUI Style) */}
      {holographic && isHovered && (
        <div
          className="pointer-events-none absolute -inset-[1px] rounded-[inherit] z-20 opacity-70 transition-opacity duration-300"
          style={{
            background: `radial-gradient(circle 350px at ${coords.x}% ${coords.y}%, rgba(246, 205, 85, 0.35), rgba(168, 85, 247, 0.25), rgba(56, 189, 248, 0.25), transparent 70%)`,
            mixBlendMode: 'screen',
          }}
        />
      )}
    </div>
  );
}
