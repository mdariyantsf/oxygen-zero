import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Mesh, Group } from 'three'
import type { PlantState } from './types'
import { useGame } from './store'
import { getSpecies } from './data'

const healthColor = (h: number, dead: boolean) => {
  if (dead) return '#5a4a3a'
  if (h > 75) return '#3d9a4f'
  if (h > 50) return '#8aa03d'
  if (h > 25) return '#b07a2d'
  return '#8a3d2d'
}

function PlantMesh({ plant }: { plant: PlantState }) {
  const group = useRef<Group>(null)
  const [hovered, setHovered] = useState(false)
  const inspectPlant = useGame((s) => s.inspectPlant)
  const nearPlantId = useGame((s) => s.nearPlantId)
  const species = getSpecies(plant.speciesId)
  const isNear = nearPlantId === plant.id
  const sway = useRef(Math.random() * Math.PI * 2)

  useFrame(() => {
    if (group.current) {
      sway.current += 0.016
      group.current.rotation.z = Math.sin(sway.current) * 0.03
      group.current.rotation.x = Math.cos(sway.current * 0.7) * 0.02
    }
  })

  const color = healthColor(plant.health, plant.dead)

  return (
    <group position={[plant.position[0], 0, plant.position[1]]}>
      <group
        ref={group}
        onClick={(e) => {
          e.stopPropagation()
          inspectPlant(plant.id)
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
      >
        <mesh position={[0, 0.15, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.12, 0.3, 6]} />
          <meshStandardMaterial color="#5a4632" />
        </mesh>
        {species.id === 'oak' && (
          <>
            <mesh position={[0, 1.1, 0]} castShadow>
              <cylinderGeometry args={[0.14, 0.2, 1.8, 8]} />
              <meshStandardMaterial color="#6a5238" />
            </mesh>
            <mesh position={[0, 2.4, 0]} castShadow>
              <sphereGeometry args={[1.1, 12, 10]} />
              <meshStandardMaterial color={color} />
            </mesh>
          </>
        )}
        {species.id === 'fern' && (
          <>
            {[0, 1, 2, 3, 4].map((i) => (
              <mesh key={i} position={[Math.cos((i / 5) * Math.PI * 2) * 0.25, 0.45, Math.sin((i / 5) * Math.PI * 2) * 0.25]} rotation={[0.5, (i / 5) * Math.PI * 2, 0]} castShadow>
                <coneGeometry args={[0.22, 0.9, 5]} />
                <meshStandardMaterial color={color} />
              </mesh>
            ))}
          </>
        )}
        {species.id === 'flower' && (
          <>
            <mesh position={[0, 0.5, 0]} castShadow>
              <cylinderGeometry args={[0.05, 0.05, 1, 6]} />
              <meshStandardMaterial color="#4a7a3d" />
            </mesh>
            <mesh position={[0, 1.05, 0]} castShadow>
              <sphereGeometry args={[0.28, 10, 8]} />
              <meshStandardMaterial color={plant.dead ? '#6a5a3a' : plant.health > 50 ? '#d46a3d' : '#8a5a3d'} />
            </mesh>
          </>
        )}
        {species.id === 'shrub' && (
          <mesh position={[0, 0.6, 0]} castShadow>
            <sphereGeometry args={[0.65, 10, 8]} />
            <meshStandardMaterial color={color} />
          </mesh>
        )}
        {species.id === 'crop' && (
          <>
            {[0, 1, 2].map((i) => (
              <mesh key={i} position={[(i - 1) * 0.2, 0.55, 0]} castShadow>
                <cylinderGeometry args={[0.04, 0.05, 1.1, 5]} />
                <meshStandardMaterial color={color} />
              </mesh>
            ))}
          </>
        )}
      </group>
      {(isNear || hovered) && !plant.dead && (
        <mesh position={[0, 3.2, 0]}>
          <sphereGeometry args={[0.08, 8, 8]} />
          <meshBasicMaterial color={isNear ? '#7adc8f' : '#cccccc'} />
        </mesh>
      )}
      {plant.dead && <DeadMarker />}
    </group>
  )
}

function DeadMarker() {
  const ref = useRef<Mesh>(null)
  useFrame((s) => {
    if (ref.current) ref.current.rotation.y = s.clock.elapsedTime * 0.5
  })
  return (
    <mesh ref={ref} position={[0, 2.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.18, 0.04, 6, 12]} />
      <meshBasicMaterial color="#b04a3d" />
    </mesh>
  )
}

export { PlantMesh }
