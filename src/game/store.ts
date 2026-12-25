import { create } from 'zustand'
import type { GameState, PlantState, RegionId, ResourceId, WorldEvent } from './types'
import { DAY_LENGTH, createPlants, diagnose, observedSymptoms } from './world'
import { getSpecies, getTreatment, RESOURCES } from './data'

const REGION_POLLUTION: Record<RegionId, number> = {
  forest: 8,
  industrial: 78,
  farmland: 30,
  waterways: 22,
  research: 12,
  residential: 35,
}

function emptyInventory(): Record<ResourceId, number> {
  return { compost: 2, fungicide: 1, pesticide: 1, clean_water: 3, filter: 0, analysis_kit: 1 }
}

export interface Store extends GameState {
  startGame: () => void
  returnToMenu: () => void
  togglePause: () => void
  setPanel: (p: GameState['activePanel']) => void
  setNearPlant: (id: string | null) => void
  inspectPlant: (id: string | null) => void
  tick: (dt: number) => void
  examinePlant: (id: string) => void
  applyDiagnosis: (plantId: string, diseaseId: string) => void
  treatPlant: (plantId: string, treatmentId: string) => string | null
  restartRun: () => void
  markJournal: (text: string) => void
}

let eventIdCounter = 0

function rollEvent(day: number, pollution: number): WorldEvent | null {
  const roll = Math.random()
  if (day >= 3 && roll < 0.1 + pollution * 0.003) {
    const options: { id: string; label: string }[] = [
      { id: 'toxin_wave', label: 'Toxin wave from the Ironworks raises pollution' },
      { id: 'spore_carrier', label: 'Spore-carrying wind sweeps the valley' },
      { id: 'heat_spike', label: 'An unseasonal heat spike stresses vegetation' },
    ]
    return { id: `evt-${eventIdCounter++}`, day, label: options[Math.floor(roll * 10) % options.length].label }
  }
  return null
}

