import {
  CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, DoubleSide,
  ExtrudeGeometry, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh, Line,
  LineDashedMaterial, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry, Scene, Shape, Vector3,
} from 'three'
import type { BufferGeometry, Material } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { areaCenter, campusBuildings, gateOne, inside, osm, placesById, placeByGeometry, surroundingBuildings } from '../data/campus'
import type { LayerOptions, Point, Ring } from '../data/campus'
import { createBuildingMeshes } from './buildings'
import { addGateOneDetails } from './gateDetails'
import { createPhaseTwoLayer } from './phaseTwoLayer'
import type { CampusScope } from '../data/phaseTwo'
import { disc, distanceToLine, flatGeometry, inArea, landscape, ribbonGeometry, roadWidth, surfaceGeometry } from './geometry'

const redBird = placesById.get('red-bird')!.point

// Schematic planting beds and paths follow the organization visible in the phase-I plan and aerial views.
export const lawns: Ring[] = [
  [[-394, 21], [-348, 69], [-323, 166], [-257, 192], [-238, 157], [-303, 131], [-329, 74]],
  [[-385, 24], [-334, 41], [-308, 78], [-273, 103], [-203, 117], [-210, 139], [-275, 118], [-326, 103], [-368, 66]],
  [[-205, 130], [-180, 116], [-134, 133], [-91, 182], [-122, 244], [-214, 198]],
  [[-346, 31], [-307, -35], [-269, -89], [-232, -9], [-238, 56], [-284, 77]],
  [[-312, -201], [-252, -287], [-187, -248], [-171, -219], [-205, -178], [-257, -154]],
  [[-224, -304], [-167, -368], [11, -266], [-41, -205], [-95, -233]],
  [[-86, -260], [-56, -269], [19, -224], [47, -204], [8, -162], [-27, -177]],
  [[143, -151], [199, -158], [272, -100], [249, -37], [182, -62], [139, -76]],
  [[164, 31], [193, 7], [224, 32], [207, 108], [141, 133], [123, 108]],
  [[-96, 264], [-33, 152], [17, 180], [52, 221], [36, 248], [-18, 299]],
  [[72, 243], [141, 253], [149, 295], [124, 323], [75, 309], [51, 280]],
  [[195, 324], [236, 300], [287, 310], [304, 350], [275, 374], [249, 354]],
  [[190, -469], [259, -441], [268, -383], [205, -371], [140, -417]],
]
const campusCanal: Ring = [
  [44, -341], [19, -285], [-5, -236], [-32, -172], [-48, -124], [-62, -100],
  [-88, -76], [-100, -52], [-108, -37], [-110, -17], [-127, 8], [-140, 17], [-148, 31],
]
const gardenPaths: Ring[] = [
  [[-240, 185], [-230, 167], [-217, 143], [-204, 119], [-187, 100]],
  [[-350, 65], [-319, 92], [-291, 116], [-244, 133], [-220, 152]],
  [[-300, 163], [-289, 145], [-271, 132], [-252, 117], [-218, 108]],
  [[-219, 160], [-198, 171], [-184, 196], [-146, 213], [-101, 224]],
  [[-200, 118], [-161, 134], [-147, 153], [-124, 182], [-111, 193], [-93, 189]],
  [[-162, 23], [-142, 4], [-133, -29], [-126, -61], [-88, -111], [-68, -150], [-54, -168]],
  [[-132, 28], [-118, 14], [-102, -16], [-97, -47], [-72, -61], [-40, -100], [-22, -143]],
  [[-133, -111], [-92, -127], [-48, -123], [-10, -100]],
  [[-183, -40], [-144, -37], [-117, -29], [-69, -7], [-39, 19]],
  [[-64, -208], [-81, -231], [-103, -247], [-133, -266]],
  [[-28, -194], [-6, -207], [12, -226], [24, -249]],
]
const plantedAvenues: Ring[] = [
  [[-249, 177], [-217, 121]], [[-230, 191], [-198, 132]],
  [[-358, 51], [-308, 78], [-267, 105], [-211, 135]],
  [[-164, 152], [-109, 182], [-62, 211], [-21, 235], [29, 265], [74, 286]],
  [[-294, -51], [-270, -102], [-248, -152], [-216, -197]],
  [[-152, 21], [-125, -17], [-116, -48], [-110, -71], [-78, -111], [-64, -144]],
  [[-62, 26], [-43, -18], [-25, -52], [3, -102], [25, -125]],
  [[140, 126], [169, 78], [193, 35], [216, -18]],
  [[230, 132], [270, 127], [317, 152], [363, 187], [408, 229]],
  [[310, -98], [347, -57], [382, -17], [429, 14]],
  [[-28, 297], [38, 333], [103, 372], [168, 409], [237, 448], [311, 486], [394, 526]],
]
const campusSoftOutline: Ring = [
  [-364, 187], [-406, 84], [-414, -49], [-381, -184], [-328, -273], [-231, -383], [-174, -437],
  [-55, -385], [63, -332], [201, -480], [284, -466], [388, -358], [469, -229], [549, -35],
  [491, 124], [459, 248], [434, 539], [395, 563], [64, 377], [-144, 265],
]

