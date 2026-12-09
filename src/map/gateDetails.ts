import {
  BoxGeometry, CanvasTexture, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh,
  MeshStandardMaterial, PlaneGeometry, Shape, SRGBColorSpace, TextureLoader,
} from 'three'
import type { Material } from 'three'
import { gateOne } from '../data/campus'
import type { Point } from '../data/campus'

function paintedTexture(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')!
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return { context, texture }
}

function nationalFlag() {
  const { context, texture } = paintedTexture(360, 240)
  context.scale(12, 12)
  context.fillStyle = '#ee1c25'
  context.fillRect(0, 0, 30, 20)
  context.fillStyle = '#ffff00'

  // The flag construction uses a 30-by-20 grid. A point of each small star faces the large star.
  const stars = [[5, 5, 3], [10, 2, 1], [12, 4, 1], [12, 7, 1], [10, 9, 1]] as const
  for (const [x, y, radius] of stars) {
    const heading = radius === 3 ? -Math.PI / 2 : Math.atan2(5 - y, 5 - x)
    context.beginPath()
    for (let index = 0; index < 10; index++) {
      const angle = heading + index * Math.PI / 5
      const length = radius * (index % 2 === 0 ? 1 : (3 - Math.sqrt(5)) / 2)
      context.lineTo(x + length * Math.cos(angle), y + length * Math.sin(angle))
    }
    context.closePath()
    context.fill()
  }
  return texture
}

function foldedFlag(width: number) {
  const geometry = new PlaneGeometry(width, width / 1.5, 18, 7)
  geometry.translate(width / 2, -width / 3, 0)
  const position = geometry.getAttribute('position')
  for (let index = 0; index < position.count; index++) {
    const x = position.getX(index)
    const y = position.getY(index)
    const fraction = x / width
    position.setY(index, y - 0.19 * fraction * fraction)
    position.setZ(index, fraction * Math.sin(fraction * 10 - y * 1.4) * 0.24)
  }
  geometry.computeVertexNormals()
  return geometry
}

function stoneAndSchoolFlag(redraw: () => void) {
  const stone = paintedTexture(1152, 240)
  const flag = paintedTexture(360, 240)
  stone.context.fillStyle = '#ecebe6'
  stone.context.fillRect(0, 0, 1152, 240)
  stone.context.fillStyle = '#1a3551'
  stone.context.font = 'bold 58px "Microsoft YaHei", "PingFang SC", sans-serif'
  stone.context.fillText('香港科技大学（广州）', 194, 86)
  stone.context.font = 'bold 37px Arial, sans-serif'
  stone.context.fillText('THE HONG KONG UNIVERSITY OF SCIENCE', 194, 144)
  stone.context.fillText('AND TECHNOLOGY (GUANGZHOU)', 194, 195)
  flag.context.fillStyle = '#17377f'
  flag.context.fillRect(0, 0, 360, 240)

  const emblem = new Image()
  emblem.onload = () => {
    // Use the university emblem already bundled for the site's watermark.
    stone.context.globalCompositeOperation = 'multiply'
    stone.context.drawImage(emblem, 41, 10, 110, 173, 57, 29, 116, 182)
    const emblemMask = document.createElement('canvas')
    emblemMask.width = 110
    emblemMask.height = 173
    const mask = emblemMask.getContext('2d')!
    mask.drawImage(emblem, 41, 10, 110, 173, 0, 0, 110, 173)
    const pixels = mask.getImageData(0, 0, 110, 173)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const ink = 255 - Math.min(pixels.data[i], pixels.data[i + 1], pixels.data[i + 2])
      pixels.data[i + 3] *= Math.min(1, ink / 166)
      pixels.data.fill(255, i, i + 3)
    }
    mask.putImageData(pixels, 0, 0)
    flag.context.drawImage(emblemMask, 146, 65, 68, 107)
    flag.texture.needsUpdate = true
    stone.texture.needsUpdate = true
    redraw()
  }
  emblem.src = import.meta.env.BASE_URL + 'brand/hkust-gz-emblem.png'
  return { stoneMap: stone.texture, schoolFlag: flag.texture }
}

