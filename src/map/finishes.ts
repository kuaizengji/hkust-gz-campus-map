import { CanvasTexture, DoubleSide, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three'
import type { Material } from 'three'
import type { BuildingStyle } from '../data/campus'

export type Finish = BuildingStyle | 'glass' | 'screen'
const tiles: Record<Finish, [meters: number, panel: string, glazing: string, sill: string]> = {
  academic: [21, '#e8ebee', '#607d90', '#273e56'],
  admin: [19, '#f2ede3', '#829bb5', '#273a54'],
  glass: [12, '#a2b2bc', '#708eab', '#23384d'],
  library: [12, '#8d9caa', '#6481a1', '#1d2e45'],
  activity: [12, '#c2ae8e', '#57737a', '#253846'],
  halls: [10, '#ecebe5', '#75a3ac', '#315360'],
  sports: [10, '#c2d1d1', '#5d747e', '#344554'],
  screen: [8, '#b5642c', '#d78d4e', '#8c4220'],
  residential: [17, '#eee9df', '#56697b', '#252e39'],
  utility: [16, '#d5d9d9', '#849699', '#516671'],
}

function tile(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  paint(canvas.getContext('2d')!)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.wrapS = map.wrapT = RepeatWrapping
  map.anisotropy = 4
  return map
}

function facade(style: Finish) {
  return tile(512, 128, ctx => {
    const [, panel, glass, shade] = tiles[style]
    function rect(x: number, y: number, w: number, h: number, color: string) {
      ctx.fillStyle = color
      ctx.fillRect(x, y, w, h)
    }
    if (style === 'screen') {
      for (let x = 0; x < 512; x += 16) {
        rect(x, 0, 16, 128, panel)
        rect(x, 0, 3, 128, shade)
        rect(x + 3, 0, 4, 128, glass)
      }
      return
    }
    const labs = style === 'academic', dorm = style === 'residential'
    const head = labs ? 17 : dorm ? 6 : 5
    const sill = labs ? 90 : dorm ? 115 : 119
    const gradient = ctx.createLinearGradient(0, head, 0, sill)
    gradient.addColorStop(0, shade)
    gradient.addColorStop(0.28, glass)
    gradient.addColorStop(0.7, glass)
    gradient.addColorStop(1, shade)
    rect(0, 0, 512, 128, panel)
    ctx.fillStyle = gradient
    ctx.fillRect(0, head, 512, sill - head)
    for (let x = 0; x < 512; x += 32) {
      const tint = Math.sin(x * 9.68) * 0.12
      rect(x, head, 32, sill - head, tint < 0 ? 'rgba(11,21,47,' + -tint + ')' : 'rgba(214,234,255,' + tint + ')')
      rect(x, head, 1.9, sill - head, shade)
      rect(x + 2, head, 1, sill - head, '#b0bdc680')
    }
    rect(0, head + 14, 512, 2, shade)
    rect(0, sill - 12, 512, 2, '#d8e2f075')
    if (dorm) {
      for (let x = 0; x < 512; x += 128) {
        rect(x, 0, 12, 128, panel)
        rect(x + 12, head, 5, sill, '#283443')
        rect(x + 82, 0, 40, 128, '#815031')
        for (let j = 0; j < 5; j++) rect(x + 84 + 8 * j, 0, 3, 128, '#c08a57')
        rect(x + 12, 82, 70, 4, '#aeb8bd')
        rect(x + 12, 86, 70, 28, '#19263887')
      }
    } else if (style === 'admin' || labs) {
      const panels = labs ? [[0, 24], [236, 24], [404, 13]] : [[0, 32], [116, 17], [164, 18], [224, 43], [412, 30], [465, 20]]
      for (const [x, width] of panels) {
        rect(x, 0, width, 128, panel)
        rect(x + width, head, 3, sill - head, shade)
        for (let j = 4; j < width; j += 5) rect(x + j, head, 1, sill - head, '#737b8033')
      }
    }
    const overhang = ctx.createLinearGradient(0, 0, 0, 25)
    overhang.addColorStop(0, '#0a131e90')
    overhang.addColorStop(1, '#0a131e00')
    ctx.fillStyle = overhang
    ctx.fillRect(0, 0, 512, 25)
    rect(0, 124, 512, 4, '#3c465350')
  })
}

export function buildingFinishes(materials: Set<Material>) {
  const walls = new Map<Finish, MeshStandardMaterial>()
  const roofs = new Map<string, MeshStandardMaterial>()
  // World-space UVs on the caps keep the expansion joints at one scale.
  const pavers = tile(256, 256, ctx => {
    for (let x = 0; x < 256; x += 32) for (let y = 0; y < 256; y += 32) {
      const value = 249 + Math.round(5 * Math.sin(11 * x + y))
      ctx.fillStyle = 'rgb(' + [value, value, value].join(',') + ')'
      ctx.fillRect(x, y, 32, 32)
      ctx.strokeStyle = '#797f8538'
      ctx.strokeRect(x, y, 32, 32)
    }
  })
  pavers.repeat.setScalar(1 / 16)
  return {
    wall(style: Finish) {
      let material = walls.get(style)
      if (!material) {
        material = new MeshStandardMaterial({ map: facade(style), roughness: 0.53, side: DoubleSide })
        materials.add(material)
        walls.set(style, material)
      }
      return { material, period: tiles[style][0] }
    },
    roof(color: string) {
      let material = roofs.get(color)
      if (!material) {
        material = new MeshStandardMaterial({ map: pavers, color, roughness: 0.91 })
        materials.add(material)
        roofs.set(color, material)
      }
      return material
    },
  }
}
