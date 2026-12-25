import { useEffect } from 'react'
import { useGame } from '../game/store'
import { RESOURCES } from '../game/data'
import { MainMenu } from './MainMenu'
import { Hud } from './Hud'
import { PauseMenu } from './PauseMenu'
import { Inspector } from './Inspector'
import { MapPanel } from './MapPanel'
import { JournalPanel } from './JournalPanel'
import { GameOver } from './GameOver'

function SimulationDriver() {
  const tick = useGame((s) => s.tick)
  const screen = useGame((s) => s.screen)
  const paused = useGame((s) => s.paused)
  const ended = useGame((s) => s.ended)

  useEffect(() => {
    if (screen !== 'playing' || paused || ended) return
    let raf = 0
    let last = performance.now()
    const loop = (t: number) => {
      const dt = Math.min(0.1, (t - last) / 1000)
      last = t
      tick(dt)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [screen, paused, ended, tick])

  return null
}

function HudHotkeys() {
  const setPanel = useGame((s) => s.setPanel)
  const togglePause = useGame((s) => s.togglePause)
  const activePanel = useGame((s) => s.activePanel)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (useGame.getState().screen !== 'playing') return
      if (e.code === 'Escape') {
        if (activePanel) setPanel(null)
        else togglePause()
      }
      if (!activePanel) {
        if (e.code === 'KeyM') setPanel('map')
        if (e.code === 'KeyJ') setPanel('journal')
        if (e.code === 'KeyR') setPanel('research')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setPanel, togglePause, activePanel])

  return null
}

export function Game() {
  const screen = useGame((s) => s.screen)
  const activePanel = useGame((s) => s.activePanel)

  return (
    <div className="game-root">
      <SimulationDriver />
      <HudHotkeys />
      {screen === 'menu' && <MainMenu />}
      {screen === 'playing' && (
        <>
          <Hud />
          {activePanel === 'inspector' && <Inspector />}
          {activePanel === 'map' && <MapPanel />}
          {activePanel === 'journal' && <JournalPanel />}
          <PauseMenu />
          <GameOver />
          <InventoryStrip />
        </>
      )}
    </div>
  )
}

function InventoryStrip() {
  const inventory = useGame((s) => s.inventory)
  return (
    <div className="inventory-strip">
      {RESOURCES.map((r) => (
        <div key={r.id} className="inv-slot" title={r.name}>
          <span className="inv-count">{inventory[r.id]}</span>
          <span className="inv-label">{r.name.split(' ')[0]}</span>
        </div>
      ))}
    </div>
  )
}
