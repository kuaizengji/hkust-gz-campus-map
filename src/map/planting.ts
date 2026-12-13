import {
  CanvasTexture, Color, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry, InstancedMesh, Vector3,
  DoubleSide, Group, MeshStandardMaterial, Object3D, PlaneGeometry, SRGBColorSpace,
} from 'three'
import type { Material } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { campusBuildings, gateOne, inside, osm, visibleLines, placesById } from '../data/campus'
import type { Point, Ring } from '../data/campus'
import { phaseTwo } from '../data/phaseTwo'
import { disc, distanceToLine, inArea, roadWidth } from './geometry'
import { hallLinks } from './landmarks'
import { axisAt, detailMaterial, level, mix, Parts } from './modelParts'

const center = placesById.get('red-bird')!.point
const entry = axisAt(center, 0.54)
const foliage = ['#59834e', '#638947', '#87a653', '#407353', '#71994c', '#557e46', '#8b9c47']

// A shallow noise field breaks up the silhouette, with darker lower leaves.
// All trees reuse this crown, with varying rotation, proportions and tint.
function leafTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  let seed = 2341
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  for (let i = 0; i < 820; i++) {
    const r = Math.sqrt(rand()) * (i < 650 ? 90 : 111)
    const a = rand() * 2 * Math.PI
    const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r
    const c = Math.floor(156 + rand() * 99)
    ctx.fillStyle = 'rgb(' + [c, c, c].join(',') + ')'
    ctx.beginPath()
    ctx.ellipse(x, y, 4.2 + rand() * 6, 2.4 + rand() * 5, a + rand(), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = '#efefef'
  ctx.fillRect(122, 122, 12, 12)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  return map
}

function crownGeometry() {
  const lobes = [
    [0, 0.22, 0, 0.83, 0.92], [0.56, -0.11, 0.22, 0.58, 0.73],
    [-0.48, -0.08, 0.38, 0.67, 0.67], [0.04, 0, -0.51, 0.61, 0.79],
  ].map(([cx, cy, cz, r, h], index) => {
    const g = new IcosahedronGeometry(1, index === 0 ? 1 : 0)
    const coords = g.getAttribute('position')
    const colors = []
    for (let i = 0; i < coords.count; i++) {
      const x = coords.getX(i), y = coords.getY(i), z = coords.getZ(i)
      const noise = Math.sin(x * 23 + y * 15 + z * 9)
      const scale = 0.88 + noise * 0.12
      g.getAttribute('uv').setXY(i, 0.5, 0.5)
      coords.setXYZ(i, cx * 0.85 + x * scale * r * 0.82, cy + y * scale * h * 0.86, cz * 0.85 + z * scale * r * 0.82)
      const normal = new Vector3(x + cx * .6, y + cy * .6, z + cz * .6).normalize()
      g.getAttribute('normal').setXYZ(i, normal.x, normal.y, normal.z)
      const light = 0.82 + (y + cy) * 0.39 + noise * 0.18
      colors.push(light, light, light * 0.93)
    }
    g.setAttribute('color', new Float32BufferAttribute(colors, 3))
    return g
  })
  // Crossed clumps supply a broken canopy edge from both above and below.
  const clumps = Array.from({ length: 35 }, (_, i) => {
    const a = i * 2.39996
    const y = -0.78 + i * 0.049
    const radius = (.78 + .11 * Math.sin(4.7 * i)) * Math.sqrt(1 - y * y)
    const leaf = new PlaneGeometry(1.18, 1.08)
    leaf.rotateZ(Math.sin(i * 5.4) * .28)
    leaf.rotateX(-y * 1.63)
    leaf.rotateY(a)
    leaf.translate(Math.sin(a) * radius, y + 0.11, Math.cos(a) * radius)
    const colors = [1.4, 1.4, 0.81, 0.81].flatMap(v => {
      const value = v + y * 0.48
      return [value, value, value * 0.92]
    })
    leaf.setAttribute('color', new Float32BufferAttribute(colors, 3))
    const flat = leaf.toNonIndexed()
    leaf.dispose()
    return flat
  })
  const crown = mergeGeometries([...lobes, ...clumps])
  for (const g of clumps) g.dispose()
  for (const g of lobes) g.dispose()
  return crown
}

// Bifurcating branches use the same instance matrix as each trunk.
function trunkGeometry() {
  const pieces = [new CylinderGeometry(.083, .22, .93, 6, 1, true).translate(0, -.035, 0)]
  for (let i = 0; i < 4; i++) {
    const limb = new CylinderGeometry(.044, .105, 1, 5, 1, true)
    limb.rotateZ(-Math.PI / 2)
    const points = limb.getAttribute('position')
    for (let k = 0; k < points.count; k++) {
      const t = points.getX(k) + .5
      points.setXYZ(k, t * (1.18 + .15 * Math.sin(i)), .025 + i * .042 + t * .306 + points.getY(k) * .2, points.getZ(k))
    }
    limb.computeVertexNormals()
    limb.rotateY(i * 2.4)
    pieces.push(limb)
  }
  const trunk = mergeGeometries(pieces)
  pieces.forEach(piece => piece.dispose())
  return trunk
}

function entrancePalms(group: Group, materials: Set<Material>) {
  const parts = new Parts()
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const p = entry(side * 4.2 - 0.6, 44 + 7.0 * i)
      const h = 7.4 + Math.sin(i * 5) * 0.7
      parts.slab(disc(p, 0.24, 7), 0.13, h, '#8a7760')
      parts.slab(disc(p, 0.31, 7), h - 0.85, h, '#706342')
      for (let j = 0; j < 14; j++) {
        const pt = axisAt(p, 2.4 * j + i)
        const length = j < 8 ? 3.6 : 2.35
        const end = j < 8 ? -1.2 : 0.78
        const point = (t: number, w: number) => level(pt(t * length, w), h + t * end + Math.sin(Math.PI * t) * 1.06)
        for (const d of [-1, 1]) {
          const margin = (t: number) => point(t, d * 0.46 * Math.sin(t * Math.PI))
          for (let n = 0; n < 4; n++) {
            const t = n / 4
            parts.quad(point(t, 0), margin(t), margin(t + 0.25), point(t + 0.25, 0), foliage[j % foliage.length])
          }
        }
      }
    }
  }
  parts.addTo(group, detailMaterial(materials))
}

