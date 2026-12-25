import { useState } from 'react'
import { useGame } from '../game/store'
import { getSpecies, getDisease, TREATMENTS, SYMPTOM_LABELS, DISEASES } from '../game/data'
import { observedSymptoms, diagnose } from '../game/world'
import type { ResourceId } from '../game/types'
import { RESOURCES } from '../game/data'

export function Inspector() {
  const inspectedPlantId = useGame((s) => s.inspectedPlantId)
  const plants = useGame((s) => s.plants)
  const inventory = useGame((s) => s.inventory)
  const knownDiseases = useGame((s) => s.knownDiseases)
  const examinePlant = useGame((s) => s.examinePlant)
  const applyDiagnosis = useGame((s) => s.applyDiagnosis)
  const treatPlant = useGame((s) => s.treatPlant)
  const inspectPlant = useGame((s) => s.inspectPlant)
  const [treatMsg, setTreatMsg] = useState<string | null>(null)

  const plant = plants.find((p) => p.id === inspectedPlantId)
  if (!plant) return null

  const species = getSpecies(plant.speciesId)
  const symptoms = plant.examined ? observedSymptoms(plant) : []
  const results = plant.examined ? diagnose(symptoms, { pollution: 30, moisture: plant.moisture }) : []
  const visibleResults = results.filter((r) => knownDiseases.includes(r.diseaseId))
  const diagnosed = getDisease(plant.diagnosedDiseaseId)

  return (
    <div className="panel-overlay side-panel">
      <div className="panel-card inspector">
        <div className="panel-head">
          <h3>{species.name}</h3>
          <button className="close-btn" onClick={() => inspectPlant(null)}>✕</button>
        </div>
        <div className="stat-row">
          <span>Health</span>
          <div className="hud-bar"><div className="hud-bar-fill" style={{ width: `${plant.health}%`, background: plant.health > 50 ? '#7adc8f' : '#e0b04d' }} /></div>
          <span>{plant.health.toFixed(0)}</span>
        </div>
        <div className="stat-row">
          <span>Soil moisture</span>
          <div className="hud-bar"><div className="hud-bar-fill" style={{ width: `${plant.moisture}%`, background: '#4d9ae0' }} /></div>
          <span>{plant.moisture.toFixed(0)}</span>
        </div>

        {!plant.examined && (
          <button className="btn-primary" onClick={() => examinePlant(plant.id)} disabled={inventory.analysis_kit < 1}>
            {inventory.analysis_kit < 1 ? 'No analysis kit' : 'Examine plant (uses 1 Analysis Kit)'}
          </button>
        )}

        {plant.examined && (
          <>
            <h4>Observed symptoms</h4>
            {symptoms.length === 0 && <p className="muted">No disease symptoms visible. The plant looks healthy.</p>}
            <ul className="symptom-list">
              {symptoms.map((s) => (
                <li key={s}>{SYMPTOM_LABELS[s]}</li>
              ))}
            </ul>

            <h4>Diagnosis</h4>
            {visibleResults.length === 0 && <p className="muted">No matching disease in your field guide yet. Examine more plants to identify diseases.</p>}
            {visibleResults.map((r) => {
              const d = DISEASES.find((x) => x.id === r.diseaseId)
              return (
                <div key={r.diseaseId} className={`diag-option ${plant.diagnosedDiseaseId === r.diseaseId ? 'selected' : ''}`}>
                  <button onClick={() => applyDiagnosis(plant.id, r.diseaseId)}>
                    {d?.name} — {r.confidence}% match
                  </button>
                  <p className="muted small">{d?.description}</p>
                </div>
              )
            })}
            {diagnosed && <p className="diag-active">Working diagnosis: {diagnosed.name}</p>}

            <h4>Treatment</h4>
            {TREATMENTS.map((t) => {
              const canAfford = Object.entries(t.cost).every(([res, qty]) => inventory[res as ResourceId] >= (qty ?? 0))
              return (
                <button
                  key={t.id}
                  className="btn-secondary treat-btn"
                  disabled={!canAfford || plant.dead}
                  onClick={() => {
                    const err = treatPlant(plant.id, t.id)
                    setTreatMsg(err ?? (t.effectiveAgainst.includes(plant.diagnosedDiseaseId ?? '') ? 'The treatment took hold. The plant is recovering.' : 'The plant perked up slightly, but the underlying disease remains.'))
                  }}
                >
                  {t.name} — {Object.entries(t.cost).map(([res, qty]) => `${qty} ${RESOURCES.find((r) => r.id === res)?.name ?? res}`).join(', ')}
                </button>
              )
            })}
            {treatMsg && <p className="treat-msg">{treatMsg}</p>}
          </>
        )}
        {plant.dead && <p className="bad">This plant has died.</p>}
      </div>
    </div>
  )
}
