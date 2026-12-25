import type { Disease, PlantSpecies, ResourceDef, Treatment, SymptomId } from './types'

export const SPECIES: PlantSpecies[] = [
  { id: 'fern', name: 'Valley Fern', oxygenContribution: 0.05 },
  { id: 'oak', name: 'Verdant Oak', oxygenContribution: 0.12 },
  { id: 'flower', name: 'Emberbloom', oxygenContribution: 0.03 },
  { id: 'shrub', name: 'Silver Shrub', oxygenContribution: 0.06 },
  { id: 'crop', name: 'Golden Grain', oxygenContribution: 0.04 },
]

export const DISEASES: Disease[] = [
  {
    id: 'root_rot',
    name: 'Root Rot',
    symptoms: ['wilting', 'yellow_leaves', 'stunted_growth'],
    favoredConditions: { minHumidity: 70 },
    description: 'Fungal decay of the root system, thriving in saturated soil.',
  },
  {
    id: 'leaf_blight',
    name: 'Leaf Blight',
    symptoms: ['leaf_spots', 'brown_edges', 'wilting'],
    favoredConditions: { minPollution: 40 },
    description: 'Bacterial blight that spreads fastest in polluted air.',
  },
  {
    id: 'powdery_mildew',
    name: 'Powdery Mildew',
    symptoms: ['white_powder', 'stunted_growth', 'yellow_leaves'],
    favoredConditions: { minHumidity: 55 },
    description: 'A white fungal coating that blocks photosynthesis.',
  },
  {
    id: 'scale_infection',
    name: 'Scale Infestation',
    symptoms: ['sticky_residue', 'visible_pests', 'yellow_leaves'],
    favoredConditions: {},
    description: 'Sap-sucking insects that drain a plant over days.',
  },
  {
    id: 'smog_scorch',
    name: 'Smog Scorch',
    symptoms: ['brown_edges', 'leaf_spots', 'stunted_growth'],
    favoredConditions: { minPollution: 55 },
    description: 'Chemical burn from airborne industrial toxins.',
  },
  {
    id: 'drought_stress',
    name: 'Drought Stress',
    symptoms: ['wilting', 'brown_edges'],
    favoredConditions: { maxMoisture: 25 },
    description: 'Dehydration. The plant cannot draw enough water from the soil.',
  },
]

export const TREATMENTS: Treatment[] = [
  {
    id: 'compost',
    name: 'Compost Dressing',
    cost: { compost: 1 },
    effectiveAgainst: ['drought_stress'],
    description: 'Restores soil nutrients and moisture retention.',
  },
  {
    id: 'fungicide',
    name: 'Fungicide Spray',
    cost: { fungicide: 1 },
    effectiveAgainst: ['root_rot', 'powdery_mildew', 'leaf_blight'],
    description: 'Broad-spectrum antifungal treatment.',
  },
  {
    id: 'pesticide',
    name: 'Insecticide',
    cost: { pesticide: 1 },
    effectiveAgainst: ['scale_infection'],
    description: 'Eliminates sap-sucking pests on contact.',
  },
  {
    id: 'clean_water',
    name: 'Clean Watering',
    cost: { clean_water: 1 },
    effectiveAgainst: ['drought_stress', 'smog_scorch'],
    description: 'Flushes toxins and rehydrates the root zone.',
  },
]

export const RESOURCES: ResourceDef[] = [
  { id: 'compost', name: 'Compost' },
  { id: 'fungicide', name: 'Fungicide' },
  { id: 'pesticide', name: 'Pesticide' },
  { id: 'clean_water', name: 'Clean Water' },
  { id: 'filter', name: 'Air Filter' },
  { id: 'analysis_kit', name: 'Analysis Kit' },
]

export const SYMPTOM_LABELS: Record<SymptomId, string> = {
  leaf_spots: 'Dark spots on leaves',
  wilting: 'Wilting / drooping',
  yellow_leaves: 'Yellowing leaves',
  white_powder: 'White powder coating',
  sticky_residue: 'Sticky residue on stems',
  stunted_growth: 'Stunted growth',
  brown_edges: 'Brown leaf edges',
  visible_pests: 'Visible pests',
}

export function getSpecies(id: string): PlantSpecies {
  return SPECIES.find((s) => s.id === id) ?? SPECIES[0]
}

export function getDisease(id: string | null): Disease | undefined {
  if (!id) return undefined
  return DISEASES.find((d) => d.id === id)
}

export function getTreatment(id: string): Treatment | undefined {
  return TREATMENTS.find((t) => t.id === id)
}
