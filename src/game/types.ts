export type PlantHealth = 'healthy' | 'sick' | 'critical' | 'dead'
export type RegionId =
  | 'forest'
  | 'industrial'
  | 'farmland'
  | 'waterways'
  | 'research'
  | 'residential'

export interface PlantSpecies {
  id: string
  name: string
  oxygenContribution: number // per second at full health
}

export type SymptomId =
  | 'leaf_spots'
  | 'wilting'
  | 'yellow_leaves'
  | 'white_powder'
  | 'sticky_residue'
  | 'stunted_growth'
  | 'brown_edges'
  | 'visible_pests'

export interface Disease {
  id: string
  name: string
  symptoms: SymptomId[]
  favoredConditions: {
    minPollution?: number
    minHumidity?: number
    maxMoisture?: number
  }
  description: string
}

export interface Treatment {
  id: string
  name: string
  cost: Partial<Record<ResourceId, number>>
  effectiveAgainst: string[] // disease ids
  description: string
}

export type ResourceId = 'compost' | 'fungicide' | 'pesticide' | 'clean_water' | 'filter' | 'analysis_kit'

export interface ResourceDef {
  id: ResourceId
  name: string
}

export interface PlantState {
  id: string
  speciesId: string
  region: RegionId
  position: [number, number] // x, z (y is ground)
  health: number // 0..100
  moisture: number // 0..100 soil moisture
  diagnosedDiseaseId: string | null
  diseaseId: string | null // actual hidden disease
  dead: boolean
  examined: boolean
}

export interface WorldEvent {
  id: string
  label: string
  day: number
}

export interface JournalEntry {
  day: number
  text: string
}

export interface GameState {
  screen: 'menu' | 'playing' | 'game-over'
  paused: boolean
  day: number
  elapsed: number // seconds in current day
  oxygenIndex: number // 0..100 Oxygen Survival Index
  pollution: number // 0..100 regional average
  weather: 'clear' | 'rain' | 'drought' | 'heatwave'
  difficulty: 'adaptive'
  plants: PlantState[]
  inventory: Record<ResourceId, number>
  knownDiseases: string[]
  currentEvents: WorldEvent[]
  journal: JournalEntry[]
  score: number
  deaths: number
  activePanel: null | 'map' | 'journal' | 'research' | 'inspector'
  inspectedPlantId: string | null
  nearPlantId: string | null
  playerRegion: RegionId
  ended: boolean
  endingReason: string | null
  resourcesSpent: number
  plantsHealed: number
}
