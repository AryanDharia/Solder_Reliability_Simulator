import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

function Layer({ position, scale, color }) {
  return (
    <mesh position={position} scale={scale}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

function BallGrid({ color, ballDiameter, pitch, matrix }) {
  const balls = [];
  const offset = ((matrix - 1) * pitch) / 2;
  for (let row = 0; row < matrix; row += 1) {
    for (let col = 0; col < matrix; col += 1) {
      balls.push(
        <mesh key={`${row}-${col}`} position={[row * pitch - offset, 0, col * pitch - offset]}>
          <sphereGeometry args={[ballDiameter / 2, 18, 18]} />
          <meshStandardMaterial color={color} />
        </mesh>,
      );
    }
  }
  return <group>{balls}</group>;
}

export default function BgaScene({ alloyColor, geometry, explode }) {
  const lift = explode ? 0.28 : 0.12;
  return (
    <Canvas camera={{ position: [3.8, 3.2, 4.2], fov: 42 }}>
      <ambientLight intensity={1.4} />
      <directionalLight position={[5, 6, 4]} intensity={1.9} />
      <Layer position={[0, lift * 3.4, 0]} scale={[2.5, geometry.die_thickness_mm, 2.5]} color="#9ca3af" />
      <Layer position={[0, lift * 2.2, 0]} scale={[3.0, 0.04, 3.0]} color="#14532d" />
      <group position={[0, lift, 0]}>
        <BallGrid color={alloyColor} ballDiameter={geometry.ball_diameter_mm} pitch={geometry.ball_pitch_mm} matrix={geometry.matrix} />
      </group>
      <Layer position={[0, -lift * 0.8, 0]} scale={[3.0, 0.03, 3.0]} color="#b45309" />
      <Layer position={[0, -lift * 2.2, 0]} scale={[3.0, geometry.pcb_thickness_mm, 3.0]} color="#166534" />
      <OrbitControls enableZoom enablePan enableRotate />
    </Canvas>
  );
}
