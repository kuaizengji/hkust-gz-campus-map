import { areaCenter, placesById } from '../data/campus'
import type { Point, Ring } from '../data/campus'
import { disc, openRing } from './geometry'
import { axisAt, edges, ellipse, level, mix, offset } from './modelParts'
import type { Parts, XYZ } from './modelParts'
import type { Envelope } from './buildings'

const ivory = '#f7f5ec'
const bronze = '#ae8254'
const steel = '#a6b0be'
const stone = '#d4d8d9'

function cut(ring: Ring, distance: (point: Point) => number): Ring {
  const result: Point[] = []
  for (const { a, b } of edges(ring)) {
    const da = distance(a), db = distance(b)
    if (da >= 0) result.push(a)
    if ((da >= 0) !== (db >= 0)) result.push(mix(a, b, da / (da - db)))
  }
  return result
}

function shrubs(parts: Parts, position: Point, base: number, radius: number) {
  for (let i = 0; i < 4; i++) {
    const a = 2.4 * i, r = radius * (i === 0 ? 0.72 : 0.48)
    const p = axisAt(position, a)(i ? radius * 0.57 : 0, 0)
    const bottom = disc(p, r, 7), top = disc(p, r * 0.57, 7)
    const h = base + 1.2 * r
    parts.connect(bottom.map(v => level(v, base)), top.map(v => level(v, h)), i % 2 ? '#507739' : '#597e45')
    parts.face([top], h, i % 2 ? '#90ad53' : '#719640')
  }
}

export function administration({ parts, walls, cap, ring, height }: Envelope) {
  const [x, z] = placesById.get('red-bird')!.point
  const u = (p: Point) => 0.86 * (p[0] - x) + 0.51 * (p[1] - z)
  const v = (p: Point) => 0.86 * (p[1] - z) - 0.51 * (p[0] - x)
  // The gate is open through the lower four floors. Cutting across the depth
  // of the horseshoe (rather than its width) keeps the stepped ends radial.
  const storey = height / 7
  for (const side of [-1, 1]) {
    const wing = cut(ring, p => side * u(p) + v(p) * 0.24)
    for (const [floor, count, setback] of [[0, 1, 0], [1, 1, 9], [2, 2, 20], [4, 1, 18], [5, 2, 14]]) {
      const profile = setback ? cut(wing, p => -v(p) - setback) : wing
      const low = floor * storey, high = (floor + count) * storey
      walls([profile], low, high, count, floor ? 'admin' : 'glass')
      for (let i = 1; i <= count; i++) {
        const h = low + i * storey
        parts.band(profile, h - 0.39, h + 0.08, 2.1, ivory, -0.36)
      }
      if (floor >= 4) parts.face([profile], low - 0.025, '#927555')
      if (floor === 5 || floor < 4) cap([profile], high, '#d6d6d1')
      if (floor < 2 || floor === 5) {
        parts.band(profile, high, high + 0.68, 0.21, stone, 0.18)
        parts.band(profile, high + 0.67, high + 0.76, 0.29, ivory, 0.18)
      }
      if (floor < 2) {
        const terrace = cut(profile, p => v(p) + setback + 6.5)
        parts.slab(offset(terrace, -1.4), high + 0.02, high + 0.38, '#aaa797', '#789556')
        const edge = edges(terrace).sort((a, b) => b.length - a.length)[0]
        const middle = areaCenter(terrace)
        for (let i = 0; i < 7; i++) {
          shrubs(parts, mix(mix(edge.a, edge.b, (i + 0.5) / 7), middle, 0.67), high + 0.38, 0.78)
        }
      }
      if (floor === 5) {
        const plant = cut(cut(profile, p => -v(p) - 32), p => side * u(p) - 24)
        const equipment = offset(plant, -4)
        parts.slab(equipment, height, height + 2.45, '#9a9fa6', '#bdc5cd')
        parts.band(equipment, height + 2.45, height + 2.61, 0.4, ivory)
        for (const { a, b, length } of edges(equipment)) {
          if (length < 4) continue
          for (let i = 1; i <= 5; i++) parts.beam(a, b, height + i * 0.39, 0.13, 0.09, '#656f7a')
        }
      }
    }
  }
  const entryPoint = axisAt([x, z], 0.535)
  for (const side of [-1, 1]) {
    for (const v of [-49, -61]) {
      const p = entryPoint(side * 8, v)
      const planter = ellipse(p, 2.4, 4.15, 0.535)
      parts.slab(planter, 0, 0.72, '#b9bcb7', '#779553')
      shrubs(parts, p, 0.72, 1.9)
    }
  }
  const span = cut(cut(ring, p => -u(p) - v(p) * 0.24), p => u(p) - v(p) * 0.24)
  parts.face([span], 4 * storey, '#987753')
  walls([span], 4 * storey, 5 * storey, 1, 'admin')
  walls([span], 5 * storey, height, 1, 'glass')
  for (const h of [4 * storey, 5 * storey, height]) parts.band(span, h - 0.31, h + 0.12, 2, ivory, -0.5)
  cap([span], height, '#d6d6d1')
  parts.band(span, height, height + 0.68, 0.24, steel, 0.16)
}

