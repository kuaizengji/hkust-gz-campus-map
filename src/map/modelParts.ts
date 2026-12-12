import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshStandardMaterial,
} from 'three'
import type { Group, Material } from 'three'
import type { Point, Ring } from '../data/campus'
import { openRing, surfaceGeometry } from './geometry'

export type XYZ = readonly [number, number, number]
export const level = ([x, z]: Point, y: number): XYZ => [x, y, z]
export const mix = (a: Point, b: Point, t: number): Point =>
  [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

export function axisAt(origin: Point, angle: number) {
  const c = Math.cos(angle), s = Math.sin(angle)
  return (u: number, v: number): Point => [origin[0] + u * c - v * s, origin[1] + u * s + v * c]
}

export function ellipse(center: Point, rx: number, rz: number, angle = 0, count = 48): Ring {
  const point = axisAt(center, angle)
  return Array.from({ length: count }, (_, i) => {
    const a = 2 * Math.PI * i / count
    return point(rx * Math.cos(a), rz * Math.sin(a))
  })
}

export function edges(ring: Ring) {
  const points = openRing(ring)
  return points.map((a, i) => {
    const b = points[(i + 1) % points.length]
    const dx = b[0] - a[0], dz = b[1] - a[1]
    const angle = Math.atan2(dz, dx)
    return { a, b, length: Math.hypot(dx, dz), angle, point: axisAt(a, angle) }
  })
}

// Bounded miters keep narrow cornices continuous, including at concave corners.
export function offset(ring: Ring, distance: number): Ring {
  const sides = edges(ring)
  const area = sides.reduce((sum, { a, b }) => sum + a[0] * b[1] - b[0] * a[1], 0)
  return sides.map(({ a, angle }, i) => {
    const prev = sides.at(i - 1)!.angle
    const d = Math.sign(area) * distance / Math.max(0.5, 1 + Math.cos(angle - prev))
    return [a[0] + (Math.sin(angle) + Math.sin(prev)) * d, a[1] - (Math.cos(angle) + Math.cos(prev)) * d]
  })
}

export function detailMaterial(materials: Set<Material>) {
  const material = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.75 })
  materials.add(material)
  return material
}

// Accumulate static details per building. They stay pickable with their parent,
// share one material, and are culled together without a draw call per window.
export class Parts {
  private positions: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private color = new Color()

  private vertices(points: readonly XYZ[], color: string) {
    const start = this.positions.length / 3
    this.color.set(color)
    for (const [x, y, z] of points) {
      this.positions.push(x, y, z)
      this.colors.push(this.color.r, this.color.g, this.color.b)
    }
    return start
  }

  quad(a: XYZ, b: XYZ, c: XYZ, d: XYZ, color: string) {
    const i = this.vertices([a, b, c, d], color)
    this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }

  face(rings: readonly Ring[], y: number | ((p: Point) => number), color: string) {
    const surface = surfaceGeometry(rings, 0)
    const points = surface.getAttribute('position')
    const start = this.vertices(Array.from({ length: points.count }, (_, i) => {
      const p: Point = [points.getX(i), points.getZ(i)]
      return level(p, typeof y === 'number' ? y : y(p))
    }), color)
    for (const idx of surface.index!.array) this.indices.push(start + idx)
    surface.dispose()
  }

  connect(bottom: readonly XYZ[], top: readonly XYZ[], color: string, closed = true) {
    for (let i = 0; i < bottom.length - (closed ? 0 : 1); i++) {
      const j = (i + 1) % bottom.length
      this.quad(bottom[i], bottom[j], top[j], top[i], color)
    }
  }

  wall(ring: Ring, low: number, high: number, color: string) {
    const pts = openRing(ring)
    this.connect(pts.map(p => level(p, low)), pts.map(p => level(p, high)), color)
  }

  slab(ring: Ring, low: number, high: number, color: string, top = color) {
    this.wall(ring, low, high, color)
    this.face([ring], high, top)
  }

  band(ring: Ring, low: number, high: number, width: number, color: string, inset = 0) {
    const outer = offset(ring, width / 2 - inset), inner = offset(ring, -width / 2 - inset)
    this.wall(outer, low, high, color)
    this.wall(inner, low, high, color)
    for (const h of [low, high]) this.connect(outer.map(p => level(p, h)), inner.map(p => level(p, h)), color)
  }

  box(center: Point, y: number, width: number, height: number, depth: number, angle: number, color: string) {
    const pt = axisAt(center, angle)
    const w = width / 2, d = depth / 2
    const v = [pt(-w, -d), pt(w, -d), pt(w, d), pt(-w, d)]
    const a = v.map(p => level(p, y - height / 2))
    const b = v.map(p => level(p, y + height / 2))
    this.connect(a, b, color)
    this.quad(a[0], a[1], a[2], a[3], color)
    this.quad(b[3], b[2], b[1], b[0], color)
  }

  beam(a: Point, b: Point, y: number, width: number, height: number, color: string) {
    const dx = b[0] - a[0], dz = b[1] - a[1]
    this.box(mix(a, b, 0.5), y, Math.hypot(dx, dz), height, width, Math.atan2(dz, dx), color)
  }

  addTo(group: Group, material: MeshStandardMaterial, casts = true) {
    if (!this.indices.length) return
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    geometry.setIndex(this.indices)
    geometry.computeVertexNormals()
    const mesh = new Mesh(geometry, material)
    mesh.castShadow = casts
    mesh.receiveShadow = true
    group.add(mesh)
  }
}
