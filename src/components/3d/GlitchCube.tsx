"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Mesh, Vector3 } from "three";
import { Float, MeshTransmissionMaterial } from "@react-three/drei";

export default function GlitchCube() {
  const meshRef = useRef<Mesh>(null);
  const [hovered, setHover] = useState(false);

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    // Basic rotation
    meshRef.current.rotation.x += delta * 0.2;
    meshRef.current.rotation.y += delta * 0.3;

    // React to mouse
    const { x, y } = state.mouse;
    meshRef.current.rotation.x += y * 0.05;
    meshRef.current.rotation.y += x * 0.05;
  });

  return (
    <Float speed={2} rotationIntensity={0.5} floatIntensity={1}>
      <mesh
        ref={meshRef}
        onPointerOver={() => setHover(true)}
        onPointerOut={() => setHover(false)}
        scale={hovered ? 1.1 : 1}
      >
        <boxGeometry args={[2.5, 2.5, 2.5]} />
        <MeshTransmissionMaterial
          roughness={0.1}
          transmission={0.9} // Glass effect
          thickness={1.5}
          color={hovered ? "#00f0ff" : "#ffffff"}
          emissive={hovered ? "#00f0ff" : "#000000"}
          emissiveIntensity={hovered ? 0.5 : 0}
          ior={1.5}
          chromaticAberration={0.06}
          backside={true}
          resolution={512} // Efficiency
          samples={6}      // Efficiency
          anisotropy={1}
        />
      </mesh>
    </Float>
  );
}
