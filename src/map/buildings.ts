import { Float32BufferAttribute, Group, Mesh } from 'three'
import type { Material } from 'three'
import { areaCenter, buildingModel, residenceWings } from '../data/campus'
import type { Area, Point, Ring } from '../data/campus'
import { flatGeometry, inArea, openRing, surfaceGeometry } from './geometry'
import { buildingFinishes } from './finishes'
import type { Finish } from './finishes'
import { activityCenter, administration, lectureHalls, library } from './landmarks'
import { grandstand, sportsHall } from './sports'
import { axisAt, detailMaterial, edges, Parts } from './modelParts'

type Elevation = number | ((point: Point) => number)
export type Envelope = {
  ring: Ring
  rings: readonly Ring[]
  height: number
  parts: Parts
  walls: (rings: readonly Ring[], low: Elevation, high: Elevation, floors: number, finish: Finish, loop?: boolean) => void
  cap: (rings: readonly Ring[], y: number, color: string) => void
}

const elevation = (value: Elevation, p: Point) => typeof value === 'number' ? value : value(p)

export function createBuildingMeshes(materials: Set<Material>) {
  const finishes = buildingFinishes(materials)
  const trim = detailMaterial(materials)

  function build(area: Area, context = false): Group {
    const group = new Group()
    const wings = residenceWings(area)
    if (wings.length) {
      for (const part of wings) group.add(build(part, context))
      return group
    }
    const { style, height, floors } = buildingModel(area)
    const rings = area.rings, ring = rings[0]
    const parts = new Parts()
    const facades = new Map<Finish, { positions: number[], uv: number[] }>()

    function walls(rings: readonly Ring[], low: Elevation, high: Elevation, count: number, finish: Finish, loop = true) {
      const { period } = finishes.wall(finish)
      const batch = facades.get(finish) ?? { positions: [], uv: [] }
      facades.set(finish, batch)
      for (const ring of rings) {
        const points = openRing(ring)
        let u = 0
        for (let i = 0; i < points.length - (loop ? 0 : 1); i++) {
          const a = points[i], b = points[(i + 1) % points.length]
          const bottomA = elevation(low, a), bottomB = elevation(low, b)
          const topA = elevation(high, a), topB = elevation(high, b)
          const next = u + Math.hypot(b[0] - a[0], b[1] - a[1]) / period
          // Keep the floor lines level above an arched opening.
          const v = (h: number) => typeof low === 'function' && typeof high === 'number' ? h / high * count : 0
          batch.positions.push(
            a[0], bottomA, a[1], b[0], bottomB, b[1], a[0], topA, a[1],
            a[0], topA, a[1], b[0], bottomB, b[1], b[0], topB, b[1],
          )
          batch.uv.push(u, v(bottomA), next, v(bottomB), u, count, u, count, next, v(bottomB), next, count)
          u = next
        }
      }
    }

    function cap(rings: readonly Ring[], y: number, color: string) {
      const roof = new Mesh(surfaceGeometry(rings, y), finishes.roof(color))
      roof.castShadow = !context
      roof.receiveShadow = true
      group.add(roof)
    }

    const envelope = { parts, walls, cap, ring, rings, height }
    if (context) {
      walls(rings, 0, height, floors, 'utility')
      cap(rings, height, '#d1d9d6')
    } else if (style === 'admin') administration(envelope)
    else if (style === 'library') library(envelope)
    else if (style === 'activity') activityCenter(envelope)
    else if (style === 'halls') lectureHalls(envelope)
    else if (area.tags.building === 'gym') sportsHall(envelope, group, materials)
    else if (area.tags.building === 'grandstand') grandstand(envelope)
    else if (style === 'academic' || style === 'residential') {
      tower(envelope, floors, style)
    } else {
      walls(rings, 0, height, floors, style)
      cap(rings, height, '#d5d8d7')
      parts.band(ring, height - 0.32, height + 0.46, 0.56, '#e5e8e6')
    }
    for (const [finish, { positions, uv }] of facades) {
      const geometry = flatGeometry(positions)
      geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
      geometry.computeVertexNormals()
      const mesh = new Mesh(geometry, finishes.wall(finish).material)
      mesh.castShadow = !context
      mesh.receiveShadow = true
      group.add(mesh)
    }
    parts.addTo(group, trim)
    return group
  }
  return build
}

