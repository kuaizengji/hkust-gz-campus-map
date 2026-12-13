import { CatmullRomCurve3, Group, Vector3 } from 'three'
import type { Material } from 'three'
import type { Point, Ring } from '../data/campus'
import { disc } from './geometry'
import { axisAt, detailMaterial, level, Parts } from './modelParts'
import type { XYZ } from './modelParts'

const tau = Math.PI * 2
const spin = 0.54
const graphite = '#383f46'

// Sweep tapered sections along three independent curls. The back and front
// blades separate in depth and the gnomon stays readable in a side view.
function sundial(group: Group, materials: Set<Material>, center: Point) {
  const parts = new Parts()
  const world = axisAt(center, spin)
  function blade(profile: [number, number, number, number][], turn: number, color: string) {
    const line = new CatmullRomCurve3(profile.map(([x, y, z]) => new Vector3(x, y, z)))
    const width = new CatmullRomCurve3(profile.map(([, , , r], i) => new Vector3(i, r, 0)))
    let last: XYZ[] = []
    for (let i = 0; i <= 36; i++) {
      const t = i / 36
      const p = line.getPoint(t), tangent = line.getTangent(t)
      const w = width.getPoint(t).y
      const lean = 0.76 * (1 - t) + 0.08
      const cross = Array.from({ length: 12 }, (_, j) => {
        const a = tau * j / 12
        const dx = w * Math.cos(a), dz = w * Math.sin(a)
        const along = dx * Math.cos(lean) - dz * 0.17 * Math.sin(lean)
        const depth = dx * Math.sin(lean) + dz * 0.17 * Math.cos(lean)
        return level(world(p.x + tangent.y * along, p.z + turn * depth), p.y - tangent.x * along)
      })
      if (last.length) parts.connect(last, cross, color)
      last = cross
    }
  }
  blade([[-0.12, 1.32, 0, 0.46], [-0.72, 2.13, -0.16, 0.73], [-0.95, 3.48, -0.15, 0.63],
    [-0.69, 5.1, -0.1, 0.44], [-0.65, 6.57, -0.12, 0.29], [-0.99, 7.74, -0.15, 0.15], [-1.62, 8.72, -0.1, 0]], -1, '#df0922')
  blade([[0, 1.38, 0, 0.37], [0.91, 1.72, 0.26, 0.61], [1.68, 2.21, 0.54, 0.39], [2.14, 2.86, 0.65, 0]], 1, '#de001d')
  blade([[-0.04, 1.41, -0.07, 0.33], [0.47, 2.04, -0.63, 0.4], [0.89, 2.98, -0.97, 0.15], [1.09, 3.68, -1.12, 0]], -1, '#be001a')
  blade([[0, 1.4, 0.02, 0.32], [-0.14, 2.17, 0.65, 0.42], [0.01, 3.04, 0.88, 0.19], [0.32, 3.59, 1, 0]], 1, '#9e0014')
  for (let i = 0; i < 11; i++) {
    const t = i / 11
    const a = world(0.21 + 0.86 * t, 0.22 - 1.34 * t)
    const b = world(0.29 + 0.87 * t, 0.28 - 1.34 * t)
    parts.beam(a, b, 2.16 + t * t * 1.49, 0.033, 0.048, '#f5dfbd')
  }
  const red = detailMaterial(materials)
  red.roughness = 0.28
  red.metalness = 0.1
  parts.addTo(group, red)
}

