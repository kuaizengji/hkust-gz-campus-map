import { CanvasTexture, Float32BufferAttribute, RepeatWrapping, SRGBColorSpace } from 'three'
import type { BufferGeometry } from 'three'
import { buildingModel, campusBuildings } from '../data/campus'
import type { Point, Ring } from '../data/campus'
import { disc, landscape } from './geometry'
import { axisAt, mix, Parts } from './modelParts'

function canvas(size: number) {
  const surface = document.createElement('canvas')
  surface.width = surface.height = size
  return surface.getContext('2d')!
}

function texture(ctx: CanvasRenderingContext2D) {
  const map = new CanvasTexture(ctx.canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return map
}

// Bake small-scale variations and contact darkening once, not on each orbit.
export function groundMaps() {
  let seed = 107
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const size = 1280, span = 1152
  const land = canvas(size)
  land.fillStyle = 'white'
  land.fillRect(0, 0, size, size)
  for (const n of [46, 160, 512]) {
    const patch = canvas(n)
    const image = patch.createImageData(n, n)
    for (let i = 0; i < image.data.length; i += 4) {
      const value = Math.floor(120 + 135 * random())
      image.data[i] = value
      image.data[i + 1] = value + 8
      image.data[i + 2] = value - 4
      image.data[i + 3] = 255
    }
    patch.putImageData(image, 0, 0)
    land.globalAlpha = 0.19
    land.drawImage(patch.canvas, 0, 0, size, size)
  }
  land.globalAlpha = 1
  land.translate(size / 2, size / 2)
  land.scale(size / span, size / span)
  land.lineJoin = 'round'
  function trace(path: Ring) {
    land.beginPath()
    land.moveTo(...path[0])
    for (const p of path.slice(1)) land.lineTo(...p)
  }
  for (const a of campusBuildings) {
    const { style } = buildingModel(a)
    if (style === 'library' || style === 'admin' || style === 'halls') continue
    trace(a.rings[0])
    land.closePath()
    land.strokeStyle = '#303f5221'
    for (const width of [14, 8, 4, 2]) {
      land.lineWidth = width
      land.stroke()
    }
  }
  // Avoid sampling the edge of the noise pattern as a long streak outside campus.
  land.resetTransform()
  land.strokeStyle = '#e2e6e2'
  land.lineWidth = 8
  land.strokeRect(0, 0, size, size)
  const grass = texture(land)
  const stone = canvas(512)
  stone.fillStyle = '#eeeef1'
  stone.fillRect(0, 0, 512, 512)
  for (let j = 0; j < 16; j++) {
    for (let i = -1; i < 9; i++) {
      stone.fillStyle = 'rgba(63,72,82,' + random() * 0.1 + ')'
      stone.fillRect(i * 64 + j % 2 * 32, j * 32, 64, 32)
      stone.strokeStyle = '#626c774d'
      stone.strokeRect(i * 64 + j % 2 * 32, j * 32, 64, 32)
    }
  }
  const paving = texture(stone)
  paving.wrapS = paving.wrapT = RepeatWrapping
  const channel = canvas(512)
  channel.fillStyle = '#d3e5ee'
  channel.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 3800; i++) {
    channel.fillStyle = i % 2 ? '#ffffff30' : '#658c9b1b'
    channel.fillRect(random() * 512, random() * 512, random() * 44, 1 + random() * 3)
  }
  const water = texture(channel)
  water.wrapS = water.wrapT = RepeatWrapping
  const vegetated: string[] = [landscape.lawn, landscape.lawnLight, landscape.planting, landscape.campus, landscape.field]
  return (geometry: BufferGeometry, color: string) => {
    const map = vegetated.includes(color) ? grass : color === landscape.water ? water :
      color === landscape.path || color === landscape.paving ? paving : null
    if (!map) return null
    const attr = geometry.getAttribute('position')
    const uv = new Float32Array(attr.count * 2)
    for (let i = 0; i < attr.count; i++) {
      const x = attr.getX(i), z = attr.getZ(i)
      if (map === grass) {
        uv[2 * i] = 0.5 + x / span
        uv[2 * i + 1] = 0.5 - z / span
      } else {
        const scale = map === water ? 21 : 13
        uv[2 * i] = (0.86 * x + 0.51 * z) / scale
        uv[2 * i + 1] = (0.86 * z - 0.51 * x) / scale
      }
    }
    geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    return map
  }
}

