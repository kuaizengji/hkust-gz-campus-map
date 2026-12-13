import {
  CanvasTexture,
  EquirectangularReflectionMapping,
  Group,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
} from 'three'
import type { Material, Object3D } from 'three'
import assetUrl from '../models/campus.glb?url'
import { disposeMaterials } from './geometry'

// A soft sky and tree line give the glazing a changing reflection on orbit.
// Only the glass and metal use this tiny local lighting map.
function reflectedSky() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const c = canvas.getContext('2d')!
  const gradient = c.createLinearGradient(0, 0, 0, 128)
  for (const [stop, color] of [
    [0, '#81acda'],
    [0.32, '#c0dcf0'],
    [0.48, '#fffbef'],
    [0.52, '#a6c0bf'],
    [0.62, '#5e7666'],
    [1, '#777974'],
  ] as const)
    gradient.addColorStop(stop, color)
  c.fillStyle = gradient
  c.fillRect(0, 0, 256, 128)
  for (let i = 0; i < 256; i++) {
    const y = 66 + Math.cos(i * 0.1) * 4 + Math.sin(i * 0.3) * 2
    c.fillStyle = i % 43 > 15 ? '#3f5a54' : '#93a5a8'
    c.fillRect(i, y, 1, 11)
  }
  const map = new CanvasTexture(canvas)
  map.mapping = EquirectangularReflectionMapping
  map.colorSpace = SRGBColorSpace
  return map
}

// The lightweight first paint is usable immediately. Replace only the
// contents of each carrier, retaining its POI, visibility and picking.
export function architecture(materials: Set<Material>, redraw: () => void) {
  const carriers = new Map<string, Group>()
  const details: Object3D[] = []
  let active = true
  let near = false
  const abort = new AbortController()

  function register(id: string, group: Group) {
    group.userData.carrier = id
    carriers.set(id, group)
    return group
  }

  async function load() {
    const [{ GLTFLoader }, { MeshoptDecoder }, data] = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/libs/meshopt_decoder.module.js'),
      fetch(assetUrl, { signal: abort.signal }).then((response) => {
        if (!response.ok) throw new Error('Campus model HTTP ' + response.status)
        return response.arrayBuffer()
      }),
    ])
    if (!active) return false
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const { scene } = await loader.parseAsync(data, '')
    const loaded = new Set<Material>()
    const byId = new Map<string, Object3D[]>()
    for (const node of scene.children) {
      const { assetId } = node.userData
      if (!byId.has(assetId)) byId.set(assetId, [])
      byId.get(assetId)!.push(node)
      node.traverse((mesh) => {
        if (!(mesh instanceof Mesh)) return
        mesh.castShadow = !node.userData.closeUp
        mesh.receiveShadow = true
        const mat = mesh.material
        if (mat instanceof MeshStandardMaterial) {
          if (mat.map) mat.map.anisotropy = 4
          loaded.add(mat)
        }
      })
    }
    const missing = [...carriers.keys()].filter((key) => !byId.has(key))
    if (!active || missing.length || byId.size !== carriers.size) {
      scene.traverse((child) => {
        if (child instanceof Mesh) child.geometry.dispose()
      })
      disposeMaterials(loaded)
      if (active) throw new Error('Geometry IDs do not match map: ' + missing.join(', '))
      return false
    }
    const sky = reflectedSky()
    for (const mat of loaded) {
      if (mat instanceof MeshStandardMaterial && mat.metalness > 0.08) {
        mat.envMap = sky
        mat.envMapIntensity = mat.roughness < 0.4 ? 0.85 : 0.42
      }
      materials.add(mat)
    }
    for (const [id, group] of carriers) {
      for (const child of [...group.children]) {
        if (child.name === 'sports-sign') continue
        group.remove(child)
        child.traverse((node) => {
          if (node instanceof Mesh) node.geometry.dispose()
        })
      }
      for (const node of byId.get(id)!) {
        if (node.userData.closeUp) {
          node.visible = near
          details.push(node)
        }
        group.add(node)
      }
    }
    redraw()
    return true
  }

  return {
    register,
    load: () =>
      load().catch((error) => {
        if (active) console.warn('保留轻量校园模型', error)
        return false
      }),
    detail(metersPerPixel: number) {
      const show = metersPerPixel < 0.67
      if (near === show) return
      near = show
      for (const node of details) node.visible = near
    },
    dispose() {
      active = false
      abort.abort()
      carriers.clear()
      details.length = 0
    },
  }
}