function curved(points: Ring, samples = 24): Ring {
  const line = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, 0, z)))
  return line.getPoints(samples).map(({ x, z }) => [x, z])
}

export function roadInCampus(points: Ring, name?: string) {
  return name === '笃学路' || points.some((point) => inside(point, osm.boundary))
}

export function createCampusScene(redraw: () => void) {
  const scene = new Scene()
  scene.background = new Color(landscape.background)
  const hemi = new HemisphereLight('#fcfbef', '#adb69a', 2.04)
  const sun = new DirectionalLight('#fff7e6', 2.15)
  sun.position.set(-395, 570, 270)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -620, right: 620, top: 640, bottom: -640, near: 90, far: 1800 })
  sun.shadow.normalBias = 0.5
  sun.shadow.bias = -0.00045
  sun.shadow.intensity = 0.72
  scene.add(hemi, sun)
  const campus = new Group()
  const context = new Group()
  scene.add(campus, context)
  const materials = new Set<Material>()
  const colors = new Map<string, MeshStandardMaterial>()

  function matte(color: string) {
    const known = colors.get(color)
    if (known) return known
    const material = new MeshStandardMaterial({ color, roughness: 0.91, side: DoubleSide })
    materials.add(material)
    colors.set(color, material)
    return material
  }

  const ground = new Mesh(new PlaneGeometry(6100, 6100), matte(landscape.ground))
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.12
  ground.receiveShadow = true
  scene.add(ground)

  // Batch ground surfaces and line ribbons by color, with a separate group for context.
  const campusMeshes = new Map<MeshStandardMaterial, BufferGeometry[]>()
  const contextMeshes = new Map<MeshStandardMaterial, BufferGeometry[]>()

  function addSurface(geometry: BufferGeometry, color: string, primary = true) {
    const batches = primary ? campusMeshes : contextMeshes
    const mat = matte(color)
    const list = batches.get(mat) ?? []
    if (geometry.hasAttribute('normal') && geometry.getAttribute('position').count > 0) {
      list.push(geometry.index ? geometry.toNonIndexed() : geometry)
      if (geometry.index) geometry.dispose()
    } else {
      geometry.dispose()
    }
    batches.set(mat, list)
  }

  const surface = (rings: readonly Ring[], y: number, color: string, primary = true) => {
    const geometry = surfaceGeometry(rings, y)
    geometry.deleteAttribute('uv')
    addSurface(geometry, color, primary)
  }
  const stripe = (points: Ring, width: number, y: number, color: string, primary = true) =>
    addSurface(ribbonGeometry(points, width, y), color, primary)

  surface([campusSoftOutline], -0.08, landscape.campus)
  for (const [i, ring] of lawns.entries()) surface([ring], 0.008, i % 3 ? landscape.lawnLight : landscape.lawn)
  for (const area of osm.areas) {
    const primary = inside(areaCenter(area.rings[0]), osm.boundary)
    if (area.kind === 'water') {
      surface(area.rings, 0.098, landscape.water)
      stripe(area.rings[0], 1.25, 0.14, landscape.shoreline)
    }
    if (area.kind === 'green') surface(area.rings, 0.025, landscape.planting, primary)
    if (area.kind === 'paving') surface(area.rings, 0.16, landscape.paving, primary)
    if (area.kind === 'sport') {
      const track = area.tags.leisure === 'track'
      const court = ['tennis', 'basketball', 'volleyball'].includes(area.tags.sport ?? '')
      const largeArea = area.tags.leisure === 'sports_centre'
      if (track && area.rings.length > 1) {
        surface([area.rings[0]], 0.036, landscape.field, primary)
        surface(area.rings, 0.056, landscape.track, primary)
        const outer = area.rings[0]
        const origin = areaCenter(outer)
        for (const factor of [0.97, 0.94, 0.91]) {
          stripe(outer.map(([x, z]) => [origin[0] + (x - origin[0]) * factor, origin[1] + (z - origin[1]) * factor]), 0.34, 0.069, landscape.courtLines, primary)
        }
      } else {
        const color = court ? landscape.court : largeArea ? landscape.lawnLight : landscape.field
        surface(area.rings, largeArea ? 0.033 : 0.062, color, primary)
        if (!largeArea) stripe(area.rings[0], 0.38, 0.075, landscape.courtLines, primary)
      }
    }
  }

  for (const line of osm.lines) {
    const { kind, tags, points } = line
    if (kind === 'road') {
      const primary = roadInCampus(points, tags.name)
      const path = ['path', 'footway', 'steps', 'pedestrian'].includes(tags.highway ?? '')
      const bridge = tags.bridge && tags.bridge !== 'no'
      const y = bridge ? 1.05 : path ? 0.21 : 0.19
      const width = roadWidth(tags)
      if (!path) stripe(points, width + 1.1, y - 0.014, landscape.streetEdge, primary)
      stripe(points, width, y, path ? landscape.path : landscape.street, primary)
    } else if (kind === 'rail') {
      stripe(points, 3.2, 0.42, landscape.rail, false)
    } else if (kind === 'water' && tags.name !== '沙湾水道') {
      const width = tags.waterway === 'river' ? 11 : tags.waterway === 'ditch' ? 1.45 : 3.8
      stripe(points, width, 0.086, landscape.water)
    }
  }

  const waterCurve = curved(campusCanal, 49)
  stripe(waterCurve, 9, 0.08, landscape.shoreline)
  stripe(waterCurve, 7.3, 0.105, landscape.water)
  for (const [i, path] of gardenPaths.entries()) stripe(curved(path), i === 0 ? 8 : 3.2, 0.24, landscape.path)

  surface([disc(redBird, 30), disc(redBird, 25)], 0.31, '#e6dac3')
  surface([disc(redBird, 24.8), disc(redBird, 18.4)], 0.28, '#859e71')
  surface([disc(redBird, 18.2), disc(redBird, 14.3)], 0.32, '#9bbfc1')
  surface([disc(redBird, 13.9)], 0.36, '#e3ddd0')
  surface([disc(redBird, 10), disc(redBird, 9.6)], 0.38, '#a1716d')
  surface([disc(redBird, 2.9)], 0.42, '#b7afa2')

  const fieldCenter: Point = [366, 85]
  const fieldPoint = (u: number, v: number): Point => [fieldCenter[0] + u * 0.967 + v * 0.255, fieldCenter[1] - u * 0.255 + v * 0.967]
  const fieldLines = (points: Ring) => stripe(points.map(([u, v]) => fieldPoint(u, v)), 0.47, 0.072, landscape.courtLines)
  fieldLines([[-27, -48], [27, -48], [27, 48], [-27, 48], [-27, -48]])
  fieldLines([[-27, 0], [27, 0]])
  for (const sign of [-1, 1]) fieldLines([[-13, sign * 48], [-13, sign * 34], [13, sign * 34], [13, sign * 48]])
  const centerCircle = disc(fieldCenter, 7, 24)
  stripe([...centerCircle, centerCircle[0]], 0.4, 0.072, landscape.courtLines)

  for (const [target, batches] of [[campus, campusMeshes], [context, contextMeshes]] as const) {
    for (const [material, geometries] of batches) {
      if (!geometries.length) continue
      const combined = mergeGeometries(geometries)
      geometries.forEach((geometry) => geometry.dispose())
      if (!combined) continue
      const mesh = new Mesh(combined, material)
      mesh.receiveShadow = true
      target.add(mesh)
    }
  }

  const boundaryMaterial = new LineDashedMaterial({ color: landscape.boundary, dashSize: 11, gapSize: 7, transparent: true, opacity: 0.84 })
  materials.add(boundaryMaterial)
  const boundary = new Line(flatGeometry(osm.boundary.flatMap(([x, z]) => [x, 1.3, z])), boundaryMaterial)
  boundary.computeLineDistances()
  scene.add(boundary)

  const buildings = createBuildingMeshes(materials)
  const pickable: Object3D[] = []
  for (const area of [...campusBuildings, ...surroundingBuildings]) {
    const isContext = surroundingBuildings.includes(area)
    const model = buildings(area, isContext)
    const place = placeByGeometry.get(area.id)
    if (place) {
      model.userData.placeId = place.id
      pickable.push(model)
    }
    ;(isContext ? context : campus).add(model)
  }

  addTrees(campus, materials, waterCurve)
  addRedBirdSundial(campus, materials)
  pickable.push(...addGateOneDetails(campus, materials, redraw))
  const phaseTwoLayer = createPhaseTwoLayer(materials, buildings)
  scene.add(phaseTwoLayer.group)
  pickable.push(...phaseTwoLayer.pickable)

  const selection = new Mesh(
    new CylinderGeometry(7, 7, 0.22, 40, 1, true),
    new MeshStandardMaterial({ color: '#003366', roughness: 0.85, side: DoubleSide }),
  )
  materials.add(selection.material)
  selection.visible = false
  scene.add(selection)

  function setLayers(layers: LayerOptions) {
    boundary.visible = layers.boundary
    context.visible = layers.context
  }

  function setSelected(id: string | null) {
    const place = id ? placesById.get(id) : undefined
    selection.visible = Boolean(place)
    if (place) {
      const scale = place.groundHighlightRadius ? place.groundHighlightRadius / 7 : place.geometry ? 2.2 : 1
      const height = place.groundHighlightRadius ? 0.41 : place.altitude + 0.22
      selection.scale.set(scale, 1, scale)
      selection.position.set(place.point[0], height, place.point[1])
    }
  }

  function setScope(scope: CampusScope) {
    phaseTwoLayer.group.visible = scope !== 'phase1'
  }

  return { scene, materials, pickable, setLayers, setSelected, setScope }
}