function tower(envelope: Envelope, floors: number, style: 'academic' | 'residential') {
  const { ring, rings, walls, cap, height, parts } = envelope
  const lab = style === 'academic'
  const storey = height / floors
  const podium = Math.min(height * 0.42, Math.max(3.7, storey))
  const white = '#eef0ee'
  walls(rings, 0, podium, 1, 'glass')
  walls(rings, podium, height, Math.max(1, floors - 1), style)
  cap(rings, height, lab ? '#bdc3cb' : '#cbcac2')
  parts.band(ring, podium - 0.42, podium + 0.05, lab ? 2.65 : 1.8, white)
  parts.band(ring, height - 0.42, height + 0.58, 0.56, white)
  const sides = edges(ring)
  for (const { point, length, angle } of sides) {
    if (length < 7) continue
    const bays = Math.max(1, Math.round(length / (lab ? 8 : 6.4)))
    for (let i = 0; i < bays; i++) {
      const p = point((i + 0.5) * length / bays, 0)
      parts.box(p, podium / 2, 0.6, podium, 0.88, angle, '#c5c4ba')
    }
    if (lab) {
      const glazing = Math.min(10, length * 0.22)
      for (let i = 1; i < floors; i++) {
        const y = podium + (height - podium) * i / (floors - 1)
        parts.beam(point(0, 0), point(length, 0), y - 0.17, 1.86, 0.33, white)
      }
      if (length < 27) continue
      // Projecting glass stair bays break the long horizontal lab elevations.
      const center = length * 0.55
      const bay = [point(center - glazing / 2, -1.1), point(center + glazing / 2, -1.1),
        point(center + glazing / 2, 1.1), point(center - glazing / 2, 1.1)]
      walls([bay], podium, height + 1, floors - 1, 'glass')
      parts.slab(bay, height + 1, height + 1.36, white)
      for (let j = 0; j <= 8; j++) {
        parts.box(point(center + glazing * (j / 8 - 0.5), 0), (height + podium) / 2,
          0.14, height - podium + 1.5, 2.72, angle, '#c1c8cf')
      }
    } else {
      for (let i = 0; i <= bays; i++) {
        const p = point(i * length / bays, 0)
        parts.box(p, (height + podium) / 2, i % 3 ? 0.47 : 1.12, height - podium, 0.94, angle, white)
      }
      for (let i = 4; i < floors; i += 4) {
        const y = podium + (height - podium) * (i - 1) / (floors - 1)
        parts.beam(point(0, 0), point(length, 0), y, 1.23, 0.36, white)
      }
    }
  }
  const axis = sides.reduce((a, b) => a.length > b.length ? a : b)
  const at = axisAt(areaCenter(ring), axis.angle)
  if (lab) {
    // Mechanical screens on the long laboratory roofs, parallel to the wing.
    for (const side of [-1, 1]) {
      const z = side * 7.7
      for (const x of [-30, 0, 30]) {
        if (![x - 14, x, x + 14].every(u => [z - 2.6, z + 2.6].every(v => inArea(at(u, v), rings)))) continue
        parts.box(at(x, z), height + 1.2, 27.7, 2.4, 3.3, axis.angle, '#aab1ba')
        parts.box(at(x, z), height + 2.46, 28, 0.17, 3.76, axis.angle, '#d5d9df')
        for (let i = -4; i <= 4; i++) parts.box(at(x + i * 3, z), height + 2.6, 2.78, 0.16, 2.49, axis.angle, '#828e9b')
      }
    }
  }
  const units = lab ? [-38, -19, 0, 19, 38] : [-19, 0, 19]
  for (const [index, u] of units.entries()) {
    const w = lab ? 14 : 9
    const center = (lab ? [0, -2, 2] : [-3, 4, -10, 11, 18, -18]).map(v => at(u, v)).find(p => {
      const around = axisAt(p, axis.angle)
      return [-w / 2 - 1, 0, w / 2 + 1].every(x => [-4, 4].every(z => inArea(around(x, z), rings)))
    })
    if (!center) continue
    const loc = axisAt(center, axis.angle)
    if (index % 2 === 1) {
      parts.box(center, height + 0.37, w, 0.32, 6, axis.angle, '#535f6d')
      for (let i = -2; i <= 2; i++) for (const side of [-1, 1]) {
        parts.box(loc(i * w / 5, 1.5 * side), height + 0.58, w / 5 - 0.11, 0.11, 2.82, axis.angle, '#395673')
      }
    } else {
      parts.box(center, height + 1.1, w, 2.2, 5.5, axis.angle, '#949da7')
      parts.box(center, height + 2.26, w + 0.4, 0.18, 5.9, axis.angle, '#e3e7eb')
      for (const i of [-1, 1]) {
        const vent = loc(i * w * 0.28, 0)
        parts.box(vent, height + 2.57, 2.6, 0.47, 2.6, axis.angle, '#b8c0c6')
        parts.box(vent, height + 2.82, 1.9, 0.06, 1.9, axis.angle, '#657680')
      }
    }
  }
}
