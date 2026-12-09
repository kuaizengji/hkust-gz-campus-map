import snapshot from './phase2.json'
import type { Category, Point, Ring } from './campus'

export type CampusScope = 'all' | 'phase1' | 'phase2'
export type ConstructionStatus = 'complete' | 'construction'

type PhaseBuilding = {
  id: string
  code: string
  name: string
  en: string
  category: Category
  status: ConstructionStatus
  overview: boolean
  point: Point
  description: string
  source: string
  aliases: string[]
  footprints: readonly (readonly Ring[])[]
  height?: number
  floors?: number
  permit?: string
}

export const phaseTwo = snapshot as unknown as {
  asOf: string
  plan: string
  publicNotice: string
  phaseOneReference: string
  ranges: readonly (readonly Ring[])[]
  bounds: readonly [Point, Point]
  buildings: readonly PhaseBuilding[]
}

export const phaseBuildingsById = new Map(phaseTwo.buildings.map((building) => [building.id, building]))

export const scopes: { id: CampusScope; name: string }[] = [
  { id: 'all', name: '全校' },
  { id: 'phase1', name: '一期' },
  { id: 'phase2', name: '二期' },
]

export const statusLabels: Record<ConstructionStatus, string> = {
  complete: '已完工',
  construction: '在建',
}

export const phaseColors = {
  boundary: '#996600',
  area: '#d4aa50',
  construction: '#c29748',
  complete: '#003366',
}
