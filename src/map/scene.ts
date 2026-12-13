import {
  CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, DoubleSide,
  Group, HemisphereLight, Line,
  LineDashedMaterial, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry, Scene, Vector3,
} from 'three'
import type { BufferGeometry, Material } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { areaCenter, campusBuildings, inside, osm, visibleLines, placesById, placeByGeometry, surroundingBuildings } from '../data/campus'
import type { LayerOptions, Ring } from '../data/campus'
import { groundMaps, courtyards, promenades } from './grounds'
import { createWater } from './water'
import { addTrees } from './planting'
import { redBirdPlaza } from './plaza'
import { detailMaterial, mix, offset, Parts } from './modelParts'
import { court, trackAndField } from './sports'
import { architecture } from './architecture'
import { createBuildingMeshes } from './buildings'
import { addGateOneDetails } from './gateDetails'
import { createPhaseTwoLayer } from './phaseTwoLayer'
import type { CampusScope } from '../data/phaseTwo'
import { flatGeometry, landscape, ribbonGeometry, roadWidth, surfaceGeometry } from './geometry'

const redBird = placesById.get('red-bird')!.point

// Schematic planting beds and paths follow the organization visible in the phase-I plan and aerial views.
export const lawns: Ring[] = [
  [[-192, 41], [-155, -37], [-82, -155], [-29, -133], [-81, -41], [-142, 44]],
  [[-226, 25], [-200, -7], [-165, 4], [-183, 30]],
  [[-99, 140], [-60, 172], [-51, 197], [-141, 148], [-131, 114]],
  [[81, 121], [140, -3], [169, -32], [148, 71], [235, 121], [180, 185]],
  [[127, 128], [188, 131], [213, 217], [315, 250], [302, 282], [203, 237]],
  [[242, -36], [313, -30], [308, 27], [266, 57], [224, 39]],
  [[362, -32], [417, -24], [459, 51], [452, 142], [434, 137], [403, 16]],
  [[373, 318], [413, 282], [422, 422], [406, 487], [380, 429]],
  [[201, 410], [258, 408], [332, 423], [296, 452], [237, 439]],
  [[65, 125], [124, 214], [130, 279], [30, 213], [13, 157]],
  [[-24, 212], [51, 208], [62, 254], [-32, 227]],
  [[78, 287], [122, 316], [122, 361], [37, 313]],
  [[67, -316], [133, -343], [346, -356], [381, -237], [238, -257], [151, -229]],
  [[37, -252], [48, -310], [228, -205], [349, -190], [281, -166], [126, -166]],
  [[-171, -214], [-163, -275], [-71, -256], [9, -210], [-67, -199]],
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
  [81, -392], [63, -365], [44, -341], [19, -285], [-5, -236], [-32, -172], [-48, -124], [-62, -100],
  [-88, -76], [-100, -52], [-108, -37], [-110, -17], [-127, 8], [-140, 17], [-148, 31],
]
const gardenPaths: Ring[] = [
  [[-239, 184], [-229, 167], [-216, 145], [-202, 122]],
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
  [[-315, -150], [-260, -216], [-180, -295], [-114, -308], [-54, -277]],
  [[-338, 18], [-297, -35], [-286, -98], [-241, -166]],
  [[-223, -11], [-171, 10], [-134, -10], [-77, -122], [-47, -137]],
  [[-141, 0], [-123, -37], [-79, -96], [-60, -138], [-43, -152]],
  [[-18, -145], [-53, -80], [-84, 1], [-117, 37]],
  [[-114, 104], [-108, 133], [-84, 158], [-51, 181]],
  [[-94, 188], [3, 238], [83, 284], [142, 321], [214, 362], [285, 396], [370, 421]],
  [[-30, 211], [68, 266], [143, 311], [228, 356], [279, 375], [368, 402]],
  [[-28, 174], [53, 86], [93, 17], [132, -106], [185, -204]],
  [[110, 111], [121, 76], [150, -4], [175, -32]],
  [[160, 116], [213, 137], [276, 136], [328, 167], [376, 223], [417, 283]],
  [[240, 67], [269, 6], [342, -15], [401, 8], [454, 120], [459, 217]],
  [[405, 301], [402, 370], [401, 441], [350, 501]],
  [[93, -340], [286, -371], [377, -319], [414, -256], [415, -113]],
  [[105, -256], [196, -216], [332, -188], [386, -149]],
  [[30, 135], [116, 149], [187, 208], [248, 246], [298, 304]],
  [[-228, 184], [-197, 137]], [[-252, 174], [-222, 124]],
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
  const hemi = new HemisphereLight('#eef5ff', '#e2dccb', 1.38)
  const sun = new DirectionalLight('#fff4e4', 3.15)
  sun.position.set(305, 570, 400)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -620, right: 620, top: 640, bottom: -640, near: 90, far: 1800 })
  sun.shadow.normalBias = 0.15
  sun.shadow.bias = -0.00016
  sun.shadow.intensity = 0.92
  sun.shadow.radius = 1.25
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

  const water = createWater(matte(landscape.water))
  const ground = new Mesh(new PlaneGeometry(6100, 6100), matte(landscape.ground))
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.12
  ground.receiveShadow = true
  scene.add(ground)

  // Batch ground surfaces and line ribbons by color, with a separate group for context.
  const campusMeshes = new Map<MeshStandardMaterial, BufferGeometry[]>()
  const contextMeshes = new Map<MeshStandardMaterial, BufferGeometry[]>()

  function addSurface(geometry: BufferGeometry, color: string, primary = true, width?: number) {
    const batches = primary ? campusMeshes : contextMeshes
    const mat = matte(color)
    const list = batches.get(mat) ?? []
    if (geometry.hasAttribute('normal') && geometry.getAttribute('position').count > 0) {
      const surface = geometry.index ? geometry.toNonIndexed() : geometry
      if (color === landscape.water) water.prepare(surface, width)
      list.push(surface)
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
    addSurface(ribbonGeometry(points, width, y), color, primary, width)

  surface([campusSoftOutline], -0.08, landscape.campus)
  for (const [i, ring] of lawns.entries()) surface([ring], 0.008, i % 3 ? landscape.lawnLight : landscape.lawn)
  const courts = courtyards()
  for (const { lawn, walk } of courts) {
    surface([lawn], 0.026, landscape.lawnLight)
    stripe(walk, 2.65, 0.058, landscape.path)
  }
  for (const area of campusBuildings) {
    if (['gym', 'grandstand'].includes(area.tags.building ?? '')) continue
    const ring = offset(area.rings[0], 2.85)
    stripe([...ring, ring[0]], 5.8, 0.05, landscape.paving)
  }
  const furniture = new Parts()
  const pickable: Object3D[] = []
  for (const area of osm.areas) {
    const primary = inside(areaCenter(area.rings[0]), osm.boundary)
    if (area.kind === 'water') {
      surface(area.rings, 0.098, landscape.water)
      stripe(area.rings[0], 1.25, 0.14, landscape.shoreline)
    }
    if (area.kind === 'green') surface(area.rings, 0.025, landscape.planting, primary)
    if (area.kind === 'paving') surface(area.rings, 0.16, landscape.paving, primary)
    if (area.kind === 'sport') {
      const { sport, leisure } = area.tags
      if (area.id === 'r19105528') {
        trackAndField(placesById.get('stadium')!.point, furniture, surface, stripe)
        // Retain a selectable base under the batched markings.
        const pitch = new Mesh(surfaceGeometry([area.rings[0]], 0.07), matte(landscape.field))
        pitch.userData.placeId = 'stadium'
        campus.add(pitch)
        pickable.push(pitch)
      } else if (area.id === 'w1384828045') {
        // The football pitch was laid out with the track, on the same axis.
        continue
      } else if (primary && sport && ['tennis', 'badminton', 'basketball'].includes(sport)) {
        court(area.rings[0], sport, furniture, surface, stripe)
      } else {
        surface(area.rings, 0.033, leisure === 'sports_centre' ? '#759e88' : landscape.field, primary)
      }
    }
  }
  promenades(furniture, redBird, stripe)
  furniture.addTo(campus, detailMaterial(materials))

  for (const line of visibleLines) {
    const { kind, tags, points } = line
    if (kind === 'road') {
      const primary = roadInCampus(points, tags.name)
      const path = ['path', 'footway', 'steps', 'pedestrian'].includes(tags.highway ?? '')
      const bridge = tags.bridge && tags.bridge !== 'no'
      const y = bridge ? 1.05 : path ? 0.21 : 0.19
      const width = roadWidth(tags)
      if (!path) stripe(points, width + 1.1, y - 0.014, landscape.streetEdge, primary)
      stripe(points, width, y, path ? landscape.path : landscape.street, primary)
      if (primary && !path && width >= 6.3) {
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1], b = points[i]
          const d = Math.hypot(a[0] - b[0], a[1] - b[1])
          for (let j = 1; j + 3 < d; j += 8) {
            stripe([mix(a, b, j / d), mix(a, b, (j + 3) / d)], 0.17, y + 0.015, '#f2f1e9')
          }
        }
      }
    } else if (kind === 'rail') {
      stripe(points, 3.2, 0.42, landscape.rail, false)
    } else if (kind === 'water' && tags.name !== '沙湾水道') {
      const width = tags.waterway === 'river' ? 11 : tags.waterway === 'ditch' ? 1.45 : 3.8
      stripe(points, width, 0.086, landscape.water)
    }
  }

  const waterCurve = curved(campusCanal, 49)
  stripe(waterCurve, 14.3, 0.066, landscape.paving)
  stripe(waterCurve, 10.7, 0.08, '#9aaba7')
  stripe(waterCurve, 9.6, 0.105, landscape.water)
  stripe([[-170, 69], [-157, 46], [-143, 24], [-128, 13]], 10.8, 0.22, landscape.paving)
  stripe([[-170, 69], [-157, 46], [-143, 24], [-128, 13]], 2.7, 0.23, landscape.path)
  const paths = gardenPaths.map(path => curved(path))
  for (const [i, path] of paths.entries()) stripe(path, i === 0 ? 8 : 3.2, 0.24, landscape.path)

  const applyGroundMap = groundMaps()
  for (const [target, batches] of [[campus, campusMeshes], [context, contextMeshes]] as const) {
    for (const [material, geometries] of batches) {
      if (!geometries.length) continue
      const combined = mergeGeometries(geometries)
      geometries.forEach((geometry) => geometry.dispose())
      if (!combined) continue
      material.map = applyGroundMap(combined, '#' + material.color.getHexString())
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
  const models = architecture(materials, redraw)
  for (const area of [...campusBuildings, ...surroundingBuildings]) {
    const isContext = surroundingBuildings.includes(area)
    const model = buildings(area, isContext)
    if (!isContext) models.register(area.id, model)
    const place = placeByGeometry.get(area.id)
    if (place) {
      model.userData.placeId = place.id
      pickable.push(model)
    }
    ;(isContext ? context : campus).add(model)
  }

  const treeDetail = addTrees(campus, materials, lawns, [...plantedAvenues, ...courts.map(c => c.trees)], waterCurve,
    [...paths, ...courts.map(c => c.walk)])
  const plaza = redBirdPlaza(redBird, materials)
  models.register('sundial', plaza.getObjectByName('sundial') as Group)
  campus.add(plaza, models.register('high-street', new Group()))
  pickable.push(plaza)
  pickable.push(...addGateOneDetails(campus, materials, redraw))
  const phaseTwoLayer = createPhaseTwoLayer(materials, area => models.register(area.id, buildings(area)))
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
      const height = place.groundHighlightRadius ? place.groundHighlightY ?? 0.41 : place.altitude + 0.22
      selection.scale.set(scale, 1, scale)
      selection.position.set(place.point[0], height, place.point[1])
    }
  }

  function setScope(scope: CampusScope) {
    phaseTwoLayer.group.visible = scope !== 'phase1'
  }

  function setDetail(metersPerPixel: number) {
    models.detail(metersPerPixel)
    return treeDetail(metersPerPixel)
  }
  return { scene, materials, pickable, setLayers, setSelected, setScope, setDetail, water,
    ready: models.load(), dispose: models.dispose }
}
