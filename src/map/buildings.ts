import {
  BoxGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Group, LineBasicMaterial,
  Mesh, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace,
} from 'three'
import type { Material } from 'three'
import { areaCenter, buildingModel } from '../data/campus'
import type { Area, BuildingStyle, Point, Ring } from '../data/campus'
import { flatGeometry, inArea, openRing, outline, surfaceGeometry } from './geometry'

const facadeColors: Record<BuildingStyle, readonly [frame: string, glass: string, shade: string]> = {
  academic: ['#e4e4d7', '#69868d', '#456472'],
  residential: ['#dfdbcd', '#7d9293', '#56656a'],
  admin: ['#f1e8d6', '#6b858c', '#466574'],
  library: ['#dbdfd3', '#718c96', '#355d70'],
  activity: ['#dbded0', '#819a9c', '#506f78'],
  halls: ['#d4d9c8', '#89a0a1', '#6a827d'],
  sports: ['#d6dcd4', '#91a5a5', '#67838b'],
  utility: ['#e0dfd2', '#9faeaa', '#778b89'],
}
const roofColors: Record<BuildingStyle, string> = {
  academic: '#e3e6dc',
  residential: '#dedbcc',
  admin: '#eee7d5',
  library: '#dce5d9',
  activity: '#aabe83',
  halls: '#99ae78',
  sports: '#e5e8dc',
  utility: '#dedfd3',
}

function facadeTexture(style: BuildingStyle) {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 64
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Cannot create a facade texture')
  const [frame, glass, shade] = facadeColors[style]
  context.fillStyle = frame
  context.fillRect(0, 0, 128, 64)
  const grad = context.createLinearGradient(0, 10, 0, 53)
  grad.addColorStop(0, shade)
  grad.addColorStop(0.42, glass)
  grad.addColorStop(1, shade)
  context.fillStyle = grad
  if (style === 'residential') {
    context.fillRect(8, 12, 27, 43)
    context.fillRect(47, 12, 34, 43)
    context.fillRect(93, 12, 23, 43)
    context.fillStyle = '#aaa999'
    context.fillRect(44, 42, 40, 4)
    context.fillRect(0, 57, 128, 3)
  } else {
    context.fillRect(0, 11, 128, 43)
    context.fillStyle = frame
    for (let x = 0; x < 128; x += style === 'library' ? 22 : 32) {
      context.fillRect(x, 11, style === 'library' ? 4 : 2.5, 43)
    }
    context.fillRect(0, 46, 128, 2)
  }
  context.fillStyle = shade
  context.globalAlpha = 0.24
  context.fillRect(0, 60, 128, 4)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.anisotropy = 8
  return texture
}

function wallGeometry(rings: readonly Ring[], low: number, high: number, floors: number, repeat: number) {
  const positions: number[] = []
  const uv: number[] = []
  for (const ring of rings) {
    const vertices = openRing(ring)
    let u = 0
    for (const [i, [ax, az]] of vertices.entries()) {
      const [bx, bz] = vertices[(i + 1) % vertices.length]
      const next = u + Math.hypot(bx - ax, bz - az) / repeat
      positions.push(ax, low, az, bx, low, bz, ax, high, az, ax, high, az, bx, low, bz, bx, high, bz)
      uv.push(u, 0, next, 0, u, floors, u, floors, next, 0, next, floors)
      u = next
    }
  }
  const geometry = flatGeometry(positions)
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  return geometry
}

function clip(ring: Ring, center: Point, axis: Point, limit: number, direction: 1 | -1): Ring {
  const out: Point[] = []
  const input = openRing(ring)
  const side = ([x, z]: Point) => ((x - center[0]) * axis[0] + (z - center[1]) * axis[1] - limit) * direction
  for (const [i, current] of input.entries()) {
    const previous = input.at(i - 1)!
    const here = side(current)
    const there = side(previous)
    if ((here >= 0) !== (there >= 0)) {
      const t = there / (there - here)
      out.push([previous[0] + (current[0] - previous[0]) * t, previous[1] + (current[1] - previous[1]) * t])
    }
    if (here >= 0) out.push(current)
  }
  return out
}

