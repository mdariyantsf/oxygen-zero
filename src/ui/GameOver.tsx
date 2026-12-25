import { useGame } from '../game/store'

export function GameOver() {
  const ended = useGame((s) => s.ended)
  const endingReason = useGame((s) => s.endingReason)
  const day = useGame((s) => s.day)
  const score = useGame((s) => s.score)
  const plantsHealed = useGame((s) => s.plantsHealed)
  const resourcesSpent = useGame((s) => s.resourcesSpent)
  const deaths = useGame((s) => s.deaths)
  const plants = useGame((s) => s.plants)
  const oxygenIndex = useGame((s) => s.oxygenIndex)
  const restartRun = useGame((s) => s.restartRun)
  const returnToMenu = useGame((s) => s.returnToMenu)

  if (!ended) return null

  const survivors = plants.filter((p) => !p.dead).length
  return (
    <div className="panel-overlay">
      <div className="panel-card game-over-card">
        <h2>Ecological Collapse</h2>
        <p className="ending-reason">{endingReason}</p>
        <div className="report-grid">
          <div><span className="report-label">Days survived</span><span className="report-value">{day}</span></div>
          <div><span className="report-label">Final Oxygen Index</span><span className="report-value">{oxygenIndex.toFixed(1)}</span></div>
          <div><span className="report-label">Plants healed</span><span className="report-value">{plantsHealed}</span></div>
          <div><span className="report-label">Treatments applied</span><span className="report-value">{resourcesSpent}</span></div>
          <div><span className="report-label">Plants lost</span><span className="report-value">{deaths}</span></div>
          <div><span className="report-label">Survivors</span><span className="report-value">{survivors} / {plants.length}</span></div>
        </div>
        <div className="final-score">Final Score: {score}</div>
        <button className="btn-primary" onClick={restartRun}>Try Again</button>
        <button className="btn-secondary" onClick={returnToMenu}>Main Menu</button>
      </div>
    </div>
  )
}