export function redBirdPlaza(center: Point, materials: Set<Material>) {
  const group = new Group()
  group.userData.placeId = 'red-bird'
  const stone = new Parts(), garden = new Parts()
  const pos = (r: number, a: number): Point => [center[0] + r * Math.cos(a), center[1] + r * Math.sin(a)]
  function arc(r: number, start: number, end: number, n = 24) {
    return Array.from({ length: n + 1 }, (_, i) => pos(r, start + (end - start) * i / n))
  }
  const sector = (r: number, R: number, a: number, b: number): Ring => [...arc(r, a, b), ...arc(R, b, a)]
  stone.slab(disc(center, 42, 96), -0.08, 0.15, '#c2c6c3', '#c6c7c3')
  stone.slab(disc(center, 31, 96), 0.16, 0.27, '#b7b8b4', '#dbd9d2')
  stone.slab(disc(center, 19.1, 96), 0.28, 0.33, graphite, '#30474b')
  stone.band(disc(center, 19, 96), 0.3, 0.54, 0.44, graphite)
  stone.slab(disc(center, 14.5, 96), 0.29, 0.49, '#797e83', '#d3d2cf')
  // Radial stone courses, dark tile inlays and the stepped central plinth.
  const paving = ['#b7b9bb', '#c3c5c5', '#a9abae', '#c9cbcc', '#9a9ea1', '#555b63']
  for (let row = 0; row < 15; row++) {
    const r = 2.7 + row * 0.78, n = 6 * Math.round(r * 0.86)
    const h = 0.51 + Math.max(0, 3 - Math.floor(row / 2)) * 0.16
    for (let i = 0; i < n; i++) {
      const a = (i + row * 0.5) * tau / n, b = a + tau / n - 0.003
      const tone = Math.abs(Math.floor(411 * Math.sin(i * 28 + row * 153))) % 19
      stone.quad(level(pos(r, a), h), level(pos(r, b), h), level(pos(r + 0.76, b), h),
        level(pos(r + 0.76, a), h), paving[tone === 18 ? 5 : tone % 5])
    }
    if (row < 6 && row % 2) stone.wall(disc(center, r + 0.78, 96), h - 0.17, h, '#e2e1dd')
  }
  stone.slab(disc(center, 2.72, 64), 0.41, 1.04, '#898885', '#595d62')
  stone.slab(disc(center, 2.38, 64), 1.04, 1.08, '#777b80', '#959595')
  stone.slab(disc(center, 1.32, 64), 1.08, 1.42, '#313238', '#3f4042')
  for (let i = 0; i < 48; i++) {
    const a = tau * i / 48
    stone.beam(pos(i % 4 ? 2.26 : 2.03, a), pos(2.52, a), 1.09, 0.059, 0.04, '#ece3d3')
  }
  for (let i = 0; i < 4; i++) {
    const a = spin + i * Math.PI / 2
    stone.box(pos(22, a), 0.405, 16.4, 0.21, i % 2 ? 4.4 : 2.9, a, '#d2d1cb')
    for (const side of [-1, 1]) {
      const edge = axisAt(center, a)
      stone.beam(edge(14.2, side * (i % 2 ? 2.24 : 1.48)), edge(19.3, side * (i % 2 ? 2.24 : 1.48)), 0.56, 0.17, 0.17, graphite)
    }
    for (let j = 0; j < 2; j++) {
      const from = a + 0.144 + 0.69 * j, to = from + 0.59
      garden.slab(sector(21.3, 28.1, from, to), 0.28, 0.52, '#adaea7', '#6e954e')
      garden.slab(sector(21.55, 22.53, from, to), 0.52, 0.94, '#4a6f3a', '#5e853f')
      garden.slab(sector(26.8, 27.85, from, to), 0.52, 0.81, '#526f34', '#82a947')
      garden.slab(sector(22.4, 23.8, from, to), 0.52, 0.73, '#597635', '#637d32')
      for (let k = 0; k < 48; k++) {
        const angle = from + (k + 0.5) / 48 * (to - from)
        const flower = pos(23 + 0.34 * Math.sin(k * 7), angle)
        const tone = ['#b44648', '#c54940', '#983042', '#dc8163', '#648739'][k % 5]
        const h = 0.95 + 0.14 * Math.sin(k * 5)
        const base = disc(flower, 0.41, 6)
        const rim = disc(flower, 0.32, 6)
        garden.connect(base.map(p => level(p, 0.72)), rim.map(p => level(p, h)), '#597735')
        garden.connect(rim.map(p => level(p, h)), rim.map(() => level(flower, h + .12)), tone)
      }
      const seat = from + 0.29
      garden.box(pos(20.74, seat), 0.58, 0.66, 0.6, 3.4, seat, '#99826e')
      garden.box(pos(20.74, seat), 0.92, 0.81, 0.13, 3.74, seat, '#e1d4b8')
    }
    for (let j = 1; j <= 7; j++) {
      const a1 = a + j * Math.PI / 16
      stone.box(pos(14.14, a1), 0.77, 0.09, 0.52, 0.09, a1, graphite)
      stone.box(pos(14.14, a1), 1.05, 0.12, 0.06, 0.12, a1, '#fff1bc')
    }
  }
  const mat = detailMaterial(materials)
  stone.addTo(group, mat, false)
  garden.addTo(group, mat)
  const sculpture = new Group()
  sculpture.name = 'sundial'
  sundial(sculpture, materials, center)
  group.add(sculpture)
  return group
}