export function createBuildingMeshes(materials: Set<Material>) {
  const materialSets = new Map<BuildingStyle, { walls: MeshStandardMaterial; roof: MeshStandardMaterial }>()
  const edgeMaterial = new LineBasicMaterial({ color: '#7f9183', transparent: true, opacity: 0.25 })
  const equipment = new MeshStandardMaterial({ color: '#9ba8a2', roughness: 0.82 })
  const solar = new MeshStandardMaterial({ color: '#687e82', roughness: 0.59 })
  const hardwareGeometry = new BoxGeometry(1, 1, 1)
  const concrete = new MeshStandardMaterial({ color: '#c7d0c4', roughness: 0.85, side: DoubleSide })
  for (const material of [edgeMaterial, equipment, solar, concrete]) materials.add(material)

  function getMaterials(style: BuildingStyle) {
    const existing = materialSets.get(style)
    if (existing) return existing
    const walls = new MeshStandardMaterial({
      map: facadeTexture(style),
      roughness: 0.88,
      side: DoubleSide,
    })
    const roof = new MeshStandardMaterial({ color: roofColors[style], roughness: 0.9 })
    materials.add(walls)
    materials.add(roof)
    const pair = { walls, roof }
    materialSets.set(style, pair)
    return pair
  }

  return (area: Area, context = false) => {
    const model = buildingModel(area)
    const { style, height, floors } = model
    const palette = getMaterials(style)
    const group = new Group()
    const ring = area.rings[0]
    const center = areaCenter(ring)

    function prism(rings: readonly Ring[], low: number, high: number, tileFloors: number, trim = true) {
      if (rings[0].length < 3) return
      const walls = new Mesh(wallGeometry(rings, low, high, tileFloors, style === 'library' ? 12 : 6.4), palette.walls)
      const roof = new Mesh(surfaceGeometry(rings, high), palette.roof)
      walls.castShadow = !context
      walls.receiveShadow = true
      roof.receiveShadow = true
      group.add(walls, roof)
      if (trim && !context) group.add(outline(rings[0], high + 0.07, edgeMaterial))
    }

    function roofUnit(x: number, z: number, width: number, depth: number, angle: number, material = equipment) {
      const sample: Point[] = [
        [x - width / 2, z - depth / 2], [x + width / 2, z - depth / 2],
        [x + width / 2, z + depth / 2], [x - width / 2, z + depth / 2],
      ]
      if (!sample.every((point) => inArea(point, area.rings))) return
      const part = new Mesh(hardwareGeometry, material)
      const rise = material === solar ? 0.45 : 1.8
      part.position.set(x, height + rise / 2, z)
      part.scale.set(width, rise, depth)
      part.rotation.y = angle
      part.castShadow = true
      part.receiveShadow = true
      group.add(part)
    }

    if (style === 'admin') {
      const axis: Point = [0.866, 0.5]
      const span = openRing(ring).map(([x, z]) => (x - center[0]) * axis[0] + (z - center[1]) * axis[1])
      const min = Math.min(...span)
      const max = Math.max(...span)
      prism(area.rings, 0, 10.5, 3)
      const tiers = [
        { cut: 6, low: 10.5, high: 17.5, floors: 2 },
        { cut: 18, low: 17.5, high: height, floors: 2 },
      ]
      for (const { cut, low, high, floors } of tiers) {
        const profile = clip(clip(ring, center, axis, min + cut, 1), center, axis, max - cut, -1)
        prism([profile], low, high, floors)
      }
    } else if (style === 'library') {
      const axis: Point = [0.9, 0.436]
      // The two end volumes carry the upper library over the central canal.
      const shoulder = 15
      const low = 7.4
      prism([clip(ring, center, axis, -shoulder, -1)], 0, low, 1.5, false)
      prism([clip(ring, center, axis, shoulder, 1)], 0, low, 1.5, false)
      prism(area.rings, low, height, 3.5)
      const underside = clip(clip(ring, center, axis, -shoulder, 1), center, axis, shoulder, -1)
      const archBase = new Mesh(surfaceGeometry([underside], low - 0.04), concrete)
      group.add(archBase)
      roofUnit(center[0] + 3, center[1] - 3, 12, 4.8, -0.46, solar)
    } else {
      prism(area.rings, 0, height, floors)
      if (!context && (style === 'academic' || style === 'residential')) {
        const track = openRing(ring)
        let longest = 0
        let axis = [1, 0]
        for (const [i, p] of track.entries()) {
          const q = track[(i + 1) % track.length]
          const length = Math.hypot(q[0] - p[0], q[1] - p[1])
          if (length > longest) {
            longest = length
            axis = [(q[0] - p[0]) / length, (q[1] - p[1]) / length]
          }
        }
        const angle = -Math.atan2(axis[1], axis[0])
        for (const offset of (style === 'academic' ? [-18, 0, 18] : [-8, 8])) {
          roofUnit(center[0] + axis[0] * offset, center[1] + axis[1] * offset, 9, 4.8, angle, offset === 0 ? solar : equipment)
        }
      }
    }
    return group
  }
}
