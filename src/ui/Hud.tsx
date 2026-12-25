import { useGame } from '../game/store'
import { regionName } from '../game/world'

export function Hud() {
  const oxygenIndex = useGame((s) => s.oxygenIndex)
  const pollution = useGame((s) => s.pollution)
  const day = useGame((s) => s.day)
  const weather = useGame((s) => s.weather)
  const plants = useGame((s) => s.plants)
  const playerRegion = useGame((s) => s.playerRegion)
  const nearPlantId = useGame((s) => s.nearPlantId)
  const inspectPlant = useGame((s) => s.inspectPlant)
  const activePanel = useGame((s) => s.activePanel)
  const setPanel = useGame((s) => s.setPanel)
  const paused = useGame((s) => s.paused)

  if (paused && !activePanel) return null

  const alive = plants.filter((p) => !p.dead)
  const healthy = alive.filter((p) => p.health > 60).length
  const sick = alive.filter((p) => p.health <= 60).length
  const dead = plants.length - alive.length
  const oxygenColor = oxygenIndex > 55 ? '#7adc8f' : oxygenIndex > 25 ? '#e0b04d' : '#e05a4d'

  return (
    <>
      <div className="hud-top">
        <div className="hud-block">
          <div className="hud-label">Oxygen Survival Index</div>
          <div className="hud-bar">
            <div className="hud-bar-fill" style={{ width: `${oxygenIndex}%`, background: oxygenColor }} />
          </div>
          <div className="hud-value" style={{ color: oxygenColor }}>{oxygenIndex.toFixed(1)}</div>
        </div>
        <div className="hud-block">
          <div className="hud-label">Pollution</div>
          <div className="hud-bar">
            <div className="hud-bar-fill" style={{ width: `${pollution}%`, background: '#b07a4d' }} />
          </div>
          <div className="hud-value">{pollution.toFixed(0)}</div>
        </div>
        <div className="hud-block">
          <div className="hud-label">Day {day}</div>
          <div className="hud-value">{weather}</div>
        </div>
        <div className="hud-block">
          <div className="hud-label">{regionName(playerRegion)}</div>
          <div className="hud-sub">
            <span className="ok">▲ {healthy} healthy</span>
            <span className="warn">● {sick} ailing</span>
            <span className="bad">✕ {dead} lost</span>
          </div>
        </div>
      </div>

      <div className="hud-buttons">
        <button onClick={() => setPanel('map')}>Map (M)</button>
        <button onClick={() => setPanel('journal')}>Journal (J)</button>
      </div>

      {nearPlantId && (
        <div className="interact-prompt">
          <button onClick={() => inspectPlant(nearPlantId)}>Examine plant</button>
        </div>
      )}
    </>
  )
}
