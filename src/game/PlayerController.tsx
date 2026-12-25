import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import type { Group, Mesh, PointLight } from 'three'
import * as THREE from 'three'
import { useGame } from './store'
import { regionAt } from './world'

const SPEED = 7.5
const SPRINT = 12
const PLAYER_RADIUS = 1.2
const WORLD_RADIUS = 145
const CAMERA_DIST = 9
const CAMERA_HEIGHT = 5

interface Obstacle {
  x: number
  z: number
  r: number
}

// Static world obstacles: buildings, trees, rocks. Kept in sync with World layout.
export const OBSTACLES: Obstacle[] = [
  // Research station structures
  { x: -4, z: -12, r: 3.5 },
  { x: 6, z: -10, r: 3.5 },
  { x: 0, z: 4, r: 2.5 },
  // Industrial
  { x: 55, z: -45, r: 6 },
  { x: 70, z: -30, r: 5 },
  { x: 78, z: -50, r: 4.5 },
  { x: 62, z: -52, r: 3.5 },
  // Residential houses
  { x: 45, z: 48, r: 3.5 },
  { x: 60, z: 62, r: 3.5 },
  { x: 68, z: 45, r: 3.5 },
  // Forest rocks / trunks
  { x: -70, z: -60, r: 2 },
  { x: -40, z: -30, r: 2 },
  { x: -65, z: -25, r: 1.6 },
  // Waterway marker rocks
  { x: -75, z: 65, r: 2 },
  { x: -45, z: 68, r: 1.6 },
]

function resolveCollisions(x: number, z: number): [number, number] {
  for (const o of OBSTACLES) {
    const dx = x - o.x
    const dz = z - o.z
    const d = Math.hypot(dx, dz)
    const min = o.r + PLAYER_RADIUS
    if (d < min && d > 0.0001) {
      x = o.x + (dx / d) * min
      z = o.z + (dz / d) * min
    }
  }
  const dist = Math.hypot(x, z)
  if (dist > WORLD_RADIUS) {
    x = (x / dist) * WORLD_RADIUS
    z = (z / dist) * WORLD_RADIUS
  }
  return [x, z]
}

export function PlayerController() {
  const group = useRef<Group>(null)
  const mesh = useRef<Mesh>(null)
  const light = useRef<PointLight>(null)
  const { camera, gl } = useThree()
  const yaw = useRef(Math.PI)
  const pitch = useRef(0.35)
  const keys = useRef<Record<string, boolean>>({})
  const moveDir = useRef(new THREE.Vector3())
  const playerPos = useRef(new THREE.Vector3(0, 0, 20))

  useEffect(() => {
    const canvas = gl.domElement
    let dragging = false
    let lastX = 0
    let lastY = 0

    const onDown = (e: PointerEvent) => {
      if (e.button === 0 || e.button === 2) {
        dragging = true
        lastX = e.clientX
        lastY = e.clientY
      }
    }
    const onMove = (e: PointerEvent) => {
      if (!dragging) return
      yaw.current -= (e.clientX - lastX) * 0.005
      pitch.current = Math.max(0.05, Math.min(1.2, pitch.current + (e.clientY - lastY) * 0.004))
      lastX = e.clientX
      lastY = e.clientY
    }
    const onUp = () => {
      dragging = false
    }
    const onCtx = (e: Event) => e.preventDefault()
    const onKeyDown = (e: KeyboardEvent) => {
      keys.current[e.code] = true
    }
    const onKeyUp = (e: KeyboardEvent) => {
      keys.current[e.code] = false
    }

    canvas.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    canvas.addEventListener('contextmenu', onCtx)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      canvas.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('contextmenu', onCtx)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [gl])

  useFrame((_, dt) => {
    const paused = useGame.getState().paused
    if (group.current && mesh.current) {
      // Movement input relative to camera yaw
      const forward = (keys.current['KeyW'] ? 1 : 0) - (keys.current['KeyS'] ? 1 : 0)
      const strafe = (keys.current['KeyD'] ? 1 : 0) - (keys.current['KeyA'] ? 1 : 0)
      const speed = keys.current['ShiftLeft'] || keys.current['ShiftRight'] ? SPRINT : SPEED
      if (!paused && (forward !== 0 || strafe !== 0)) {
        moveDir.current
          .set(Math.sin(yaw.current) * forward + Math.cos(yaw.current) * strafe, 0, Math.cos(yaw.current) * forward - Math.sin(yaw.current) * strafe)
          .normalize()
          .multiplyScalar(speed * Math.min(dt, 0.05))
        const [nx, nz] = resolveCollisions(playerPos.current.x + moveDir.current.x, playerPos.current.z + moveDir.current.z)
        playerPos.current.set(nx, 0, nz)
        group.current.position.copy(playerPos.current)
        // Face movement direction
        const targetRot = Math.atan2(moveDir.current.x, moveDir.current.z)
        mesh.current.rotation.y = targetRot
      }
      group.current.position.copy(playerPos.current)

      // Camera follow: orbit behind player
      const camX = playerPos.current.x + Math.sin(yaw.current) * CAMERA_DIST * Math.cos(pitch.current)
      const camZ = playerPos.current.z + Math.cos(yaw.current) * CAMERA_DIST * Math.cos(pitch.current)
      const camY = playerPos.current.y + CAMERA_HEIGHT + CAMERA_DIST * Math.sin(pitch.current) * 0.7
      camera.position.lerp(new THREE.Vector3(camX, camY, camZ), Math.min(1, dt * 6))
      camera.lookAt(playerPos.current.x, playerPos.current.y + 1.8, playerPos.current.z)

      if (light.current) {
        light.current.position.set(playerPos.current.x, 6, playerPos.current.z)
      }

      // Update region + nearby plant detection
      const s = useGame.getState()
      const region = regionAt(playerPos.current.x, playerPos.current.z)
      if (region !== s.playerRegion && !s.ended) {
        useGame.setState({ playerRegion: region })
      }
      let nearest: string | null = null
      let nearestDist = 4.5
      for (const p of s.plants) {
        const d = Math.hypot(p.position[0] - playerPos.current.x, p.position[1] - playerPos.current.z)
        if (d < nearestDist) {
          nearestDist = d
          nearest = p.id
        }
      }
      if (nearest !== s.nearPlantId) {
        s.setNearPlant(nearest)
      }
    }
  })

  return (
    <group ref={group} position={[0, 0, 20]}>
      <mesh ref={mesh} position={[0, 0.9, 0]} castShadow>
        <capsuleGeometry args={[0.45, 1.0, 4, 12]} />
        <meshStandardMaterial color="#4a7a9a" />
      </mesh>
      <mesh position={[0, 1.75, 0]} castShadow>
        <sphereGeometry args={[0.32, 12, 10]} />
        <meshStandardMaterial color="#d4a985" />
      </mesh>
      <pointLight ref={light} intensity={2} distance={14} color="#ffe8c0" />
      <PerspectiveCamera makeDefault position={[0, 8, 30]} fov={60} />
    </group>
  )
}
