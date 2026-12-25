import { Canvas } from '@react-three/fiber'
import { World } from './game/World'
import { Game } from './ui/Game'
import { useGame } from './game/store'
import './index.css'

function SceneWrapper() {
  const screen = useGame((s) => s.screen)
  if (screen === 'menu') return null
  return (
    <div className="scene-container">
      <Canvas shadows camera={{ position: [0, 8, 30], fov: 60 }} dpr={[1, 2]}>
        <color attach="background" args={['#a8c4c0']} />
        <World />
      </Canvas>
    </div>
  )
}

export default function App() {
  return (
    <>
      <SceneWrapper />
      <Game />
    </>
  )
}