function addTrees(group: Group, materials: Set<Material>, waterCurve: Ring) {
  const treePositions: Point[] = []
  const water = osm.areas.filter((area) => area.kind === 'water')
  const roads = osm.lines.filter(({ kind, points }) => kind === 'road' && points.length >= 2)
  const blocked = [...campusBuildings.map(({ rings }) => rings), ...water.map(({ rings }) => rings)]
  const planted = [redBird[0], redBird[1]] as const

  function plant(point: Point) {
    if (distanceToLine(point, waterCurve) < 6.2 || treePositions.some(([x, z]) => Math.hypot(point[0] - x, point[1] - z) < 4.6)) return
    if (Math.hypot(point[0] - planted[0], point[1] - planted[1]) < 20.5) return
    if (Math.hypot(point[0] - gateOne.flags[0], point[1] - gateOne.flags[1]) < 7) return
    if (blocked.some((rings) => inArea(point, rings))) return
    if (roads.some(({ points, tags }) => distanceToLine(point, points) < roadWidth(tags) / 2 + 1.4)) return
    treePositions.push(point)
  }

  let seed = 2031
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }

  const rows = [...plantedAvenues, ...osm.lines.filter((line) => line.kind === 'trees').map((line) => line.points)]
  for (const path of rows) {
    for (let i = 1; i < path.length; i++) {
      const [ax, az] = path[i - 1]
      const [bx, bz] = path[i]
      const steps = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 9.3))
      for (let j = 0; j < steps; j++) plant([ax + (bx - ax) * j / steps, az + (bz - az) * j / steps])
    }
  }

  for (const [index, ring] of lawns.entries()) {
    const xs = ring.map(([x]) => x)
    const zs = ring.map(([, z]) => z)
    const minX = Math.min(...xs)
    const minZ = Math.min(...zs)
    const maxX = Math.max(...xs)
    const maxZ = Math.max(...zs)
    const attempts = index < 3 ? 44 : 32
    for (let i = 0; i < attempts; i++) {
      const point: Point = [minX + (maxX - minX) * random(), minZ + (maxZ - minZ) * random()]
      if (inside(point, ring)) plant(point)
    }
  }
  for (const point of osm.points.filter(({ tags }) => tags.natural === 'tree')) plant(point.point)

  const crownMaterial = new MeshStandardMaterial({ roughness: 1 })
  const trunkMaterial = new MeshStandardMaterial({ color: '#8c7f65', roughness: 1 })
  materials.add(crownMaterial)
  materials.add(trunkMaterial)
  const crowns = new InstancedMesh(new IcosahedronGeometry(1, 2), crownMaterial, treePositions.length * 2)
  const trunks = new InstancedMesh(new CylinderGeometry(0.12, 0.24, 1, 5), trunkMaterial, treePositions.length)
  const object = new Object3D()
  const foliage = ['#66834e', '#718d52', '#829c5c', '#577448', '#8ba365', '#70885e']
  for (const [index, [x, z]] of treePositions.entries()) {
    const radius = 1.8 + random() * 2.4
    const height = 3.8 + random() * 3.8
    object.rotation.set(0, 0, 0)
    object.scale.set(1, height * 0.8, 1)
    object.position.set(x, height * 0.4, z)
    object.updateMatrix()
    trunks.setMatrixAt(index, object.matrix)

    object.rotation.y = random() * Math.PI * 2
    object.position.set(x, height, z)
    object.scale.set(radius, radius * (0.84 + random() * 0.37), radius * 0.9)
    object.updateMatrix()
    crowns.setMatrixAt(2 * index, object.matrix)
    const color = new Color(foliage[index % foliage.length])
    crowns.setColorAt(2 * index, color)

    object.position.set(x + radius * 0.48, height + radius * 0.27, z + radius * 0.26)
    object.scale.multiplyScalar(0.69)
    object.updateMatrix()
    crowns.setMatrixAt(2 * index + 1, object.matrix)
    crowns.setColorAt(2 * index + 1, color.clone().multiplyScalar(1.09))
  }
  crowns.castShadow = true
  crowns.receiveShadow = true
  group.add(trunks, crowns)
}

