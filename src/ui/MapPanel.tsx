import { useGame } from '../game/store'
import { REGIONS } from '../game/world'

export function MapPanel() {
  const setPanel = useGame((s) => s.setPanel)
  const plants = useGame((s) => s.plants)
  const playerRegion = useGame((s) => s.playerRegion)

  // Map coordinates: world spans roughly -150..150; project to 0..100%
  const toMap = (x: number, z: number) => ({
    left: `${((x + 150) / 300) * 100}%`,
    top: `${((z + 150) / 300) * 100}%`,
  })

  return (
    <div className="panel-overlay side-panel">
      <div className="panel-card map-panel">
        <div className="panel-head">
          <h3>Verdant Valley — Survey Map</h3>
          <button className="close-btn" onClick={() => setPanel(null)}>✕</button>
        </div>
        <div className="map-canvas">
          {REGIONS.map((r) => {
            const pos = toMap(r.center[0], r.center[1])
            const size = `${(r.radius / 300) * 200}%`
            return (
              <div
                key={r.id}
                className={`map-region ${playerRegion === r.id ? 'current' : ''}`}
                style={{ ...pos, width: size, height: size, borderColor: r.color }}
                title={r.name}
              >
                <span>{r.name}</span>
              </div>
            )
          })}
          {plants.filter((p) => p.dead).map((p) => (
            <div key={p.id} className="map-plant dead" style={toMap(p.position[0], p.position[1])} />
          ))}
          {plants.filter((p) => !p.dead && p.health <= 60).map((p) => (
            <div key={p.id} className="map-plant sick" style={toMap(p.position[0], p.position[1])} />
          ))}
          {plants.filter((p) => !p.dead && p.health > 60).map((p) => (
            <div key={p.id} className="map-plant healthy" style={toMap(p.position[0], p.position[1])} />
          ))}
        </div>
        <div className="map-legend">
          <span><i className="dot healthy" /> Healthy</span>
          <span><i className="dot sick" /> Ailing</span>
          <span><i className="dot dead" /> Lost</span>
        </div>
      </div>
    </div>
  )
}
