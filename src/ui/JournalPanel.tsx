import { useGame } from '../game/store'
import { DISEASES } from '../game/data'

export function JournalPanel() {
  const setPanel = useGame((s) => s.setPanel)
  const journal = useGame((s) => s.journal)
  const knownDiseases = useGame((s) => s.knownDiseases)
  const currentEvents = useGame((s) => s.currentEvents)

  return (
    <div className="panel-overlay side-panel">
      <div className="panel-card journal-panel">
        <div className="panel-head">
          <h3>Field Journal</h3>
          <button className="close-btn" onClick={() => setPanel(null)}>✕</button>
        </div>

        <h4>Active environmental events</h4>
        {currentEvents.length === 0 && <p className="muted">No active events.</p>}
        <ul className="event-list">
          {currentEvents.map((e) => (
            <li key={e.id}>{e.label}</li>
          ))}
        </ul>

        <h4>Identified diseases ({knownDiseases.length}/{DISEASES.length})</h4>
        <ul className="disease-list">
          {DISEASES.filter((d) => knownDiseases.includes(d.id)).map((d) => (
            <li key={d.id}>
              <strong>{d.name}</strong>
              <p className="muted small">{d.description}</p>
            </li>
          ))}
        </ul>
        {knownDiseases.length === 0 && <p className="muted">Examine ailing plants to identify diseases.</p>}

        <h4>Log</h4>
        <div className="journal-entries">
          {journal.slice().reverse().map((e, i) => (
            <p key={i} className="journal-entry"><span className="journal-day">Day {e.day}</span> — {e.text}</p>
          ))}
        </div>
      </div>
    </div>
  )
}