export function addTrees(group: Group, materials: Set<Material>, lawns: Ring[], avenues: Ring[], canal: Ring, paths: Ring[]) {
  let seed = 2031
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const blocks = [
    ...campusBuildings.map(a => a.rings),
    ...osm.areas.filter(a => a.kind === 'water' || a.kind === 'sport').map(a => a.rings),
    ...phaseTwo.buildings.flatMap(b => b.footprints),
  ].map(rings => {
    const xs = rings[0].map(p => p[0]), zs = rings[0].map(p => p[1])
    return { rings, left: Math.min(...xs) - 3, right: Math.max(...xs) + 3, top: Math.min(...zs) - 3, bottom: Math.max(...zs) + 3 }
  })
  const corridors: [Ring, number][] = [
    [canal, 7.5], ...paths.map((p, i): [Ring, number] => [p, i ? 2.7 : 6]),
    ...hallLinks.map((p): [Ring, number] => [p, 4.8]),
  ]
  for (const line of visibleLines) {
    if (line.kind === 'road') corridors.push([line.points, roadWidth(line.tags) / 2 + 1.7])
    if (line.kind === 'water') corridors.push([line.points, 6])
  }
  // A local index avoids testing every tree against every other tree.
  const cells = new Map<number, Point[]>()
  const tiles = new Map<number, Point[]>()
  function plant(p: Point) {
    const [x, z] = p
    const key = Math.floor(x / 6) + Math.floor(z / 6) * 2048
    for (const dz of [-2048, 0, 2048]) for (const dx of [-1, 0, 1]) {
      if (cells.get(key + dz + dx)?.some(q => Math.hypot(q[0] - x, q[1] - z) < 5.1)) return
    }
    if (Math.hypot(x - center[0], z - center[1]) < 37 || Math.hypot(x - gateOne.flags[0], z - gateOne.flags[1]) < 9) return
    if (blocks.some(b => x > b.left && x < b.right && z > b.top && z < b.bottom &&
      (inArea(p, b.rings) || distanceToLine(p, b.rings[0]) < 2.8))) return
    if (corridors.some(([path, width]) => distanceToLine(p, path) < width)) return
    cells.set(key, [...(cells.get(key) ?? []), p])
    record(p)
  }
  function record(p: Point) {
    const tile = Math.floor(p[0] / 205) + Math.floor(p[1] / 205) * 100
    if (!tiles.has(tile)) tiles.set(tile, [])
    tiles.get(tile)!.push(p)
  }
  // Leave the view down the central path clear.
  for (let i = 0; i < 4; i++) for (const step of [0.235, 0.57, 0.99, 1.32]) {
    const a = 0.54 + i * Math.PI / 2 + step
    record([center[0] + Math.cos(a) * 25.5, center[1] + Math.sin(a) * 25.5])
  }
  for (const p of osm.points.filter(p => p.tags.natural === 'tree')) plant(p.point)
  const grid = axisAt([0, 0], .54)
  const boulevard = [-1, 1].map((side): Ring => [
    grid(119, 195 + side * 10), grid(393, 191 + side * 10), grid(493, 170 + side * 10),
  ])
  const gateRows: Ring[] = [-1, 1].flatMap(side => [12.8, 20.3, 29.8].map((distance): Ring => [
    entry(distance * side, 41), entry(distance * side, 80),
  ]))
  const rows = [...gateRows, ...boulevard, ...avenues, ...visibleLines.filter(l => l.kind === 'trees' && l.points.some(p => inside(p, osm.boundary))).map(l => l.points)]
  for (const points of rows) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i]
      const steps = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8.4))
      for (let j = 0; j < steps; j++) plant(mix(a, b, j / steps))
    }
  }
  for (const ring of lawns) {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1])
    const x = Math.min(...xs), z = Math.min(...zs)
    const w = Math.max(...xs) - x, d = Math.max(...zs) - z
    for (let i = 0; i < Math.min(110, w * d / 100); i++) {
      const p: Point = [x + w * random(), z + d * random()]
      if (inside(p, ring)) plant(p)
    }
  }

  const leaves = new MeshStandardMaterial({
    vertexColors: true, roughness: 0.95, map: leafTexture(), side: DoubleSide,
    alphaTest: 0.36, alphaToCoverage: true,
  })
  const bark = new MeshStandardMaterial({ color: '#75654e', roughness: 1 })
  materials.add(leaves)
  materials.add(bark)
  const crown = crownGeometry(), trunk = trunkGeometry()
  const obj = new Object3D()
  // At campus scale each crown is only a few pixels wide. One instance
  // batch renders the same positions without the small alpha-tested leaves.
  const close = new Group()
  const farLeaves = new MeshStandardMaterial({ roughness: 1 })
  materials.add(farLeaves)
  const count = Array.from(tiles.values()).reduce((sum, tile) => sum + tile.length, 0)
  const distant = new InstancedMesh(new IcosahedronGeometry(1, 1), farLeaves, count)
  distant.castShadow = true
  distant.receiveShadow = true
  distant.visible = false
  group.add(close, distant)
  let index = 0
  for (const points of tiles.values()) {
    const crowns = new InstancedMesh(crown, leaves, points.length)
    const trunks = new InstancedMesh(trunk, bark, points.length)
    for (const [i, [x, z]] of points.entries()) {
      const near = Math.hypot(x - center[0], z - center[1]) < 30
      // Low planting preserves sightlines to the sports sign and canal arch.
      const scale = (Math.abs(x - 228) < 10 && Math.abs(z - 132) < 10) ||
        (x > -65 && x < -40 && z > -157 && z < -125) ? 0.49 : 1
      const r = (near ? 2.44 : 2.02 + random() * 2.92) * scale
      const height = near ? 4.4 : 2.8 * scale + r * (0.6 + random() * 0.55)
      obj.rotation.set(0, random() * Math.PI * 2, 0)
      obj.scale.set(1, height, 1)
      obj.position.set(x, height / 2, z)
      obj.updateMatrix()
      trunks.setMatrixAt(i, obj.matrix)
      obj.position.y = height
      obj.scale.set(r, r * (0.74 + random() * 0.53), r * 0.94)
      obj.updateMatrix()
      crowns.setMatrixAt(i, obj.matrix)
      const color = new Color(foliage[Math.floor(random() * foliage.length)])
      crowns.setColorAt(i, color)
      distant.setMatrixAt(index, obj.matrix)
      distant.setColorAt(index++, color.multiplyScalar(0.84))
    }
    crowns.castShadow = true
    crowns.receiveShadow = true
    close.add(trunks, crowns)
  }
  entrancePalms(close, materials)
  return (metersPerPixel: number) => {
    const far = metersPerPixel > 0.95
    if (far === distant.visible) return false
    distant.visible = far
    close.visible = !far
    return true
  }
}