export function addGateOneDetails(campus: Group, materials: Set<Material>, redraw: () => void) {
  const { stoneMap, schoolFlag } = stoneAndSchoolFlag(redraw)
  const regionalFlag = new TextureLoader().load(import.meta.env.BASE_URL + 'brand/regional-flag.png', redraw)
  regionalFlag.colorSpace = SRGBColorSpace
  const slab = new MeshStandardMaterial({ color: '#e8e6e0', roughness: 0.82 })
  const lettering = new MeshStandardMaterial({ map: stoneMap, roughness: 0.82 })
  const metal = new MeshStandardMaterial({ color: '#bbc1c7', roughness: 0.5, metalness: 0.32 })
  materials.add(slab)
  materials.add(lettering)
  materials.add(metal)

  function standAt(point: Point, id: string) {
    const stand = new Group()
    stand.rotation.y = gateOne.angle
    stand.position.set(point[0], 0.22, point[1])
    stand.userData.placeId = id
    campus.add(stand)
    return stand
  }

  const gate = standAt(gateOne.point, 'gate')
  const island = new Mesh(new BoxGeometry(8.4, 0.16, 12.4), slab)
  island.position.set(0, 0.08, 8.6)
  island.receiveShadow = true
  gate.add(island)
  const turf = new MeshStandardMaterial({ color: '#a3b485', roughness: 1 })
  materials.add(turf)
  const grass = new Mesh(new BoxGeometry(7.55, 0.05, 11.55), turf)
  grass.position.set(0, 0.17, 8.6)
  grass.receiveShadow = true
  gate.add(grass)
  for (const x of [-8.15, -4.7, 4.7, 8.15]) {
    const post = new Mesh(new BoxGeometry(0.18, 1.02, 0.18), metal)
    post.position.set(x, 0.51, -2)
    post.castShadow = true
    gate.add(post)
  }

  const stone = standAt(gateOne.stone, 'name-stone')
  const base = new Mesh(new BoxGeometry(8.15, 0.19, 1.22), slab)
  base.position.y = 0.095
  base.receiveShadow = true
  stone.add(base)
  const outline = new Shape()
  outline.moveTo(-3.85, 0.19)
  outline.lineTo(3.85, 0.19)
  outline.lineTo(3.85, 1.79)
  outline.lineTo(-3.85, 1.79)
  outline.closePath()
  const body = new Mesh(new ExtrudeGeometry(outline, {
    depth: 0.67, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 2,
  }), slab)
  body.position.z = -0.335
  body.castShadow = true
  body.receiveShadow = true
  stone.add(body)
  const face = new Mesh(new PlaneGeometry(7.7, 1.6), lettering)
  face.position.set(0, 0.99, 0.374)
  face.receiveShadow = true
  stone.add(face)

  const flags = standAt(gateOne.flags, 'flag-platform')
  const platform = new Mesh(new BoxGeometry(9.4, 0.32, 3.1), slab)
  platform.position.y = 0.16
  platform.receiveShadow = true
  flags.add(platform)
  const flagRow = [
    { x: -3.2, height: 11.9, width: 2.45, map: regionalFlag },
    { x: 0, height: 13.8, width: 2.85, map: nationalFlag() },
    { x: 3.2, height: 11.9, width: 2.45, map: schoolFlag },
  ]
  for (const { x, height, width, map } of flagRow) {
    const pole = new Mesh(new CylinderGeometry(0.06, 0.115, height, 10), metal)
    pole.position.set(x, 0.32 + height / 2, 0)
    pole.castShadow = true
    flags.add(pole)
    const socket = new Mesh(new CylinderGeometry(0.17, 0.22, 0.4, 12), metal)
    socket.position.set(x, 0.52, 0)
    flags.add(socket)
    const clothMaterial = new MeshStandardMaterial({ map, side: DoubleSide, roughness: 0.88 })
    materials.add(clothMaterial)
    const cloth = new Mesh(foldedFlag(width), clothMaterial)
    cloth.position.set(x + 0.085, height + 0.2, 0)
    flags.add(cloth)
  }

  return [gate, stone, flags]
}
