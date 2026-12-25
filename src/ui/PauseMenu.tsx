import { useGame } from '../game/store'

export function PauseMenu() {
  const paused = useGame((s) => s.paused)
  const activePanel = useGame((s) => s.activePanel)
  const togglePause = useGame((s) => s.togglePause)
  const returnToMenu = useGame((s) => s.returnToMenu)

  if (!paused || activePanel) return null
  return (
    <div className="panel-overlay">
      <div className="panel-card">
        <h2>Paused</h2>
        <button className="btn-primary" onClick={togglePause}>Resume</button>
        <button className="btn-secondary" onClick={returnToMenu}>Quit to Menu</button>
      </div>
    </div>
  )
}