export function library({ ring, height, parts, walls, cap }: Envelope) {
  const center = areaCenter(ring)
  const angle = 0.508
  const pt = axisAt(center, angle)
  const u = ([x, z]: Point) => (x - center[0]) * Math.cos(angle) + (z - center[1]) * Math.sin(angle)
  // Sample the actual concave and convex walls, so the arch and the oval
  // window sit on the curved envelope instead of a plane in front of it.
  function facade(x: number, front: boolean, relief = 0): Point {
    const crossings: Point[] = []
    for (const { a, b } of sides) {
      const from = u(a), to = u(b)
      if (x >= Math.min(from, to) && x < Math.max(from, to)) crossings.push(mix(a, b, (x - from) / (to - from)))
    }
    crossings.sort((a, b) => a[1] - b[1])
    const [px, pz] = (front ? crossings.at(-1) : crossings[0]) ?? pt(x, 0)
    return axisAt([px, pz], angle)(0, front ? relief : -relief)
  }
  const sides = edges(ring)
  const rise = 8.6, radius = 13, shift = 2.5
  const arch = (x: number) => rise * Math.sqrt(Math.max(0, 1 - ((x - shift) / radius) ** 2))
  const grid = Array.from({ length: 49 }, (_, i) => shift - radius * Math.cos(i * Math.PI / 48))
  const north = grid.map(x => facade(x, false)), south = grid.map(x => facade(x, true))
  const faces: Ring[] = [north, south]
  for (const side of [-1, 1]) {
    const foot = cut(ring, p => side * (u(p) - shift) - radius)
    // Leave the two reveals open along the seam with the vault.
    for (const { a, b } of edges(foot)) {
      if (Math.abs(u(a) - u(b)) < 0.001) continue
      walls([[a, b]], 0, height, 5, 'library', false)
    }
  }
  for (const curve of faces) walls([curve], p => arch(u(p)), height, 5, 'library', false)
  parts.connect(north.map((p, i) => level(p, arch(grid[i]))), south.map((p, i) => level(p, arch(grid[i]))), ivory, false)
  cap([ring], height, '#b2bbc3')
  parts.band(ring, height - 0.25, height + 0.5, 0.42, '#c2c8cf')

  const ovalX = -16, ovalY = 13.6, rx = 11.8, ry = 5.25
  for (const front of [false, true]) {
    const at = (x: number, y: number, depth: number) => level(facade(x, front, depth), y)
    const archEdge = (lift: number) => grid.map(x => at(x, arch(x) + lift, 0.86))
    parts.connect(archEdge(0), archEdge(0.85), ivory, false)
    parts.connect(archEdge(0), grid.map(x => at(x, arch(x), 0)), ivory, false)
    // Split the brise-soleil around the glazed oculus and the upper scoop.
    for (let i = -38; i <= 38; i++) {
      const x = i * 1.27
      const foot = arch(x) + 0.22
      const top = height - 3.25 * Math.max(0, 1 - ((x - 28) / 12) ** 2)
      const hole = ry * Math.sqrt(Math.max(0, 1 - ((x - ovalX) / rx) ** 2))
      const slices = front && hole > 0 ? [[foot, ovalY - hole], [ovalY + hole, top]] : [[foot, top]]
      for (const [bottom, end] of slices) {
        if (end <= bottom) continue
        const a = facade(x, front, -0.06), b = facade(x + 0.28, front, 0.84)
        parts.beam(a, b, (bottom + end) / 2, 0.18, end - bottom, '#e3e6e8')
      }
    }
  }
  function rim(width: number, depth: number): XYZ[] {
    return ellipse([ovalX, ovalY], rx + width, ry + width, 0, 72).map(([x, y]) => level(facade(x, true, depth), y))
  }
  parts.connect(rim(0, 0), rim(0, 1.05), steel)
  parts.connect(rim(0, 1.05), rim(0.34, 1.05), ivory)
  for (let i = -8; i <= 8; i++) {
    const x = ovalX + i * 1.3
    const half = ry * Math.sqrt(1 - ((x - ovalX) / rx) ** 2)
    parts.box(facade(x, true, 0.24), ovalY, 0.12, 2 * half, 0.21, angle, '#e5e6e8')
  }
  for (let i = -6; i <= 6; i++) {
    const y = ovalY + i * 0.75, half = rx * Math.sqrt(1 - ((y - ovalY) / ry) ** 2)
    const points = Array.from({ length: 12 }, (_, j) => facade(ovalX - half + 2 * half * j / 11, true, 0.17))
    parts.connect(points.map(p => level(p, y)), points.map(p => level(p, y + 0.08)), steel, false)
  }
  for (const x of [-30, 33]) {
    const roof = ellipse(pt(x, -2), 11, 4.2, angle)
    parts.slab(roof, height, height + 1.8, steel, '#7e98af')
    parts.band(roof, height + 1.75, height + 1.96, 0.48, ivory)
  }
}