// Long spaces between the lab wings are landscaped courtyards. Use the
// mapped taper of each pair rather than rectangular, world-aligned lawns.
const courts: [Point, Point, Point, Point][] = [
  [[-280, -93], [-179, -62], [-175, -69], [-269, -113]],
  [[-256, -144], [-162, -102], [-152, -118], [-230, -173]],
  [[-217, -209], [-134, -146], [-126, -151], [-203, -225]],
  [[-46, 17], [31, 89], [48, 70], [-36, 9]],
  [[-18, -15], [69, 43], [79, 7], [-9, -34]],
  [[6, -63], [100, -25], [112, -46], [9, -74]],
]
export function courtyards() {
  return courts.map(([a, b, c, d]) => {
    const row = (t: number): Ring => [mix(a, d, t), mix(b, c, t)]
    const [left, right] = row(0.18)
    const [left2, right2] = row(0.82)
    return {
      lawn: [left, right, right2, left2],
      walk: row(0.62),
      trees: row(0.32),
    }
  })
}

// Inferred hardscape in the entrance photographs and SE masterplan. These
// surfaces add no POIs or routing data. The axes use the campus grid in metres.
export function promenades(parts: Parts, bird: Point, stripe: (p: Ring, w: number, y: number, color: string) => void) {
  const gate = axisAt(bird, 0.54)
  const grid = axisAt([0, 0], 0.54)
  const walk = (u: number) => [gate(u - 0.6, 31), gate(u - 0.6, 92)]
  stripe(walk(0), 19, 0.243, landscape.paving)
  stripe(walk(0), 6.3, 0.253, landscape.path)
  for (const side of [-1, 1]) {
    stripe(walk(side * 6.44), 2.95, 0.253, '#939b9b')
    stripe(walk(side * 8.53), 1.34, 0.254, '#9dbeb1')
    stripe(walk(side * 7.88), 0.13, 0.258, '#efebe2')
    for (let i = 0; i < 7; i++) {
      const p = gate(4.2 * side - 0.6, 44 + 7 * i)
      parts.box(p, .32, 1.7, .15, 5.94, .54, '#c5c3b7')
      parts.box(p, .415, 1.52, .13, 5.79, .54, '#719448')
    }
  }

  // High Street changes direction towards the easternmost accommodation.
  const street: Ring = [[101, 196], [241, 193], [386, 191], [411, 189], [432, 184], [505, 168]]
    .map(([u, v]) => grid(u, v))
  stripe(street, 23, .147, landscape.paving)
  stripe(street, 16.5, .248, landscape.path)
  for (const [start, end] of [[132, 157], [170, 201], [214, 234], [265, 293], [303, 330], [342, 364], [375, 386], [401, 423], [437, 471], [480, 500]]) {
    const mid = (start + end) / 2
    const turn = mid < 393 ? -.018 : -.216
    const v = mid < 393 ? 191 + (386 - mid) * .018 : 191 + (399 - mid) * .216
    const origin = grid(mid, v)
    const pt = axisAt(origin, .54 + turn)
    parts.box(origin, .34, end - start, .19, 3.45, .54 + turn, '#b2ad9c')
    parts.box(origin, .51, end - start - .3, .23, 3.15, .54 + turn, '#789646')
    for (let u = start + 2; u < end - 1; u += 2.2) {
      const p = pt(u - mid, .58 * Math.sin(u))
      parts.slab(disc(p, 1.1, 8), .54, 1 + .22 * Math.cos(u), '#58723e', '#809b50')
    }
    for (const side of [-1, 1]) {
      parts.box(pt(0, side * 1.85), .62, 4.8, .58, .63, .54 + turn, '#a8a08e')
      parts.box(pt(0, side * 1.85), .94, 4.94, .10, .72, .54 + turn, '#aa7e54')
    }
  }
}