function addRedBirdSundial(group: Group, materials: Set<Material>) {
  const porcelain = new MeshStandardMaterial({ color: '#efeade', roughness: 0.82 })
  const sculptureMaterial = new MeshStandardMaterial({ color: '#b93634', roughness: 0.5, metalness: 0.18 })
  materials.add(porcelain)
  materials.add(sculptureMaterial)
  const base = new Mesh(new CylinderGeometry(1.65, 2.1, 0.76, 32), porcelain)
  base.position.set(redBird[0], 0.79, redBird[1])
  base.castShadow = true
  group.add(base)

  const sail = new Shape()
  sail.moveTo(-0.7, 0)
  sail.bezierCurveTo(-0.5, 2.1, -3.4, 4.3, -1.7, 7.5)
  sail.bezierCurveTo(-1.9, 5.4, 1.1, 5.1, 1.55, 2.5)
  sail.bezierCurveTo(2.9, 3.1, 3.1, 4.35, 2.5, 5.15)
  sail.bezierCurveTo(4.2, 3.28, 2.32, 1.13, 1.5, 0)
  sail.closePath()
  const sculpture = new Mesh(
    new ExtrudeGeometry(sail, { depth: 0.47, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.12, bevelSegments: 2 }),
    sculptureMaterial,
  )
  sculpture.rotation.y = -0.45
  sculpture.position.set(redBird[0] - 0.6, 1.05, redBird[1])
  sculpture.castShadow = true
  group.add(sculpture)
}
