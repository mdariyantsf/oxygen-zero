import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Mesh, MeshStandardMaterial } from 'three'
import * as THREE from 'three'
import { PlantMesh } from './PlantMesh'
import { PlayerController, OBSTACLES } from './PlayerController'
import { useGame } from './store'
import { REGIONS } from './world'

function Ground() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(340, 340, 48, 48)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const h = Math.sin(x * 0.04) * Math.cos(y * 0.035) * 1.6 + Math.sin(x * 0.11 + 2) * 0.5
      pos.setZ(i, h)
    }
    g.computeVertexNormals()
    return g
  }, [])
  return (
    <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <meshStandardMaterial color="#4a6b3d" roughness={0.95} />
    </mesh>
  )
}

function WaterBody() {
  const ref = useRef<Mesh>(null)
  useFrame((s) => {
    if (ref.current) {
      ref.current.position.y = 0.08 + Math.sin(s.clock.elapsedTime * 0.8) * 0.02
    }
  })
  return (
    <mesh ref={ref} position={[-60, 0.08, 55]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[22, 24]} />
      <meshStandardMaterial color="#3d7a9a" transparent opacity={0.75} roughness={0.2} metalness={0.3} />
    </mesh>
  )
}

function Building({ x, z, w, h, d, color }: { x: number; z: number; w: number; h: number; d: number; color: string }) {
  return (
    <mesh position={[x, h / 2, z]} castShadow receiveShadow>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color={color} roughness={0.8} />
    </mesh>
  )
}

function FogLayer() {
  const ref = useRef<Mesh>(null)
  const oxygen = useGame((s) => s.oxygenIndex)
  const opacity = Math.max(0.05, (100 - oxygen) / 260)
  useFrame((s) => {
    if (ref.current) {
      const mat = ref.current.material as MeshStandardMaterial
      mat.opacity = opacity + Math.sin(s.clock.elapsedTime * 0.3) * 0.01
      ref.current.rotation.y = s.clock.elapsedTime * 0.008
    }
  })
  return (
    <mesh ref={ref} position={[65, 3, -40]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[38, 24]} />
      <meshStandardMaterial color="#8a7a5a" transparent opacity={opacity} depthWrite={false} />
    </mesh>
  )
}

function RegionMarkers() {
  return (
    <>
      {REGIONS.map((r) => (
        <mesh key={r.id} position={[r.center[0], 0.05, r.center[1]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r.radius - 0.8, r.radius, 40]} />
          <meshBasicMaterial color={r.color} transparent opacity={0.18} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </>
  )
}

export function World() {
  const plants = useGame((s) => s.plants)

  const trees = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => {
        const a = (i / 34) * Math.PI * 2
        const r = 100 + ((i * 37) % 40)
        return { x: Math.cos(a) * r, z: Math.sin(a) * r, s: 0.8 + ((i * 13) % 10) / 10 }
      }),
    [],
  )

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[60, 80, 30]}
        intensity={1.4}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-160}
        shadow-camera-right={160}
        shadow-camera-top={160}
        shadow-camera-bottom={-160}
      />
      <fog attach="fog" args={['#a8b8a0', 90, 260]} />
      <Ground />
      <WaterBody />
      <FogLayer />
      <RegionMarkers />

      {/* Boundary forest wall */}
      {trees.map((t, i) => (
        <group key={i} position={[t.x, 0, t.z]} scale={t.s}>
          <mesh position={[0, 2, 0]} castShadow>
            <cylinderGeometry args={[0.4, 0.6, 4, 6]} />
            <meshStandardMaterial color="#4a3a2a" />
          </mesh>
          <mesh position={[0, 5, 0]} castShadow>
            <coneGeometry args={[2.2, 5, 8]} />
            <meshStandardMaterial color="#2d5a35" />
          </mesh>
        </group>
      ))}

      {/* Research Station */}
      <Building x={-4} z={-12} w={7} h={4} d={5} color="#8a9aaa" />
      <Building x={6} z={-10} w={6} h={3.2} d={5} color="#7a8a9a" />
      <Building x={0} z={4} w={4} h={2.4} d={4} color="#9aa8b5" />

      {/* Industrial District */}
      <Building x={55} z={-45} w={11} h={9} d={9} color="#5a4a42" />
      <Building x={70} z={-30} w={9} h={7} d={8} color="#4f423a" />
      <mesh position={[78, 7, -50]} castShadow>
        <cylinderGeometry args={[1.2, 1.6, 14, 10]} />
        <meshStandardMaterial color="#6a5a50" />
      </mesh>
      <mesh position={[62, 4, -52]} castShadow>
        <cylinderGeometry args={[0.9, 1.2, 8, 10]} />
        <meshStandardMaterial color="#6a5a50" />
      </mesh>

      {/* Residential Area */}
      <Building x={45} z={48} w={6} h={3.4} d={6} color="#a8907a" />
      <Building x={60} z={62} w={6} h={3.4} d={6} color="#9a8a72" />
      <Building x={68} z={45} w={5} h={3} d={5} color="#a8907a" />

      {/* Obstacle collision proxies (invisible, matches PlayerController list) */}
      {OBSTACLES.map((o, i) => (
        <mesh key={i} position={[o.x, o.r * 0.5, o.z]} visible={false}>
          <cylinderGeometry args={[o.r, o.r, o.r, 8]} />
        </mesh>
      ))}

      {plants.map((p) => (
        <PlantMesh key={p.id} plant={p} />
      ))}

      <PlayerController />
    </>
  )
}
