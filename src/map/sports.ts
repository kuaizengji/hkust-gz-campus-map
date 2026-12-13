import { CanvasTexture, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import type { Group, Material } from 'three'
import { areaCenter } from '../data/campus'
import type { Point, Ring } from '../data/campus'
import type { Envelope } from './buildings'
import { disc, landscape } from './geometry'
import { axisAt, edges, ellipse, level, offset, Parts } from './modelParts'

const white = '#f9f9f3'
const galvanized = '#c4cbd2'
const trackAngle = -0.265
type Stripe = (path: Ring, width: number, y: number, color: string) => void
type Surface = (rings: readonly Ring[], y: number, color: string) => void

function closed(ring: Ring): Ring {
  return [...ring, ring[0]]
}

export function trackAndField(center: Point, parts: Parts, surface: Surface, stripe: Stripe) {
  const pt = axisAt(center, trackAngle)
  const line = (points: Ring, width = 0.17) => stripe(points.map(([x, z]) => pt(x, z)), width, 0.145, white)
  // HKUST(GZ) Athletics: 84.39 m straights, R36.5 m, eight 1.22 m lanes,
  // with two extra sprint lanes on the stand side.
  function oval(radius: number) {
    const half = 84.39 / 2
    return [1, -1].flatMap(sign => Array.from({ length: 49 }, (_, i) => {
      const a = i * Math.PI / 48
      return pt(sign * radius * Math.cos(a), sign * (half + radius * Math.sin(a)))
    }))
  }
  const inner = oval(36.5), outer = oval(36.5 + 8 * 1.22)
  surface([oval(47.7)], 0.078, '#559983')
  surface([outer], 0.082, landscape.track)
  surface([inner], 0.088, '#69994d')
  surface([[pt(-48.7, -61), pt(-36.5, -61), pt(-36.5, 61), pt(-48.7, 61)]], 0.094, landscape.track)
  for (let i = 0; i <= 10; i++) {
    const r = 36.5 + i * 1.22
    if (i <= 8) stripe(closed(oval(r)), 0.105, 0.11, white)
    line([[-r, -61], [-r, 61]], 0.105)
    if (i < 8) {
      const a = 2 * Math.PI * i * 1.22 / (r + 0.6)
      line([[r * Math.cos(a), 42.195 + r * Math.sin(a)], [(r + 1.22) * Math.cos(a), 42.195 + (r + 1.22) * Math.sin(a)]], 0.16)
    }
  }
  for (const v of [-55, -45, 42.195, 55]) line([[-48.7, v], [-36.5, v]])
  for (let i = 0; i < 16; i++) {
    const z = 105 * (i / 16 - 0.5), end = z + 105 / 16
    surface([[pt(-34, z), pt(34, z), pt(34, end), pt(-34, end)]], 0.12, i % 2 ? '#639e49' : '#47873f')
  }
  line([[-34, -52.5], [34, -52.5], [34, 52.5], [-34, 52.5], [-34, -52.5]], 0.24)
  line([[-34, 0], [34, 0]])
  line(closed(disc([0, 0], 9.15, 56)))
  surface([disc(center, 0.26)], 0.16, white)
  parts.box(pt(0, -61), 0.104, 27.5, 0.026, 1.45, trackAngle, landscape.track)
  for (const s of [-1, 1]) {
    const end = 52.5 * s
    for (const [w, d] of [[20.16, 16.5], [9.16, 5.5]]) {
      line([[-w, end], [-w, end - d * s], [w, end - d * s], [w, end]])
    }
    surface([disc(pt(0, 41.5 * s), 0.24)], 0.16, white)
    line(Array.from({ length: 25 }, (_, i) => {
      const a = (i / 12 - 1) * Math.acos(5.5 / 9.15)
      return [9.15 * Math.sin(a), s * (41.5 - 9.15 * Math.cos(a))]
    }))
    for (const x of [-3.66, 3.66]) {
      parts.box(pt(x, end), 1.35, 0.16, 2.44, 0.16, trackAngle, white)
      parts.box(pt(x, end + s), 1.0, 0.1, 1.78, 0.12, trackAngle, white)
    }
    parts.box(pt(0, end), 2.57, 7.48, 0.15, 0.16, trackAngle, white)
    for (let k = -9; k <= 9; k++) parts.box(pt(k * 0.4, end + s), 1.03, 0.028, 1.8, 0.04, trackAngle, white)
    for (let i = 0; i < 6; i++) parts.box(pt(0, end + s), 0.26 + i * 0.32, 7.32, 0.028, 0.04, trackAngle, white)
    const u = s * 17
    parts.box(pt(u, -61), 0.113, 6.5, 0.044, 3.1, trackAngle, '#e3c99a')
    for (const x of [-51, 49]) {
      const lamp = pt(x, 48 * s)
      parts.box(lamp, 11, 0.39, 22, 0.39, trackAngle, galvanized)
      parts.box(lamp, 22, 0.48, 2.15, 4.5, trackAngle, '#606f7b')
      for (let j = -2; j <= 2; j++) for (const h of [21.55, 22.43]) {
        parts.box(pt(x - Math.sign(x) * 0.26, 48 * s + j * 0.88), h, 0.22, 0.68, 0.73, trackAngle, white)
      }
    }
  }
}

export function court(ring: Ring, sport: string, parts: Parts, surface: Surface, stripe: Stripe) {
  const sides = edges(ring)
  const long = sides.reduce((a, b) => a.length > b.length ? a : b)
  const w = Math.min(...sides.map(s => s.length)) / 2, h = long.length / 2
  const angle = long.angle - Math.PI / 2
  const pt = axisAt(areaCenter(ring), angle)
  const mark = (points: Ring) => stripe(points.map(([u, v]) => pt(u, v)), 0.115, 0.119, white)
  const basket = sport === 'basketball'
  surface([ring], 0.088, basket ? '#b57359' : sport === 'badminton' ? '#378675' : landscape.court)
  stripe(ring, 0.15, 0.115, white)
  mark([[-w, 0], [w, 0]])
  if (basket) {
    mark(closed(disc([0, 0], 1.75, 32)))
    for (const s of [-1, 1]) {
      const y = (h - 5.7) * s
      const key: Ring = [[-2.35, h * s], [-2.35, y], [2.35, y], [2.35, h * s]]
      surface([key.map(([u, v]) => pt(u, v))], 0.102, '#748e9b')
      mark(key)
      mark(closed(disc([0, y], 1.76, 28)))
      mark(Array.from({ length: 27 }, (_, i) => [6.55 * Math.cos(i * Math.PI / 26), (h - 1.5 - 6.55 * Math.sin(i * Math.PI / 26)) * s]))
      parts.box(pt(0, h * s), 1.75, 0.19, 3.5, 0.19, angle, '#345d5b')
      parts.box(pt(0, (h - 0.55) * s), 3.36, 0.17, 0.18, 1.22, angle, galvanized)
      parts.box(pt(0, (h - 1.11) * s), 3.67, 1.8, 1.06, 0.1, angle, white)
      parts.band(disc(pt(0, (h - 1.44) * s), 0.24, 10), 3.15, 3.23, 0.055, '#d35429')
    }
  } else {
    const singles = w * 0.765, service = h * 0.54
    mark([[0, -service], [0, service]])
    for (const s of [-1, 1]) {
      mark([[s * singles, -h], [s * singles, h]])
      mark([[-singles, s * service], [singles, s * service]])
      parts.box(pt(w * s, 0), 0.68, 0.09, 1.17, 0.09, angle, '#364751')
    }
    parts.box(pt(0, 0), 0.71, 2 * w, 0.74, 0.042, angle, '#566471')
    parts.box(pt(0, 0), 1.1, 2 * w, 0.08, 0.06, angle, white)
  }
}

export function grandstand({ parts, ring, walls, height }: Envelope) {
  const pt = axisAt(areaCenter(ring), trackAngle)
  const base = offset(ring, -1.4)
  walls([base], 0, 3.25, 1, 'utility')
  parts.slab(base, 3.23, 3.62, white)
  for (let row = 0; row < 8; row++) {
    const x = 3.5 - row * 0.9
    const y = 3.76 + row * 0.4
    parts.box(pt(x, 0), y, 1, 0.4, 63, trackAngle, galvanized)
    for (let block = -3; block <= 3; block++) {
      const l = 8.9 * block
      parts.box(pt(x, l), y + 0.33, 0.57, 0.28, 7.7, trackAngle, row % 2 ? '#657582' : '#495d70')
      parts.box(pt(x - 0.28, l), y + 0.51, 0.1, 0.61, 7.7, trackAngle, '#596c7f')
    }
  }
  for (let i = -3; i <= 3; i++) {
    parts.box(pt(-5, 9 * i), height / 2, 0.43, height, 0.65, trackAngle, white)
    parts.box(pt(-0.6, 9 * i), height - 0.32, 12.2, 0.39, 0.45, trackAngle, white)
  }
  parts.slab(ring, height, height + 0.52, '#e8e9e6', white)
  parts.face([ring], height, '#d0d3d4')
}

// In the topping-out aerial looking across the sports hall toward C-11,
// the two inscriptions face opposite edges of the oval standing-seam roof.
function roofLetters(group: Group, materials: Set<Material>, center: Point, peak: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 1536
  canvas.height = 1024
  const ctx = canvas.getContext('2d')!
  ctx.translate(768, 512)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = '#151e27'
  ctx.shadowOffsetY = 6
  ctx.shadowOffsetX = 2
  ctx.shadowBlur = 3
  ctx.fillStyle = '#fffcf3'
  for (const line of ['HKUST(GZ)', '香港科技大学（广州）']) {
    const english = line[0] === 'H'
    ctx.font = english ? 'bold 102px Arial, sans-serif' : 'bold 90px "Microsoft YaHei", "PingFang SC", sans-serif'
    Array.from(line).forEach((ch, i) => {
      const a = (i - (line.length - 1) / 2) * (english ? .174 : .16)
      ctx.save()
      ctx.translate(639 * Math.sin(a), 424 * Math.cos(a))
      ctx.rotate(-Math.atan2(424 * Math.sin(a), 639 * Math.cos(a)))
      ctx.fillText(ch, 0, 0)
      ctx.restore()
    })
    ctx.rotate(Math.PI)
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  const material = new MeshStandardMaterial({ map, alphaTest: .28, roughness: .67 })
  materials.add(material)
  const letters = new Mesh(new PlaneGeometry(78.8, 53.4), material)
  letters.name = 'sports-sign'
  letters.position.set(center[0], peak + .04, center[1])
  letters.rotation.order = 'YXZ'
  letters.rotation.set(-Math.PI / 2, .02, 0)
  group.add(letters)
}

function sportsSign(group: Group, materials: Set<Material>, outline: Ring) {
  // Face the tennis courts on the west end of the copper-coloured screen.
  const wall = edges(outline).find(({ a, length }) => a[0] < 240 && a[1] < 146 && length > 11)
  if (!wall) return
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 320
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#222830'
  ctx.textAlign = 'center'
  ctx.font = 'bold 162px "Microsoft YaHei", "PingFang SC", sans-serif'
  ctx.fillText('体育馆', 384, 163)
  ctx.font = 'bold 88px Arial, sans-serif'
  ctx.fillText('SPORTS HALL', 384, 278)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  const material = new MeshStandardMaterial({ map, alphaTest: 0.36 })
  materials.add(material)
  const sign = new Mesh(new PlaneGeometry(10.8, 4.5), material)
  const [x, z] = wall.point(wall.length / 2, 0.075)
  sign.name = 'sports-sign'
  sign.position.set(x, 8, z)
  sign.rotation.y = -wall.angle
  group.add(sign)
}

export function sportsHall({ parts, walls, ring, height: peak }: Envelope, group: Group, materials: Set<Material>) {
  const height = peak - 3.68
  const pt = axisAt([294, 215], 0.59)
  const upper = offset(ring, 1.45)
  walls([ring], 0, 4.1, 1, 'glass')
  parts.band(ring, 3.77, 4.2, 6.6, white)
  walls([upper], 4.18, height, 1, 'screen')
  sportsSign(group, materials, upper)
  roofLetters(group, materials, pt(-60, -6), peak)
  parts.slab(upper, height - 0.24, height, '#e2dad1', '#869e58')
  parts.band(upper, height, height + 0.6, 0.48, white)
  parts.band(upper, height + 0.01, height + 0.11, 2.5, '#c57c51', 3.1)
  // The larger raised roof drum faces the track. Vents follow the roof garden.
  const drum = ellipse(pt(-60, -6), 40, 27, -0.02, 64)
  parts.slab(drum, height, height + 3.4, '#555e69', '#8e98a0')
  parts.band(drum, height + 3.4, height + 3.68, 0.46, '#454e59')
  for (let j = -10; j <= 10; j++) {
    const half = Math.sqrt(1 - (j / 11) ** 2) * 39.5
    parts.box(axisAt(pt(-60, -6), -0.02)(0, j * 2.42), height + 3.46, half * 2, 0.12, 0.1, -0.02, galvanized)
  }
  const path: Point[] = []
  for (let i = 0; i < 64; i++) {
    const u = -18 + i * 1.98
    path.push(pt(u, -12 + 8 * Math.sin(u / 9) + 0.0037 * u * (u - 48)))
  }
  const border = (d: number) => path.map(p => level(axisAt(p, 0.59)(0, d), height + 0.09))
  parts.connect(border(-1.35), border(1.35), '#e2c8a7', false)
  for (let i = 0; i < 8; i++) {
    const center = pt(-17 + 14 * i, -36 + 0.0038 * (14 * i - 9) ** 2)
    const base = disc(center, 3, 16), rim = disc(center, 2.1, 16)
    parts.connect(base.map(p => level(p, height)), rim.map(p => level(p, height + 2.75)), '#648699')
    parts.slab(rim, height + 2.75, height + 3.11, white, '#aed3db')
  }
}
