import {
  ACESFilmicToneMapping, MOUSE, OrthographicCamera, PCFShadowMap, Raycaster, Spherical,
  SRGBColorSpace, TOUCH, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { campusBuildings, places, placesById } from '../data/campus'
import type { LayerOptions, Point, ViewMode } from '../data/campus'
import { phaseTwo } from '../data/phaseTwo'
import type { CampusScope } from '../data/phaseTwo'
import { disposeMaterials } from './geometry'
import { createCampusScene } from './scene'

export type LabelPosition = { id: string; x: number; y: number; inView: boolean }
export type MapFrame = { labels: LabelPosition[]; azimuth: number; zoom: number; metersPerPixel: number }
export type Viewer = ReturnType<typeof createCampusViewer>
type Callbacks = {
  onFrame: (frame: MapFrame) => void
  onPick: (id: string) => void
  onFailure: () => void
}

const phaseOneHome = new Vector3(43, 0, 46)
const phaseOnePoints = campusBuildings.flatMap(({ rings }) => rings[0])
const phaseTwoPoints = phaseTwo.ranges.flatMap((rings) => rings[0])
const allPoints = [...phaseOnePoints, ...phaseTwoPoints]
const homeAngle = -0.57
const homeTilt = 0.827
const topTilt = 0.004
const cameraDistance = 1120

export function createCampusViewer(container: HTMLElement, callbacks: Callbacks, initialScope: CampusScope) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
  const canvas = renderer.domElement
  canvas.className = 'map-canvas'
  canvas.setAttribute('aria-hidden', 'true')
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.85
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true

  const scene = createCampusScene(invalidate)
  canvas.dataset.model = 'preview'
  void scene.ready.then(loaded => {
    if (stopped) return
    canvas.dataset.model = loaded ? 'blender' : 'lightweight'
    renderer.shadowMap.needsUpdate = true
    invalidate()
  })
  container.appendChild(canvas)
  const camera = new OrthographicCamera(-620, 620, 450, -450, 1, 5000)
  const controls = new OrbitControls(camera, canvas)
  controls.target.copy(phaseOneHome)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  controls.enableDamping = !reduceMotion.matches
  controls.dampingFactor = 0.18
  controls.rotateSpeed = 0.66
  controls.zoomSpeed = 0.8
  controls.panSpeed = 1
  controls.minZoom = 0.42
  controls.maxZoom = 24
  controls.minPolarAngle = topTilt
  controls.maxPolarAngle = 1.33
  controls.mouseButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN }
  controls.touches = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN }
  camera.position.setFromSpherical(new Spherical(cameraDistance, homeTilt, homeAngle)).add(phaseOneHome)
  controls.update()

  let mode: ViewMode = '3d'
  let scope = initialScope
  let atOverview = true
  scene.setScope(scope)
  let lastThreeAngle = homeAngle
  let lastThreeTilt = homeTilt
  let width = 1
  let height = 1
  let frame = 0
  let waterFrame = 0
  let lastDraw = 0
  let onScreen = true
  let stopped = false
  let flight: { start: number; from: Pose; to: Pose } | undefined
  const vector = new Vector3()
  const screen = new Vector2()
  const caster = new Raycaster()
  type Pose = { target: Vector3; angle: number; tilt: number; zoom: number }

  function invalidate() {
    if (frame || stopped) return
    cancelAnimationFrame(waterFrame)
    frame = requestAnimationFrame(render)
  }

  function size() {
    width = Math.max(1, container.clientWidth)
    height = Math.max(1, container.clientHeight)
    const zoomPerMeter = Math.min(width / (width < 650 ? 1120 : 1275), height / 830)
    const horizontalExtent = width / (2 * zoomPerMeter)
    const verticalExtent = height / (2 * zoomPerMeter)
    camera.left = -horizontalExtent
    camera.right = horizontalExtent
    camera.top = verticalExtent
    camera.bottom = -verticalExtent
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 650 ? 1.4 : 1.75))
    renderer.setSize(width, height, false)
    if (atOverview && !flight) applyPose(overview())
    invalidate()
  }

  function overview(): Pose {
    const narrowOverview = width < 590 && scope !== 'phase1'
    const angle = mode === '3d' ? (narrowOverview ? 0.28 : homeAngle) : 0
    const tilt = mode === '3d' ? (narrowOverview ? 0.61 : homeTilt) : topTilt
    if (scope === 'phase1' && mode === '3d') {
      return { target: phaseOneHome.clone(), angle, tilt, zoom: 1 }
    }
    const points = scope === 'phase2' ? phaseTwoPoints : scope === 'phase1' ? phaseOnePoints : allPoints
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    const screenPoints = points.map(([x, z]): Point => [cos * x - sin * z, sin * x + cos * z])
    const minX = Math.min(...screenPoints.map(([x]) => x))
    const maxX = Math.max(...screenPoints.map(([x]) => x))
    const minZ = Math.min(...screenPoints.map(([, z]) => z))
    const maxZ = Math.max(...screenPoints.map(([, z]) => z))
    const centerX = (minX + maxX) / 2
    const centerZ = (minZ + maxZ) / 2
    const fitX = (camera.right - camera.left) * 0.91 / (maxX - minX)
    const fitZ = (camera.top - camera.bottom) * 0.79 / ((maxZ - minZ) * Math.cos(tilt) + 36)
    const target = new Vector3(cos * centerX + sin * centerZ, 0, -sin * centerX + cos * centerZ)
    return { target, angle, tilt, zoom: Math.max(controls.minZoom, Math.min(fitX, fitZ)) }
  }

  function current(): Pose {
    return {
      target: controls.target.clone(),
      angle: controls.getAzimuthalAngle(),
      tilt: controls.getPolarAngle(),
      zoom: camera.zoom,
    }
  }

  function applyPose(pose: Pose) {
    controls.target.copy(pose.target)
    camera.position.setFromSpherical(new Spherical(cameraDistance, pose.tilt, pose.angle)).add(pose.target)
    camera.zoom = pose.zoom
    camera.updateProjectionMatrix()
    controls.update()
  }

  function fly(destination: Pose) {
    const start = current()
    // Flush remaining pointer inertia before a programmed change of camera pose.
    controls.enableDamping = false
    controls.update()
    applyPose(start)
    controls.enableDamping = !reduceMotion.matches
    if (reduceMotion.matches) {
      flight = undefined
      applyPose(destination)
      invalidate()
      return
    }
    const change = destination.angle - start.angle
    destination.angle = start.angle + Math.atan2(Math.sin(change), Math.cos(change))
    flight = { start: performance.now(), from: start, to: destination }
    invalidate()
  }

  function draw(time: number) {
    lastDraw = time
    if (!reduceMotion.matches) scene.water.time.value = time / 1000
    renderer.render(scene.scene, camera)
  }

  // While the camera is still, skip controls, shadow updates and DOM labels.
  function ripple(time: number) {
    if (stopped || frame || !onScreen || reduceMotion.matches) return
    if (time - lastDraw >= 1000 / (width < 650 ? 20 : 24) - 0.5) draw(time)
    waterFrame = requestAnimationFrame(ripple)
  }

  function render(time: number) {
    frame = 0
    if (stopped) return
    if (flight) {
      const { from, to, start } = flight
      const raw = Math.min(1, Math.max(0, (time - start) / 510))
      const t = 1 - (1 - raw) ** 3
      const lerp = (a: number, b: number) => a + (b - a) * t
      applyPose({
        target: from.target.clone().lerp(to.target, t),
        angle: lerp(from.angle, to.angle), tilt: lerp(from.tilt, to.tilt), zoom: lerp(from.zoom, to.zoom),
      })
      if (raw < 1) invalidate()
      else flight = undefined
    } else {
      controls.update()
    }

    const metersPerPixel = (camera.right - camera.left) / (camera.zoom * width)
    // Rebuild cached tree shadows only when the canopy geometry changes.
    if (scene.setDetail(metersPerPixel)) renderer.shadowMap.needsUpdate = true
    draw(time)
    if (!frame && onScreen && !reduceMotion.matches && metersPerPixel < 0.45 && scene.water.inView(camera)) {
      waterFrame = requestAnimationFrame(ripple)
    }
    callbacks.onFrame({
      labels: places.map((place) => {
        vector.set(place.point[0], place.altitude + 3, place.point[1]).project(camera)
        return {
          id: place.id,
          x: (vector.x + 1) * width / 2,
          y: (1 - vector.y) * height / 2,
          inView: Math.abs(vector.x) < 1 && Math.abs(vector.y) < 1 && vector.z >= -1 && vector.z <= 1,
        }
      }),
      azimuth: Math.abs(controls.getAzimuthalAngle()) < 1e-7 ? 0 : controls.getAzimuthalAngle(),
      zoom: camera.zoom,
      metersPerPixel,
    })
  }

  function handleControls() {
    const x = controls.target.x
    const z = controls.target.z
    const dx = Math.max(-1060, Math.min(1060, x)) - x
    const dz = Math.max(-980, Math.min(1050, z)) - z
    if (dx || dz) {
      controls.target.x += dx
      controls.target.z += dz
      camera.position.x += dx
      camera.position.z += dz
    }
    invalidate()
  }

  let press: { id: number; x: number; y: number } | undefined
  const pointers = new Set<number>()

  function onDown(event: PointerEvent) {
    pointers.add(event.pointerId)
    if (pointers.size !== 1 || event.button !== 0) {
      press = undefined
      return
    }
    press = { id: event.pointerId, x: event.clientX, y: event.clientY }
  }

  function onMove(event: PointerEvent) {
    if (event.pointerId === press?.id && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 6) press = undefined
  }

  function onUp(event: PointerEvent) {
    pointers.delete(event.pointerId)
    if (!press || event.pointerId !== press.id) return
    press = undefined
    const rect = canvas.getBoundingClientRect()
    screen.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2)
    caster.setFromCamera(screen, camera)
    for (const hit of caster.intersectObjects(scene.pickable, true)) {
      let object = hit.object
      while (object.parent && object.visible && !object.userData.placeId) object = object.parent
      if (!object.visible) continue
      const id: unknown = object.userData.placeId
      if (typeof id === 'string' && object.parent?.visible) {
        callbacks.onPick(id)
        return
      }
    }
  }

  function cancelPick(event: PointerEvent) {
    pointers.delete(event.pointerId)
    press = undefined
  }

  function onContextLoss(event: Event) {
    event.preventDefault()
    callbacks.onFailure()
  }

  const interrupt = () => {
    atOverview = false
    flight = undefined
  }
  const observer = new ResizeObserver(size)
  observer.observe(container)
  const visibility = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    if (onScreen) invalidate()
  })
  visibility.observe(container)
  reduceMotion.addEventListener('change', invalidate)
  controls.addEventListener('start', interrupt)
  controls.addEventListener('change', handleControls)
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointercancel', cancelPick)
  canvas.addEventListener('lostpointercapture', cancelPick)
  canvas.addEventListener('webglcontextlost', onContextLoss)
  size()

  return {
    setLayers(layers: LayerOptions) {
      scene.setLayers(layers)
      invalidate()
    },
    setScope(next: CampusScope) {
      if (scope === next) return
      scope = next
      scene.setScope(scope)
      renderer.shadowMap.needsUpdate = true
      atOverview = true
      fly(overview())
    },
    setView(next: ViewMode) {
      if (next === mode) return
      const pose = flight?.to ?? current()
      if (next === 'plan') {
        lastThreeAngle = pose.angle
        lastThreeTilt = pose.tilt
      }
      mode = next
      controls.enableRotate = next === '3d'
      controls.mouseButtons.LEFT = next === '3d' ? MOUSE.ROTATE : MOUSE.PAN
      controls.touches.ONE = next === '3d' ? TOUCH.ROTATE : TOUCH.PAN
      fly(atOverview ? overview() : {
        ...pose, angle: mode === 'plan' ? 0 : lastThreeAngle, tilt: mode === 'plan' ? topTilt : lastThreeTilt,
      })
    },
    select(id: string | null, focus: boolean) {
      scene.setSelected(id)
      const place = id ? placesById.get(id) : undefined
      if (place && focus) {
        atOverview = false
        const pose = flight?.to ?? current()
        fly({
          ...pose,
          target: new Vector3(place.point[0], Math.min(place.altitude * 0.28, 8), place.point[1]),
          angle: mode === '3d' ? place.focus?.angle ?? pose.angle : pose.angle,
          tilt: mode === '3d' ? place.focus?.tilt ?? pose.tilt : pose.tilt,
          zoom: place.focus?.zoom ?? Math.max(Math.min(pose.zoom, 8), place.category === 'sports' ? 2.1 : 2.5),
        })
      } else {
        invalidate()
      }
    },
    reset() {
      lastThreeAngle = homeAngle
      lastThreeTilt = homeTilt
      atOverview = true
      fly(overview())
    },
    north() {
      atOverview = false
      fly({ ...(flight?.to ?? current()), angle: 0 })
    },
    zoom(factor: number) {
      atOverview = false
      const pose = flight?.to ?? current()
      fly({ ...pose, zoom: Math.max(controls.minZoom, Math.min(controls.maxZoom, pose.zoom * factor)) })
    },
    redraw: invalidate,
    destroy() {
      stopped = true
      cancelAnimationFrame(frame)
      cancelAnimationFrame(waterFrame)
      visibility.disconnect()
      reduceMotion.removeEventListener('change', invalidate)
      scene.dispose()
      observer.disconnect()
      controls.dispose()
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', cancelPick)
      canvas.removeEventListener('lostpointercapture', cancelPick)
      canvas.removeEventListener('webglcontextlost', onContextLoss)
      const geometries = new Set<{ dispose: () => void }>()
      scene.scene.traverse((object) => {
        if ('geometry' in object) geometries.add(object.geometry as { dispose: () => void })
        if ('isInstancedMesh' in object) (object as unknown as { dispose: () => void }).dispose()
        if ('shadow' in object) (object as unknown as { shadow: { dispose: () => void } }).shadow.dispose()
      })
      for (const geometry of geometries) geometry.dispose()
      disposeMaterials(scene.materials)
      renderer.dispose()
      canvas.remove()
    },
  }
}
