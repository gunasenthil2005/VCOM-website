"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Float, RoundedBox } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";

/**
 * The hero's one bold moment: three objects that stand for VCOM's three modes —
 * a vertical video frame (watch & create), a speech bubble (talk), and a ring
 * of members (communities). Geometry is procedural (no model downloads), lights
 * are local (no HDR fetch, CSP-friendly), DPR is capped and the loop pauses
 * when the tab is hidden (frameloop "demand" fallback via `paused`).
 */

const SIGNAL = new THREE.Color("#5b5bf7");
const BLOOM = new THREE.Color("#ff4f9a");
const MINT = new THREE.Color("#2fd6a6");

function VideoFrame() {
  const play = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.22, -0.28);
    s.lineTo(0.3, 0);
    s.lineTo(-0.22, 0.28);
    s.closePath();
    return s;
  }, []);
  return (
    <Float speed={1.4} rotationIntensity={0.35} floatIntensity={0.9}>
      <group position={[-1.55, 0.25, 0]} rotation={[0.05, 0.45, -0.08]}>
        <RoundedBox args={[1.25, 2.2, 0.16]} radius={0.16} smoothness={6}>
          <meshPhysicalMaterial color={BLOOM} roughness={0.32} clearcoat={1} clearcoatRoughness={0.2} />
        </RoundedBox>
        <mesh position={[0, 0, 0.09]}>
          <planeGeometry args={[1.05, 1.95]} />
          <meshStandardMaterial color="#2a1240" roughness={0.6} />
        </mesh>
        <mesh position={[0.03, 0.05, 0.1]}>
          <shapeGeometry args={[play]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[-0.2, -0.82, 0.1]}>
          <planeGeometry args={[0.55, 0.05]} />
          <meshBasicMaterial color={BLOOM} />
        </mesh>
      </group>
    </Float>
  );
}

function SpeechBubble() {
  return (
    <Float speed={1.1} rotationIntensity={0.25} floatIntensity={1.2}>
      <group position={[1.35, 1.0, -0.4]} rotation={[0.1, -0.5, 0.06]}>
        <RoundedBox args={[1.9, 1.15, 0.5]} radius={0.5} smoothness={8}>
          <meshPhysicalMaterial color={SIGNAL} roughness={0.25} clearcoat={1} transmission={0.15} thickness={0.6} />
        </RoundedBox>
        <mesh position={[-0.45, -0.68, 0]} rotation={[0, 0, Math.PI * 0.82]}>
          <coneGeometry args={[0.22, 0.45, 24]} />
          <meshPhysicalMaterial color={SIGNAL} roughness={0.25} clearcoat={1} />
        </mesh>
        {[-0.45, 0, 0.45].map((x) => (
          <mesh key={x} position={[x, 0, 0.27]}>
            <sphereGeometry args={[0.1, 24, 24]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        ))}
      </group>
    </Float>
  );
}

function CommunityRing({ paused }: { paused: boolean }) {
  const members = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!paused && members.current) members.current.rotation.z += dt * 0.35;
  });
  const dots = 9;
  return (
    <Float speed={0.9} rotationIntensity={0.2} floatIntensity={0.7}>
      <group position={[1.05, -1.15, 0.3]} rotation={[1.05, 0.2, 0]}>
        <mesh>
          <torusGeometry args={[0.85, 0.07, 24, 96]} />
          <meshPhysicalMaterial color={MINT} roughness={0.3} clearcoat={0.8} />
        </mesh>
        <group ref={members}>
          {Array.from({ length: dots }, (_, i) => {
            const a = (i / dots) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0]}>
                <sphereGeometry args={[i % 3 === 0 ? 0.17 : 0.12, 24, 24]} />
                <meshStandardMaterial color={i % 3 === 0 ? "#ffffff" : MINT} roughness={0.4} />
              </mesh>
            );
          })}
        </group>
      </group>
    </Float>
  );
}

function Rig({ children, paused }: { children: React.ReactNode; paused: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ pointer }) => {
    if (!g.current || paused) return;
    g.current.rotation.y = THREE.MathUtils.lerp(g.current.rotation.y, pointer.x * 0.25, 0.05);
    g.current.rotation.x = THREE.MathUtils.lerp(g.current.rotation.x, -pointer.y * 0.15, 0.05);
  });
  return <group ref={g}>{children}</group>;
}

export default function HeroScene({ paused = false }: { paused?: boolean }) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 6.2], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      frameloop={paused ? "demand" : "always"}
      aria-hidden
    >
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} />
      <pointLight position={[-4, -2, 3]} intensity={30} color="#ff4f9a" />
      <pointLight position={[4, 2, -2]} intensity={25} color="#5b5bf7" />
      <Rig paused={paused}>
        <VideoFrame />
        <SpeechBubble />
        <CommunityRing paused={paused} />
      </Rig>
    </Canvas>
  );
}