export function activityCenter({ ring, height, parts, walls }: Envelope) {
  const origin: Point = [-88, 111]
  const angle = 0.91, pt = axisAt(origin, angle)
  const roof = ([x, z]: Point) => {
    const dx = x - origin[0], dz = z - origin[1]
    const v = -dx * Math.sin(angle) + dz * Math.cos(angle)
    return height + 1.25 - (v + 31) * 0.14
  }
  const edge = openRing(ring)
  walls([edge], 0, roof, 1, 'activity')
  const lip = offset(edge, 1.8)
  parts.face([lip], roof, '#799757')
  parts.connect(lip.map(p => level(p, roof(p) - 0.54)), edge.map(p => level(p, roof(p) - 0.54)), bronze)
  parts.connect(lip.map(p => level(p, roof(p) - 0.54)), lip.map(p => level(p, roof(p) + 0.27)), ivory)
  const strips = edges(edge)
  for (const { length, point, angle: side } of strips) {
    const count = Math.round(length / 1.18)
    for (let i = 0; i < count; i++) {
      const p = point((i + 0.5) * length / count, 0)
      const bottom = i % 9 === 3 ? 2.5 : 0.3
      const top = roof(p) - 0.5
      parts.box(p, (bottom + top) / 2, 0.18, top - bottom, 0.86, side + 0.2, i % 3 ? '#dbbf8d' : bronze)
    }
  }
  const terrace = [pt(-59, -30), pt(57, -30), pt(60, -20), pt(20, -18), pt(-20, -24)]
  parts.face([terrace], p => roof(p) + 0.06, '#c7c9c3')
  const path: Ring = [pt(-53, -16), pt(-23, -13), pt(-7, -16), pt(21, -4), pt(45, -7), pt(70, 5)]
  parts.connect(path.map(p => level(p, roof(p) + 0.09)), path.map(([x, z]) => level([x - 2, z + 1.4], roof([x - 2, z + 1.4]) + 0.09)), '#ded3b5', false)
  const light = ellipse(pt(-9, -9), 5.7, 4.7, angle)
  parts.slab(light, 6, height + 0.36, ivory, '#9eb1be')
  parts.band(light, height + 0.3, height + 0.61, 0.4, ivory)
}

