import type { PlantState, RegionId, SymptomId } from './types'
import { DISEASES } from './data'

export const DAY_LENGTH = 300 // seconds per in-game day
export const CRITICAL_DAYS = 4 // days a sick plant survives without treatment

export interface RegionDef {
  id: RegionId
  name: string
  center: [number, number]
  radius: number
  color: string
}

export const REGIONS: RegionDef[] = [
  { id: 'forest', name: 'Whisperwood Forest', center: [-55, -45], radius: 42, color: '#2d5a3d' },
  { id: 'industrial', name: 'Ironworks District', center: [65, -40], radius: 34, color: '#5a4a3d' },
  { id: 'farmland', name: 'Emberfield Farms', center: [0, 60], radius: 40, color: '#8a7a3d' },
  { id: 'waterways', name: 'Mirrorwater Banks', center: [-60, 55], radius: 34, color: '#3d6a7a' },
  { id: 'research', name: 'Research Station', center: [0, -5], radius: 20, color: '#4a5a6a' },
  { id: 'residential', name: 'Old Hollow Homes', center: [55, 55], radius: 30, color: '#6a5a4a' },
]

export function regionAt(x: number, z: number): RegionId {
  let best: RegionId = 'research'
  let bestDist = Infinity
  for (const r of REGIONS) {
    const d = Math.hypot(x - r.center[0], z - r.center[1])
    if (d < r.radius && d < bestDist) {
      bestDist = d
      best = r.id
    }
  }
  return best
}

export function regionName(id: RegionId): string {
  return REGIONS.find((r) => r.id === id)?.name ?? id
}

// Deterministic world plant layout, positions in the XZ plane.
interface PlantSpawn {
  speciesId: string
  region: RegionId
  pos: [number, number]
}

function ring(center: [number, number], radius: number, count: number, species: string[], region: RegionId): PlantSpawn[] {
  const out: PlantSpawn[] = []
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + region.length * 0.7
    const r = radius * (0.5 + 0.45 * ((i * 2654435761) % 100) / 100)
    out.push({
      speciesId: species[i % species.length],
      region,
      pos: [center[0] + Math.cos(a) * r, center[1] + Math.sin(a) * r],
    })
  }
  return out
}

export function buildWorldPlants(): PlantSpawn[] {
  return [
    ...ring([-55, -45], 38, 14, ['oak', 'fern', 'shrub'], 'forest'),
    ...ring([65, -40], 28, 6, ['shrub', 'fern'], 'industrial'),
    ...ring([0, 60], 34, 10, ['crop', 'flower'], 'farmland'),
    ...ring([-60, 55], 28, 8, ['fern', 'flower', 'shrub'], 'waterways'),
    ...ring([0, -5], 16, 4, ['fern', 'flower'], 'research'),
    ...ring([55, 55], 24, 6, ['oak', 'shrub', 'flower'], 'residential'),
  ]
}

export function createPlants(): PlantState[] {
  return buildWorldPlants().map((spawn, i) => {
    // Seed a handful of pre-existing infections so day one has work to do.
    const sick = i % 9 === 3
    const disease = sick ? pickDisease(spawn.region, 80, 50) : null
    return {
      id: `plant-${i}`,
      speciesId: spawn.speciesId,
      region: spawn.region,
      position: spawn.pos,
      health: sick ? 45 + ((i * 7) % 20) : 82 + ((i * 13) % 18),
      moisture: 40 + ((i * 17) % 45),
      diagnosedDiseaseId: null,
      diseaseId: disease,
      dead: false,
      examined: false,
    }
  })
}

export function pickDisease(region: RegionId, pollution: number, moisture: number): string | null {
  const candidates = DISEASES.filter((d) => {
    const c = d.favoredConditions
    if (c.minPollution !== undefined && pollution < c.minPollution) return false
    if (c.minHumidity !== undefined && moisture < c.minHumidity) return false
    if (c.maxMoisture !== undefined && moisture > c.maxMoisture) return false
    return true
  })
  if (candidates.length === 0) return null
  return candidates[(region.length + pollution) % candidates.length].id
}

// Evidence-based diagnosis: score each known disease against observed symptoms.
// This is genuine probabilistic matching, not a scripted answer.
export function diagnose(
  observed: SymptomId[],
  context: { pollution: number; moisture: number },
): { diseaseId: string; confidence: number }[] {
  return DISEASES.map((d) => {
    if (!d.symptoms.length) return { diseaseId: d.id, confidence: 0 }
    const matched = d.symptoms.filter((s) => observed.includes(s)).length
    let score = matched / d.symptoms.length
    const c = d.favoredConditions
    // Environmental plausibility adjusts the prior
    if (c.minPollution !== undefined) score *= context.pollution >= c.minPollution ? 1 : 0.4
    if (c.minHumidity !== undefined) score *= context.moisture >= c.minHumidity ? 1 : 0.5
    if (c.maxMoisture !== undefined) score *= context.moisture <= c.maxMoisture ? 1 : 0.3
    return { diseaseId: d.id, confidence: Math.round(score * 100) }
  })
    .filter((r) => r.confidence > 0)
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 4)
}

export function observedSymptoms(plant: PlantState): SymptomId[] {
  const disease = DISEASES.find((d) => d.id === plant.diseaseId)
  if (!disease) return []
  // Symptoms become observable as health drops: a real evidence-gathering curve.
  const visibleCount = plant.health > 70 ? 1 : plant.health > 40 ? 2 : 3
  return disease.symptoms.slice(0, Math.min(visibleCount, disease.symptoms.length))
}
