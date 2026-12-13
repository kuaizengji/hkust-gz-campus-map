import {
  BufferGeometry, Float32BufferAttribute, LineLoop, Path, Shape, ShapeGeometry,
} from 'three'
import type { LineBasicMaterial, Material, Texture } from 'three'
import { inside } from '../data/campus'
import type { Point, Ring, Tags } from '../data/campus'

export const landscape = {
  background: '#e4ecf0',
  ground: '#dde6df',
  campus: '#c5d4ba',
  lawn: '#85aa67',
  lawnLight: '#9dbc79',
  planting: '#729758',
  water: '#41838b',
  shoreline: '#8aa88c',
  streetEdge: '#e6e5df',
  street: '#a1a8ac',
  path: '#e7e1d6',
  paving: '#e1dfcf',
  rail: '#9da9a4',
  track: '#c26047',
  field: '#5e9848',
  court: '#417f9e',
  courtLines: '#edf1db',
  boundary: '#2b6297',
} as const

export function openRing(ring: Ring): Ring {
  const first = ring[0]
  const last = ring[ring.length - 1]
  return first[0] === last[0] && first[1] === last[1] ? ring.slice(0, -1) : ring
}

export function polygonShape(rings: readonly Ring[]) {
  const shape = new Shape()
  function draw(path: Shape | Path, ring: Ring) {
    const points = openRing(ring)
    path.moveTo(points[0][0], -points[0][1])
    for (const [x, z] of points.slice(1)) path.lineTo(x, -z)
    path.closePath()
  }
  draw(shape, rings[0])
  shape.holes = rings.slice(1).map((ring) => {
    const path = new Path()
    draw(path, ring)
    return path
  })
  return shape
}

export function surfaceGeometry(rings: readonly Ring[], y: number) {
  const geometry = new ShapeGeometry(polygonShape(rings))
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, y, 0)
  return geometry
}

export function outline(ring: Ring, y: number, material: LineBasicMaterial) {
  const geometry = flatGeometry(openRing(ring).flatMap(([x, z]) => [x, y, z]))
  return new LineLoop(geometry, material)
}

export function flatGeometry(positions: number[]) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  return geometry
}

export function disc(center: Point, radius: number, segments = 36): Ring {
  return Array.from({ length: segments }, (_, index) => {
    const angle = index / segments * Math.PI * 2
    return [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)]
  })
}

export function roadWidth(tags: Tags) {
  const reported = Number.parseFloat(tags.width ?? '')
  if (reported > 0 && reported < 48) return reported
  switch (tags.highway) {
    case 'motorway': return 13
    case 'tertiary': return 8.8
    case 'residential': return 6.4
    case 'service': return 4.7
    case 'pedestrian': return 6
    case 'unclassified': return 6
    case 'steps': return 2.1
    case 'path':
    case 'footway': return 2.8
    default: return 4.3
  }
}

export function ribbonGeometry(points: Ring, width: number, y: number) {
  const positions: number[] = []
  const vertices = points.filter((p, index) =>
    index === 0 || p[0] !== points[index - 1][0] || p[1] !== points[index - 1][1],
  )
  if (vertices.length < 2) return flatGeometry(positions)
  const crossSections = vertices.map(([x, z], index) => {
    const before = vertices[Math.max(0, index - 1)]
    const after = vertices[Math.min(vertices.length - 1, index + 1)]
    const length = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1
    const dx = (before[1] - after[1]) * width / (2 * length)
    const dz = (after[0] - before[0]) * width / (2 * length)
    return [[x + dx, y, z + dz], [x - dx, y, z - dz]]
  })
  for (let i = 1; i < crossSections.length; i++) {
    const [a, b] = crossSections[i - 1]
    const [c, d] = crossSections[i]
    positions.push(...a, ...b, ...c, ...b, ...d, ...c)
  }
  const geometry = flatGeometry(positions)
  geometry.computeVertexNormals()
  return geometry
}

export function inArea(point: Point, rings: readonly Ring[]) {
  return inside(point, rings[0]) && !rings.slice(1).some((hole) => inside(point, hole))
}

export function distanceToLine([x, z]: Point, points: Ring) {
  let distance = Infinity
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1]
    const [bx, bz] = points[i]
    const dx = bx - ax
    const dz = bz - az
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
    distance = Math.min(distance, Math.hypot(x - ax - dx * t, z - az - dz * t))
  }
  return distance
}

export function disposeMaterials(materials: Set<Material>) {
  const textures = new Set<Texture>()
  for (const material of materials) {
    if ('map' in material && material.map) textures.add(material.map as Texture)
    if ('envMap' in material && material.envMap) textures.add(material.envMap as Texture)
    material.dispose()
  }
  for (const texture of textures) texture.dispose()
}