export const useGame = create<Store>((set, get) => ({
  screen: 'menu',
  paused: false,
  day: 1,
  elapsed: 0,
  oxygenIndex: 72,
  pollution: 30,
  weather: 'clear',
  difficulty: 'adaptive',
  plants: [],
  inventory: emptyInventory(),
  knownDiseases: [],
  currentEvents: [],
  journal: [],
  score: 0,
  deaths: 0,
  activePanel: null,
  inspectedPlantId: null,
  nearPlantId: null,
  playerRegion: 'research',
  ended: false,
  endingReason: null,
  resourcesSpent: 0,
  plantsHealed: 0,

  startGame: () =>
    set({
      screen: 'playing',
      paused: false,
      day: 1,
      elapsed: 0,
      oxygenIndex: 72,
      pollution: 30,
      weather: 'clear',
      plants: createPlants(),
      inventory: emptyInventory(),
      knownDiseases: [],
      currentEvents: [],
      journal: [{ day: 1, text: 'Field log opened. Valley vegetation is already weakening near the Ironworks.' }],
      score: 0,
      deaths: 0,
      activePanel: null,
      inspectedPlantId: null,
      nearPlantId: null,
      playerRegion: 'research',
      ended: false,
      endingReason: null,
      resourcesSpent: 0,
      plantsHealed: 0,
    }),

  restartRun: () => get().startGame(),

  returnToMenu: () => set({ screen: 'menu', paused: false, activePanel: null, inspectedPlantId: null }),

  togglePause: () => set((s) => ({ paused: !s.paused })),

  setPanel: (p) => set({ activePanel: p, paused: p !== null }),

  setNearPlant: (id) => set({ nearPlantId: id }),

  inspectPlant: (id) => set({ activePanel: id ? 'inspector' : null, inspectedPlantId: id }),

  markJournal: (text) =>
    set((s) => ({ journal: [...s.journal, { day: s.day, text }] })),

  examinePlant: (id) => {
    const s = get()
    const plant = s.plants.find((p) => p.id === id)
    if (!plant || plant.examined) return
    const symptoms = observedSymptoms(plant)
    const results = diagnose(symptoms, { pollution: REGION_POLLUTION[plant.region], moisture: plant.moisture })
    const newKnown = results.map((r) => r.diseaseId).filter((d) => !s.knownDiseases.includes(d))
    set({
      plants: s.plants.map((p) => (p.id === id ? { ...p, examined: true } : p)),
      knownDiseases: [...s.knownDiseases, ...newKnown],
      score: s.score + 15,
      journal: [
        ...s.journal,
        {
          day: s.day,
          text: results.length
            ? `Examined ${getSpecies(plant.speciesId).name} (${plant.id}): symptoms suggest ${results[0].diseaseId.replace(/_/g, ' ')} (${results[0].confidence}% match).`
            : `Examined ${getSpecies(plant.speciesId).name} (${plant.id}): no conclusive disease evidence found.`,
        },
      ],
    })
  },

  applyDiagnosis: (plantId, diseaseId) =>
    set((s) => ({
      plants: s.plants.map((p) => (p.id === plantId ? { ...p, diagnosedDiseaseId: diseaseId } : p)),
      score: s.score + 10,
    })),

  treatPlant: (plantId, treatmentId) => {
    const s = get()
    const plant = s.plants.find((p) => p.id === plantId)
    const treatment = getTreatment(treatmentId)
    if (!plant || !treatment || plant.dead) return 'This plant is beyond saving.'
    for (const [res, qty] of Object.entries(treatment.cost)) {
      if (s.inventory[res as ResourceId] < (qty ?? 0)) {
        const r = RESOURCES.find((x) => x.id === res)
        return `Not enough ${r?.name ?? res}.`
      }
    }
    const effective = plant.diagnosedDiseaseId
      ? treatment.effectiveAgainst.includes(plant.diagnosedDiseaseId)
      : false
    // Deduct resources
    const inventory = { ...s.inventory }
    for (const [res, qty] of Object.entries(treatment.cost)) {
      inventory[res as ResourceId] -= qty ?? 0
    }
    let plants: PlantState[]
    if (effective) {
      plants = s.plants.map((p) =>
        p.id === plantId ? { ...p, health: Math.min(100, p.health + 55), diseaseId: null, diagnosedDiseaseId: null } : p,
      )
    } else {
      // Wrong treatment: small comfort effect only, disease persists.
      plants = s.plants.map((p) => (p.id === plantId ? { ...p, health: Math.min(100, p.health + 8) } : p))
    }
    set({
      inventory,
      plants,
      resourcesSpent: s.resourcesSpent + 1,
      plantsHealed: effective ? s.plantsHealed + 1 : s.plantsHealed,
      score: s.score + (effective ? 40 : 0),
      journal: [
        ...s.journal,
        {
          day: s.day,
          text: effective
            ? `Treatment successful on plant ${plantId}: the disease was halted.`
            : `Treatment applied to plant ${plantId}, but it did not address the actual disease.`,
        },
      ],
    })
    return null
  },

  tick: (dt) => {
    const s = get()
    if (s.screen !== 'playing' || s.paused || s.ended) return

    let elapsed = s.elapsed + dt
    let day = s.day
    let dayRolled = false
    if (elapsed >= DAY_LENGTH) {
      elapsed -= DAY_LENGTH
      day += 1
      dayRolled = true
    }

    // ---- Plant simulation: disease, moisture, health ----
    let oxygenGain = 0
    let newlyDead = 0
    let healed = 0
    const plants = s.plants.map((p) => {
      if (p.dead) return p
      const species = getSpecies(p.speciesId)
      const weather = s.weather
      // Moisture drift
      let moisture = p.moisture
      if (weather === 'rain') moisture += dt * 1.2
      else if (weather === 'drought' || weather === 'heatwave') moisture -= dt * 1.6
      else moisture -= dt * 0.25
      moisture = Math.max(0, Math.min(100, moisture))

      // Pollution pressure by region
      const regionPol = REGION_POLLUTION[p.region]
      const polPressure = regionPol > 50 ? 0.35 : regionPol > 25 ? 0.12 : 0.02

      let health = p.health
      if (p.diseaseId) {
        health -= dt * 0.28 * (weather === 'heatwave' ? 1.5 : 1)
      }
      health -= dt * polPressure * 0.1
      if (moisture < 12) health -= dt * 0.35
      else if (moisture > 40 && !p.diseaseId) health += dt * 0.06
      health = Math.max(0, Math.min(100, health))

      oxygenGain += (species.oxygenContribution * health) / 100

      if (health <= 0) {
        newlyDead++
        return { ...p, dead: true, health: 0 }
      }
      if (health > 75 && !p.diseaseId && !p.dead) healed++
      return { ...p, health, moisture }
    })

    // ---- Weather / events ----
    let weather = s.weather
    let currentEvents = s.currentEvents
    let journal = s.journal
    let pollution = s.pollution
    if (dayRolled) {
      const evt = rollEvent(day, pollution)
      currentEvents = evt ? [...currentEvents.slice(-4), evt] : currentEvents
      if (evt) journal = [...journal, { day, text: `Day ${day}: ${evt.label}.` }]
      const wroll = Math.random()
      weather = wroll < 0.55 ? 'clear' : wroll < 0.75 ? 'rain' : wroll < 0.9 ? 'drought' : 'heatwave'
      journal = weather !== s.weather ? [...journal, { day, text: `The weather turned: ${weather}.` }] : journal
    }
    // Pollution creeps up unless plants thrive; industrial share drives it.
    const healthyShare = plants.length ? plants.filter((p) => !p.dead && p.health > 60).length / plants.length : 0
    pollution = Math.max(0, Math.min(100, pollution + dt * (0.02 - healthyShare * 0.015)))

    // ---- Oxygen Survival Index: derived from live ecosystem output ----
    const plantOxygen = oxygenGain
    const deadShare = plants.length ? plants.filter((p) => p.dead).length / plants.length : 0
    const target = Math.max(0, Math.min(100, 30 + plantOxygen * 2.2 - pollution * 0.18 + (1 - deadShare) * 22))
    const oxygenIndex = s.oxygenIndex + (target - s.oxygenIndex) * Math.min(1, dt * 0.08)

    const deaths = s.deaths + newlyDead
    const ended: boolean = s.ended || oxygenIndex <= 5 || (plants.length > 0 && plants.every((p) => p.dead))
    let endingReason: string | null = s.endingReason
    if (!s.ended && ended) {
      endingReason =
        oxygenIndex <= 5
          ? 'The Oxygen Survival Index reached zero. The valley can no longer sustain you.'
          : 'Every plant in Verdant Valley has died. With no vegetation left, the air runs out.'
    }
    if (ended) journal = [...journal, { day, text: 'FINAL ENTRY: ecological collapse confirmed.' }]

    set({
      elapsed,
      day,
      plants,
      weather,
      currentEvents,
      journal,
      pollution,
      oxygenIndex,
      deaths,
      ended,
      endingReason,
      score: ended ? s.score + Math.round(oxygenIndex * 10) + (day * 25) : s.score,
    })
  },
}))
