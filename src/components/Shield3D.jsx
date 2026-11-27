import { Canvas, useFrame } from '@react-three/fiber';
import { Lock, ShieldCheck } from 'lucide-react';
import { Component, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e) => setReduced(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  return reduced;
}

/**
 * Custom extruded 3D Shield geometry.
 */
function createShieldGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.48);
  shape.bezierCurveTo(0.55, 1.42, 1.05, 1.18, 1.18, 1.06);
  shape.bezierCurveTo(1.2, 0.25, 0.94, -0.68, 0, -1.48);
  shape.bezierCurveTo(-0.94, -0.68, -1.2, 0.25, -1.18, 1.06);
  shape.bezierCurveTo(-1.05, 1.18, -0.55, 1.42, 0, 1.48);

  const extrudeSettings = {
    depth: 0.14,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.04,
    bevelThickness: 0.05,
  };

  const geom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  geom.center();
  return geom;
}

function seededUnit(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function createInitialParticles(count) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const meta = [];

  for (let i = 0; i < count; i += 1) {
    const r1 = seededUnit(i * 6 + 1);
    const r2 = seededUnit(i * 6 + 2);
    const r3 = seededUnit(i * 6 + 3);
    const r4 = seededUnit(i * 6 + 4);
    const r5 = seededUnit(i * 6 + 5);
    const r6 = seededUnit(i * 6 + 6);

    const angle = (i / count) * Math.PI * 2 + r1 * 0.4;
    const radius = 1.4 + r2 * 2.1;
    const y = (r3 - 0.5) * 2.4;
    const speed = 0.28 + r4 * 0.35;
    const zOffset = (r5 - 0.5) * 0.9;

    meta.push({ angle, radius, y, speed, zOffset, phase: r6 * Math.PI * 2 });

    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(angle) * radius * 0.55 + zOffset;

    colors[i * 3] = 0.98;
    colors[i * 3 + 1] = 0.75;
    colors[i * 3 + 2] = 0.22;
  }

  return { positions, colors, meta };
}

/**
 * Data particles streaming toward the shield and transforming from raw (amber)
 * to protected (electric cyan) upon crossing the perimeter.
 */