export function lectureHalls({ parts, walls, cap, rings, height: crown }: Envelope) {
  // The garden is a continuous roof, with separate curved pavilions below.
  const height = crown - 8.15
  const deck = height - 5.95
  walls(rings, deck, height, 1, 'halls')
  parts.face(rings, deck, stone)
  cap(rings, height, '#e5e2d9')
  for (const r of rings) {
    parts.band(r, deck, deck + 0.46, 1.45, ivory)
    parts.band(r, height - 0.67, height + 0.26, 1.6, ivory)
    parts.band(r, height + 0.26, height + 0.92, 0.16, steel)
  }
  const gardens = [
    [-134, -39, 12, 10, 0.6], [-116, -69, 21, 15, -1.05],
    [-85, -34, 18, 14, -0.91], [-48, -109, 13, 8.4, 1.31],
  ]
  for (const [i, [x, z, rx, rz, angle]] of gardens.entries()) {
    const footprint = ellipse([x, z], rx * 0.87, rz * 0.85, angle)
    walls([footprint], 0, deck, 1, 'glass')
    parts.slab(footprint, height, height + 0.19, stone, '#81a158')
    const point = axisAt([x, z], angle)
    if (i === 0) {
      // Curved amphitheatre on the south-west roof terrace.
      for (let j = 0; j < 5; j++) {
        const radius = 4.6 + j * 0.92
        const arc = Array.from({ length: 25 }, (_, n) => point(radius * Math.cos(n * Math.PI / 24), -0.8 * radius * Math.sin(n * Math.PI / 24)))
        for (let k = 1; k < arc.length; k++) parts.beam(arc[k - 1], arc[k], height + 0.32 + j * 0.26, 0.96, 0.39, '#b77951')
      }
    } else {
      parts.band(offset(footprint, -2.8), height + 0.19, height + 0.26, 2.55, '#c78162')
      for (let j = 0; j < 9; j++) {
        const a = j * 2.4
        shrubs(parts, point(Math.cos(a) * (rx * 0.58 - 3), Math.sin(a) * (rz * 0.58 - 3)), height + 0.19, 0.65 + j % 4 * 0.27)
      }
    }
  }
  const lantern = rings[2]
  if (lantern) {
    const base = offset(lantern, 7)
    walls([base], 0, height + 3.6, 3, 'halls')
    parts.slab(base, height + 3.6, height + 4.25, ivory, '#7b9652')
    parts.slab(lantern, height + 4.25, height + 7.8, ivory, '#b6cad1')
    parts.band(lantern, height + 7.65, height + 8.12, 0.39, ivory)
    for (const { a, b } of edges(lantern)) {
      for (const p of [a, mix(a, b, 0.5)]) parts.box(p, height + 6, 0.22, 3.5, 0.22, 0, '#b9c3c4')
    }
  }
  for (const r of rings.slice(1, 2)) parts.band(r, height + 0.12, height + 0.22, 2.2, '#839e63', -2.1)
  for (const [a, b] of hallLinks) {
    const length = Math.hypot(a[0] - b[0], a[1] - b[1])
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
    const pt = axisAt(a, angle)
    parts.box(pt(length / 2, 0), deck + 0.12, length, 0.52, 6.4, angle, ivory)
    parts.box(pt(length / 2, 0), height - 0.08, length, 0.46, 6.7, angle, ivory)
    for (const d of [-2.92, 2.92]) {
      parts.beam(pt(0, d), pt(length, d), height + 0.38, 0.5, 0.87, '#80a35b')
      parts.beam(pt(0, d), pt(length, d), deck + 0.68, 0.24, 0.92, '#a1acb1')
      for (let i = 1; i < length; i += 5.5) parts.box(pt(i, d), (height + deck) / 2, 0.18, height - deck, 0.24, angle, steel)
    }
  }
}

// Estimated second-floor links to the two academic concourses from the aerial view.
export const hallLinks: [Point, Point][] = [
  [[-143, -38], [-166, -46]], [[-134, -69], [-152, -78]], [[-121, -89], [-137, -101]],
  [[-75, -25], [-60, -15]], [[-46, -67], [-24, -56]], [[-39, -99], [-4, -89]],
]