function DataStreamParticles({ count = 72 }) {
  const pointsRef = useRef();
  const initialBuffers = useMemo(() => createInitialParticles(count), [count]);
  const metaRef = useRef(null);

  useEffect(() => {
    metaRef.current = initialBuffers.meta.map((item) => ({ ...item }));
  }, [initialBuffers]);

  useFrame(({ clock }, delta) => {
    if (!pointsRef.current || !metaRef.current) return;
    const posAttr = pointsRef.current.geometry.attributes.position;
    const colAttr = pointsRef.current.geometry.attributes.color;
    const t = clock.getElapsedTime();

    for (let i = 0; i < count; i += 1) {
      const p = metaRef.current[i];
      p.radius -= p.speed * delta;
      p.angle += 0.25 * delta;

      if (p.radius < 0.72) {
        p.radius = 2.9 + seededUnit(t * 10 + i) * 0.9;
        p.y = (seededUnit(t * 7 + i * 3) - 0.5) * 2.3;
      }

      const x = Math.cos(p.angle) * p.radius;
      const y = p.y + Math.sin(t * 1.4 + p.phase) * 0.08;
      const z = Math.sin(p.angle) * p.radius * 0.55 + p.zOffset;

      posAttr.setXYZ(i, x, y, z);

      // Transform particle color once it reaches the shield barrier (radius < 1.65)
      const isProtected = p.radius < 1.65;
      if (isProtected) {
        colAttr.setXYZ(i, 0.13, 0.85, 0.96); // Electric cyan
      } else {
        colAttr.setXYZ(i, 0.96, 0.65, 0.2); // Unprotected raw amber
      }
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={initialBuffers.positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={count}
          array={initialBuffers.colors}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.075}
        vertexColors
        transparent
        opacity={0.92}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

const ORBITING_PII_BADGES = [
  { glyph: '@', label: 'Email', angle: 0.35, radius: 1.88, y: 0.92, stroke: '#22d3ee', text: '#a5f3fc' },
  { glyph: 'TEL', label: 'Phone', angle: 1.65, radius: 1.92, y: -0.68, stroke: '#38bdf8', text: '#bae6fd' },
  { glyph: 'CARD', label: 'Card', angle: 2.85, radius: 1.82, y: 0.78, stroke: '#fbbf24', text: '#fde68a' },
  { glyph: 'IP', label: 'IPv4', angle: 4.05, radius: 1.94, y: -0.82, stroke: '#818cf8', text: '#c7d2fe' },
  { glyph: 'ID', label: 'ID Card', angle: 5.25, radius: 1.8, y: 0.08, stroke: '#34d399', text: '#a7f3d0' },
];

/**
 * Render a crisp holographic PII pill texture locally on an offscreen canvas.
 * Avoids DOM portals inside WebGL and makes zero network requests.
 */
function createBadgeTexture(glyph, label, strokeColor, textColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 88;
  const ctx = canvas.getContext('2d');

  // Rounded glass pill background
  const r = 34;
  ctx.beginPath();
  ctx.roundRect(8, 10, 240, 68, r);
  ctx.fillStyle = 'rgba(6, 13, 32, 0.88)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = strokeColor;
  ctx.stroke();

  // Glyph pill on left
  ctx.beginPath();
  ctx.roundRect(18, 22, 62, 44, 18);
  ctx.fillStyle = 'rgba(34, 211, 238, 0.14)';
  ctx.fill();

  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillStyle = strokeColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph, 49, 45);

  // Label text
  ctx.font = '600 24px "Space Grotesk", system-ui, sans-serif';
  ctx.fillStyle = textColor;
  ctx.textAlign = 'left';
  ctx.fillText(label, 94, 45);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function OrbitingPIIBadge({ glyph, label, angle, radius, y, stroke, text }) {
  const texture = useMemo(
    () => createBadgeTexture(glyph, label, stroke, text),
    [glyph, label, stroke, text]
  );

  useEffect(() => {
    return () => texture.dispose();
  }, [texture]);

  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius * 0.6;

  return (
    <group position={[x, y, z]}>
      <sprite scale={[0.92, 0.32, 1]}>
        <spriteMaterial map={texture} transparent depthWrite={false} />
      </sprite>
    </group>
  );
}

function HolographicShieldScene() {
  const rootRef = useRef();
  const shieldGroupRef = useRef();
  const scanRing1Ref = useRef();
  const scanRing2Ref = useRef();
  const beamRef = useRef();
  const orbitGroupRef = useRef();

  const shieldGeom = useMemo(() => createShieldGeometry(), []);
  const edgesGeom = useMemo(() => new THREE.EdgesGeometry(shieldGeom, 18), [shieldGeom]);

  useEffect(() => {
    return () => {
      shieldGeom.dispose();
      edgesGeom.dispose();
    };
  }, [shieldGeom, edgesGeom]);

  useFrame(({ clock, pointer }, delta) => {
    const t = clock.getElapsedTime();

    // Mouse-responsive parallax movement
    if (rootRef.current) {
      const targetRotY = pointer.x * 0.28;
      const targetRotX = -pointer.y * 0.18;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        targetRotY,
        Math.min(1, delta * 4)
      );
      rootRef.current.rotation.x = THREE.MathUtils.lerp(
        rootRef.current.rotation.x,
        targetRotX,
        Math.min(1, delta * 4)
      );
    }

    // Slow holographic shield rotation & subtle hover
    if (shieldGroupRef.current) {
      shieldGroupRef.current.rotation.y = Math.sin(t * 0.45) * 0.28;
      shieldGroupRef.current.position.y = Math.sin(t * 1.1) * 0.08;
    }

    // Scanning rings
    if (scanRing1Ref.current) {
      scanRing1Ref.current.rotation.z += delta * 0.45;
      scanRing1Ref.current.rotation.x = Math.PI / 2.4 + Math.sin(t * 0.6) * 0.12;
    }
    if (scanRing2Ref.current) {
      scanRing2Ref.current.rotation.z -= delta * 0.35;
      scanRing2Ref.current.rotation.y = Math.cos(t * 0.5) * 0.25;
    }

    // Scanning light beam sweep
    if (beamRef.current) {
      beamRef.current.position.y = Math.sin(t * 1.35) * 1.15;
    }

    // Slowly orbit floating PII nodes
    if (orbitGroupRef.current) {
      orbitGroupRef.current.rotation.y = t * 0.18;
    }
  });

  return (
    <group ref={rootRef}>
      {/* Ambient & holographic point lights */}
      <ambientLight intensity={0.6} />
      <pointLight position={[3, 3, 4]} intensity={2.2} color="#22d3ee" />
      <pointLight position={[-3, -2, 3]} intensity={1.6} color="#3b82f6" />
      <pointLight position={[0, 0, -2.5]} intensity={1.4} color="#8b5cf6" />

      {/* Central Shield & Lock */}
      <group ref={shieldGroupRef}>
        {/* Translucent glass-like metallic shield body */}
        <mesh geometry={shieldGeom}>
          <meshPhysicalMaterial
            color="#0b2447"
            emissive="#0891b2"
            emissiveIntensity={0.28}
            metalness={0.35}
            roughness={0.18}
            transparent
            opacity={0.58}
            clearcoat={1}
            clearcoatRoughness={0.1}
          />
        </mesh>

        {/* Inner wireframe lattice */}
        <mesh geometry={shieldGeom} scale={0.94}>
          <meshBasicMaterial color="#22d3ee" wireframe transparent opacity={0.16} />
        </mesh>

        {/* Glowing cyan edges */}
        <lineSegments geometry={edgesGeom} scale={1.005}>
          <lineBasicMaterial color="#38bdf8" transparent opacity={0.92} />
        </lineSegments>

        {/* Glowing Center Padlock */}
        <group position={[0, -0.05, 0.16]}>
          {/* Lock body */}
          <mesh position={[0, -0.1, 0]}>
            <boxGeometry args={[0.48, 0.38, 0.16]} />
            <meshStandardMaterial
              color="#0f172a"
              emissive="#06b6d4"
              emissiveIntensity={0.55}
              metalness={0.8}
              roughness={0.2}
            />
          </mesh>
          {/* Lock shackle */}
          <mesh position={[0, 0.14, 0]}>
            <torusGeometry args={[0.14, 0.042, 12, 28, Math.PI]} />
            <meshStandardMaterial
              color="#67e8f9"
              emissive="#22d3ee"
              emissiveIntensity={0.95}
              metalness={0.85}
              roughness={0.15}
            />
          </mesh>
          {/* Lock keyhole core */}
          <mesh position={[0, -0.1, 0.09]}>
            <cylinderGeometry args={[0.045, 0.045, 0.03, 16]} />
            <meshBasicMaterial color="#a5f3fc" />
          </mesh>
        </group>

        {/* Animated horizontal laser scan beam */}
        <mesh ref={beamRef} position={[0, 0, 0.15]}>
          <boxGeometry args={[1.95, 0.025, 0.04]} />
          <meshBasicMaterial color="#67e8f9" transparent opacity={0.75} />
        </mesh>
      </group>

      {/* Subtle scanning rings */}
      <mesh ref={scanRing1Ref} rotation={[Math.PI / 2.4, 0, 0]}>
        <torusGeometry args={[1.82, 0.014, 12, 72]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.45} />
      </mesh>
      <mesh ref={scanRing2Ref} rotation={[Math.PI / 3.2, 0.4, 0]}>
        <torusGeometry args={[2.18, 0.01, 12, 72]} />
        <meshBasicMaterial color="#60a5fa" transparent opacity={0.32} />
      </mesh>

      {/* Incoming raw data particles -> protected cyan particles */}
      <DataStreamParticles count={72} />

      {/* Orbiting 3D PII Badges */}
      <group ref={orbitGroupRef}>
        {ORBITING_PII_BADGES.map((badge) => (
          <OrbitingPIIBadge key={badge.label} {...badge} />
        ))}
      </group>
    </group>
  );
}

function StaticShieldFallback() {
  return (
    <div className="relative flex h-full w-full items-center justify-center p-6">
      <div className="relative flex h-72 w-72 items-center justify-center rounded-full border border-cyan-400/25 bg-gradient-to-b from-cyan-500/10 via-blue-600/10 to-violet-600/10 shadow-[0_0_60px_rgba(34,211,238,0.2)]">
        <div className="absolute inset-4 rounded-full border border-dashed border-cyan-400/30" />
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-cyan-300/40 bg-cyan-500/15 text-cyan-300 shadow-[0_0_30px_rgba(34,211,238,0.35)]">
            <ShieldCheck className="h-11 w-11" />
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-[#070f24]/90 px-3 py-1 text-xs font-medium text-cyan-200">
            <Lock className="h-3.5 w-3.5" />
            <span>Zero-Exposure Barrier</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Shield3D() {
  const prefersReducedMotion = usePrefersReducedMotion();

  if (prefersReducedMotion) {
    return <StaticShieldFallback />;
  }

  return (
    <WebGLErrorBoundary fallback={<StaticShieldFallback />}>
      <div className="relative h-[320px] w-full max-w-full overflow-hidden sm:h-[440px] lg:h-[490px]" aria-label="Interactive 3D Holographic Privacy Shield">
        <Canvas
          camera={{ position: [0, 0, 5.9], fov: 45 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <HolographicShieldScene />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
