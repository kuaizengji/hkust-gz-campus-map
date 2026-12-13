import { profiles } from './architecture'
import snapshot from './osm.json'
import { phaseTwo, statusLabels } from './phaseTwo'
import type { CampusScope, ConstructionStatus } from './phaseTwo'

export type Point = readonly [x: number, z: number]
export type Ring = readonly Point[]
export type Tags = Readonly<Record<string, string | undefined>>
export type Area = {
  id: string
  kind: 'building' | 'water' | 'sport' | 'green' | 'paving'
  rings: readonly Ring[]
  tags: Tags
}
export type Line = {
  id: string
  kind: 'road' | 'water' | 'rail' | 'trees'
  points: Ring
  tags: Tags
}
type OsmPoint = { id: string; point: Point; tags: Tags }

export const osm = snapshot as unknown as {
  source: { date: string; campusWay: number; campusVersion: number }
  projection: { origin: readonly [longitude: number, latitude: number]; meters: readonly [number, number] }
  areas: Area[]
  lines: Line[]
  points: OsmPoint[]
  boundary: Ring
}

export const sources = {
  school: 'https://www.hkust-gz.edu.cn/zh/?variant=zh-cn',
  brand: 'https://geco.hkust.edu.hk/files/HKUST_Brand_guideline.pdf#page=54',
  osm: 'https://www.openstreetmap.org/way/894157108',
  license: 'https://www.openstreetmap.org/copyright',
  mapcarta: 'https://mapcarta.com/W894157108',
  reference: 'https://shsbnu.yu3jia.top/',
  plan: 'https://nso.hkust-gz.edu.cn/campus-map',
  nso: 'https://nso.hkust-gz.edu.cn/living',
  vr: 'https://ugadmissions.hkust-gz.edu.cn/vr/',
  design: 'https://www.hkust-gz.edu.cn/zh/about/campus-design/?variant=zh-cn',
  aerial: 'https://material.hkust-gz.edu.cn/wp-content/uploads/2026/01/Aerial-view-of-the-campus-6-scaled.jpg',
  press: 'https://www.hkust-gz.edu.cn/zh/2023/07/08/%E6%B8%AF%E7%A7%91%E5%A4%A7%EF%BC%88%E5%B9%BF%E5%B7%9E%EF%BC%89%E6%A0%A1%E5%9B%AD%E9%A1%B9%E7%9B%AE%E5%B1%A1%E8%8E%B7%E5%A4%A7%E5%A5%96%EF%BC%81/?variant=zh-cn',
  kpf: 'https://www.kpf.com/project/hkustgz',
  library: 'https://www.kpf.com/project/hkust-gz-library',
  sports: 'https://www.hkust-gz.edu.cn/campus-life/facilities-services/sports-facilities/',
  travel: 'https://studyathkustgz.hkust-gz.edu.cn/detail-819',
  visitors: 'https://itdid.hkust-gz.edu.cn/cn/NewVisitor',
  printers: 'https://itdid.hkust-gz.edu.cn/cn/detail-436',
  assemblyPlan: 'https://hse.hkust-gz.edu.cn/wp-content/uploads/2024/01/香港科技大学（广州）火灾专项应急预案.pdf#page=12',
  openDay: 'https://dsa.hkust-gz.edu.cn/zh/blog/2025/09/23/information-day-for-ug-admissions-2026/',
  conferenceMap: 'https://cogi.hkust-gz.edu.cn/public/static/picture/school_map.png',
  lectureHallCMap: 'https://cogi.hkust-gz.edu.cn/public/static/picture/school_map1.png',
  parcelAddress: 'https://fytgs.hkust-gz.edu.cn/admissions/after-getting-an-offer/submitting-official-documents',
  serviceCenter: 'https://www.hkust-gz.edu.cn/zh/campus-life/one-stop-service-center/?variant=zh-cn',
  clinic: 'https://onestopservice.hkust-gz.edu.cn/zh/2023/10/20/%E9%A6%99%E6%B8%AF%E7%A7%91%E6%8A%80%E5%A4%A7%E5%AD%A6%EF%BC%88%E5%B9%BF%E5%B7%9E%EF%BC%89%E9%97%A8%E8%AF%8A%E9%83%A8%E5%B0%B1%E5%8C%BB%E6%8C%87%E5%BC%95/',
  amapBus: 'https://www.amap.com/place/BV09037935',
  gateGuide: 'https://innotech.hkust-gz.edu.cn/m/innotech/guide/year_id/7.html',
  gatePhoto: 'https://www.hkust-gz.edu.cn/zh/2022/07/10/%E5%80%AA%E6%98%8E%E9%80%89%E6%A0%A1%E9%95%BF%E8%B0%83%E7%A0%94%E6%A0%A1%E5%9B%AD%E5%BB%BA%E8%AE%BE%E7%8E%B0%E5%9C%BA/',
  flagsPhoto: 'https://www.hkust-gz.edu.cn/zh/2023/10/03/%E8%BF%99%E4%BA%9B%E7%85%A7%E7%89%87%EF%BC%8C%E8%97%8F%E7%9D%80%E6%B8%AF%E7%A7%91%E5%B9%BF%E6%97%B6%E5%85%89%E7%9A%84%E5%9B%9E%E5%BF%86/?variant=zh-cn',
  dining: 'https://www.hkust-gz.edu.cn/zh/campus-life/facilities-services/restaurant/',
  busRoute: 'https://www.icauto.com.cn/chuxing/bl_89795.html',
  phaseTwo: 'https://www.gzns.gov.cn/gzjg/fdjg/cyyqkfjsglj/gzdt/content/post_11136929.html',
}

export function inside(point: Point, ring: Ring) {
  const [x, z] = point
  let result = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i]
    const [bx, bz] = ring[j]
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) result = !result
  }
  return result
}

// In the snapshot four service spurs and the end of the courtside drive
// run into the completed C-11 footprint. Keep the data intact for comparison.
// Only suppress a segment if the conflicting endpoint is still inside C-11.
const c11 = phaseTwo.buildings.find(b => b.id === 'phase2-c11' && b.status === 'complete')
const oldDrives = new Set(['w1158733822', 'w1158733823', 'w1526136026', 'w1526136027', 'w1158733821'])
export const visibleLines = osm.lines.flatMap((line): Line[] => {
  if (!c11 || !oldDrives.has(line.id)) return [line]
  const inBuilding = (p: Point) => c11.footprints.some(([ring]) => inside(p, ring))
  const start = inBuilding(line.points[0]) ? 1 : 0
  const end = line.points.length - (inBuilding(line.points.at(-1)!) ? 1 : 0)
  return end - start < 2 ? [] : [{ ...line, points: line.points.slice(start, end) }]
})

export function areaCenter(ring: Ring): Point {
  let x = 0
  let z = 0
  let twiceArea = 0
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i]
    const [bx, bz] = ring[(i + 1) % ring.length]
    const cross = ax * bz - bx * az
    x += (ax + bx) * cross
    z += (az + bz) * cross
    twiceArea += cross
  }
  return Math.abs(twiceArea) > 0.01 ? [x / (3 * twiceArea), z / (3 * twiceArea)] : ring[0]
}

export function toLonLat([x, z]: Point) {
  const { origin, meters } = osm.projection
  return [origin[0] + x / meters[0], origin[1] - z / meters[1]]
}

const areasById = new Map(osm.areas.map((area) => [area.id, area]))
const pointsById = new Map(osm.points.map((entry) => [entry.id, entry.point]))

function osmArea(id: string) {
  const area = areasById.get(id)
  if (!area) throw new Error('Missing OSM polygon ' + id)
  return area
}

function osmPoint(id: string): Point {
  const point = pointsById.get(id)
  if (!point) throw new Error('Missing OSM point ' + id)
  return point
}

function midpoint(a: Point, b: Point): Point {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
}

const gateWest = osmPoint('n11073090164')
const gateEast = osmPoint('n11073090165')
const gateCenter = midpoint(gateWest, gateEast)
const gateAngle = Math.atan2(gateWest[1] - gateEast[1], gateEast[0] - gateWest[0])

// Offsets from Gate 1's two mapped passageways. Positive depth faces Duxue Road.
function entryPoint(across: number, depth: number): Point {
  const x = Math.cos(gateAngle)
  const z = Math.sin(gateAngle)
  return [gateCenter[0] + across * x + depth * z, gateCenter[1] - across * z + depth * x]
}

export const gateOne = {
  point: gateCenter,
  angle: gateAngle,
  stone: entryPoint(0, -2),
  flags: entryPoint(-13.5, 6),
}

export const campusBuildings = osm.areas.filter((area) =>
  area.kind === 'building' && !area.tags['building:part'] && inside(areaCenter(area.rings[0]), osm.boundary),
)
export const surroundingBuildings = osm.areas.filter((area) =>
  area.kind === 'building' && !area.tags['building:part'] && !campusBuildings.includes(area),
)

export type BuildingStyle = 'academic' | 'residential' | 'admin' | 'library' | 'activity' | 'halls' | 'sports' | 'utility'
type BuildingModel = {
  style: BuildingStyle
  height: number
  floors: number
  heightSource: 'OSM 高度' | '分翼估算' | '校方资料' | 'OSM 楼层换算' | '模型估算'
}

// Keep the dormitory as one destination while modelling each mapped wing.
const wingIds: Record<string, string[]> = {
  w1526136018: ['w1098450404', 'w1098450405'],
  w1526136017: ['w1098450406', 'w1098450408', 'w1098450409'],
}

export function residenceWings(area: Area): Area[] {
  const ids = wingIds[area.id]
  if (!ids?.every(id => areasById.get(id)?.tags['building:part'])) return []
  return ids.map(id => {
    const part = osmArea(id)
    return { ...part, tags: { ...part.tags, building: 'dormitory' } }
  })
}

function relativeHeight(value: string | undefined) {
  if (!value || !/^\d+(\.\d+)?\s*m?$/.test(value)) return undefined
  const height = Number.parseFloat(value)
  return height > 0 ? height : undefined
}

export function buildingModel(area: Area): BuildingModel {
  const { id, tags } = area
  const wings = residenceWings(area)
  if (wings.length) {
    const tallest = wings.map(buildingModel).reduce((a, b) => a.height > b.height ? a : b)
    return { ...tallest, heightSource: '分翼估算' }
  }
  if (id === 'w1098450410') return { style: 'sports', height: 15.85, floors: 1, heightSource: '校方资料' }
  let style: BuildingStyle = 'utility'
  let floorHeight = 3.4
  let defaultHeight = 9
  // The unnamed wing adjoining Block 3 has the same facade as
  // its neighbours. Do not infer a building number or a separate destination.
  if (tags.building === 'dormitory' || tags.building === 'apartments' || tags.name === '教职工宿舍' || ['w1098450407', 'w1526136016', 'w1526136009'].includes(id)) {
    style = 'residential'
    floorHeight = 3.05
    defaultHeight = 29
  } else if (id === 'phase2-c11' || /^[EW][1-4]$/.test(tags.name ?? '')) {
    style = 'academic'
    defaultHeight = 22
  } else if (id === 'w1154868988') {
    style = 'admin'
    defaultHeight = 25
  } else if (id === 'w1098450394') {
    style = 'library'
    defaultHeight = 22
  } else if (id === 'w1098450388') {
    style = 'activity'
    defaultHeight = 12
  } else if (id === 'r14632285') {
    style = 'halls'
    defaultHeight = 8
  } else if (tags.building === 'gym' || tags.building === 'grandstand') {
    style = 'sports'
    defaultHeight = tags.building === 'gym' ? 15 : 9
  }
  const profile = profiles[id]
  if (profile) return { style, height: profile.height, floors: profile.floors, heightSource: '模型估算' }
  const heightTag = relativeHeight(tags.height)
  const levels = relativeHeight(tags['building:levels'])
  const height = heightTag ?? (levels ? levels * floorHeight : defaultHeight)
  return {
    style,
    height,
    floors: levels ?? (style === 'library' ? 5 : Math.max(1, Math.round(height / floorHeight))),
    heightSource: heightTag ? 'OSM 高度' : levels ? 'OSM 楼层换算' : '模型估算',
  }
}

export const categories = {
  landmark: '地标',
  academic: '教学',
  life: '生活',
  dining: '餐饮',
  sports: '运动',
  access: '交通',
} as const
export type Category = keyof typeof categories

type Photo = { src: string; source: string; caption: string; credit: string; contain?: boolean }
type StoreBrand = { file: string; source: string; name: string }
const commons = 'https://commons.wikimedia.org/wiki/File:'
const timWu = 'Tim Wu · CC BY-SA 4.0'
export const photos = {
  campus: { src: 'campus.webp', credit: timWu, source: commons + 'Aerial_View_of_Phase_I,_HKUST(GZ)_20220827.jpg', caption: '一期校园航拍' },
  redBird: { src: 'red-bird.webp', credit: timWu, source: commons + 'Red_Bird_Sundial,_HKUST(GZ)_20220827.jpg', caption: '红鸟日晷' },
  administration: { src: 'administration.webp', credit: timWu, source: commons + 'C-1_Administration_Building,_HKUST(GZ)_20220827.jpg', caption: 'C1 行政大楼' },
  mainGate: { src: 'gate.webp', credit: timWu, source: commons + 'Main_Entrance,_HKUST(GZ)_20220827.jpg', caption: '校园主入口' },
} satisfies Record<string, Photo>

export type Place = {
  id: string
  name: string
  en: string
  code?: string
  category: Category
  point: Point
  altitude: number
  description: string
  source: string
  references?: { title: string; href: string }[]
  geometry?: string[]
  aliases?: string[]
  overview?: boolean
  icon?: 'gate' | 'parking' | 'elevator' | 'bus' | 'clinic' | 'service'
  approximate?: boolean
  focus?: { zoom: number; angle?: number; tilt?: number }
  groundHighlightRadius?: number
  groundHighlightY?: number
  photo?: Photo
  brand?: StoreBrand
  constructionStatus?: ConstructionStatus
}

type PlaceInput = Omit<Place, 'point' | 'altitude' | 'geometry'> & { point?: Point; altitude?: number }
function onArea(id: string, place: PlaceInput, linked: string[] = []): Place {
  const area = osmArea(id)
  return {
    ...place,
    geometry: [id, ...linked],
    point: place.point ?? areaCenter(area.rings[0]),
    altitude: place.altitude ?? (area.kind === 'building' ? buildingModel(area).height : 0),
  }
}

const east = [
  ['E1', 'w1098450389', 'w1098450390'],
  ['E2', 'w1096049211', 'w1098450391'],
  ['E3', 'w1096049213', 'w1098450392'],
  ['E4', 'w1096049212'],
] as const
const west = [
  ['W1', 'w1096048403', 'w1098450395'],
  ['W2', 'w1096048404', 'w1098450396'],
  ['W3', 'w1098450398', 'w1098450399'],
  ['W4', 'w1098450397'],
] as const
const dorms = [
  ['1A', 'w1098450403'], ['1B', 'w1526136018'], ['2A', 'w1098450437'], ['2B', 'w1098450438'],
  ['3', 'w1526136017'], ['4A', 'w1098450439'], ['4B', 'w1098450440'], ['5A', 'w1098450434'],
  ['5B', 'w1098450435'], ['5C', 'w1098450436'], ['6A', 'w1098450441'], ['6B', 'w1098450442'], ['6C', 'w1098450443'],
] as const
const northResidences = campusBuildings.filter((area) => area.tags.name === '教职工宿舍').map(({ id }) => id)

const diningPhoto = (file: string, caption: string): Photo => ({
  src: 'https://material.hkust-gz.edu.cn/wp-content/uploads/sites/2/' + file,
  source: sources.dining, caption, credit: '校方餐厅实拍', contain: true,
})

const diningPlaces: Place[] = [
  {
    id: 'kungfu', name: '真功夫', en: 'Kungfu', code: 'C5', category: 'dining',
    point: [-92, -53], altitude: 4, source: sources.dining,
    photo: diningPhoto('2026/06/%E7%9C%9F%E5%8A%9F%E5%A4%AB%E5%9B%9B%E6%8B%BC-1024x683.jpg', '港科大（广州）C5 栋真功夫实拍'),
    description: '位于 C5 栋一楼，靠中央饭堂和演讲厅。',
    aliases: ['蒸菜', '餐厅'],
  },
  {
    id: 'asia-asia', name: '光塔餐厅', en: 'Asia Asia', code: 'W3', category: 'dining',
    point: [-154, -134], altitude: 7, source: sources.dining,
    photo: diningPhoto('2026/09/Auras-Asia-x4-1024x683.jpg', '港科大（广州）W3 栋光塔餐厅实拍'),
    description: '位于 W3 栋二楼中厅，供应自选称重餐、亚洲风味菜品和饮品。',
    aliases: ['光塔亚洲料理', '自选餐', '餐厅'],
  },
  {
    id: 'sumlook', name: '森绿餐吧', en: 'Sumlook Restaurant', code: 'E2', category: 'dining',
    point: [-42, -5], altitude: 7, source: sources.dining,
    photo: diningPhoto('2026/09/Sumlook-x4-1024x683.jpg', '港科大（广州）E2 栋森绿餐吧实拍'),
    description: '位于 E2 栋二楼中厅，供应轻食、水果、茶饮和咖啡。',
    aliases: ['森绿轻食', '餐厅'],
  },
  {
    id: 'starbucks', name: '星巴克', en: 'Starbucks', code: 'C1', category: 'dining',
    point: [-140, 77], altitude: 4, source: sources.dining,
    photo: diningPhoto('2023/09/%E7%BC%96%E7%BB%84-6@2x-1024x773.jpg', '港科大（广州）C1 栋星巴克门店与店内实拍'),
    description: '位于 C1 行政大楼东侧首层。',
    aliases: ['咖啡', '咖啡厅'],
  },
  {
    id: 'dining-2a', name: '2A 栋餐饮', en: 'Block 2A Dining', code: '2A', category: 'dining',
    point: [-19, 253], altitude: 4, source: sources.dining,
    photo: diningPhoto('2026/06/%E8%82%AF%E5%BE%B7%E5%9F%BA%E5%9B%9B%E6%8B%BC-1024x683.jpg', '港科大（广州）南区 2A 栋肯德基门店与店内实拍'),
    description: '南区宿舍 2A 栋首层有北方家宴、肯德基和嗦粉馆。',
    aliases: ['北方家宴', '肯德基', 'KFC', '嗦粉馆', '餐厅', '南区餐饮'],
  },
  {
    id: 'qingxin', name: '清心清真餐厅', en: 'Qing Xin Restaurant', code: '3 栋', category: 'dining',
    point: [177, 263], altitude: 4, source: sources.dining,
    photo: diningPhoto('2026/09/Qingxin-x4-1024x683.jpg', '港科大（广州）南区 3 栋清心餐厅实拍'),
    description: '位于南区宿舍 3 栋首层，供应西北面食、抓饭等。',
    aliases: ['清心餐厅', '清真', '餐厅'],
  },
  {
    id: 'vanguard', name: '华润万家超市', en: 'Vanguard', category: 'dining',
    point: [313, 408], altitude: 4, source: sources.gateGuide,
    brand: { file: 'vanguard.jpg', source: 'https://www.3wen.com/logoci/huarunwanjia-logo.html', name: '华润万家' },
    description: '校方指引图标在南区宿舍商业带首层，6C 客房以西。',
    aliases: ['商铺', '超市', '便利店', '华润万家'],
  },
]

const servicePlaces: Place[] = [
  {
    id: 'cainiao', name: '菜鸟驿站', en: 'Cainiao Pickup Station', code: '6A',
    category: 'life', icon: 'service', approximate: true,
    point: [238, 381], altitude: 3, source: sources.parcelAddress,
    description: '位于南区宿舍 6A 栋 118 铺，靠宿舍区内部道路一侧。到达 6A 后可沿商铺找 118 号门牌。',
    aliases: ['菜鸟', '驿站', '快递', '取件', '快递点', '6A118'],
    references: [{ title: '校方会议导览图 · 11 号标记', href: sources.conferenceMap }],
  },
  {
    id: 'service-center', name: '一站式师生服务中心', en: 'One Stop Service Center', code: '5C',
    category: 'life', icon: 'service', approximate: true,
    point: areaCenter(osmArea('w1098450436').rings[0]), altitude: 3, source: sources.serviceCenter,
    description: '位于南区宿舍 5C 栋一楼。可办理校园卡、学生证、宿舍与 IT 服务，也可查询失物招领。',
    aliases: ['服务大厅', '师生服务', '一卡通', '校园卡', '失物招领', '报到'],
  },
  {
    id: 'campus-clinic', name: '一期校园门诊部', en: 'Campus Clinic', code: '1A 北侧',
    category: 'life', icon: 'clinic', approximate: true,
    point: [18, 149], altitude: 2, source: sources.clinic,
    description: '校方就诊指引标在南区宿舍 1A 栋北侧、工商银行背后。',
    aliases: ['校医院', '医务室', '门诊部', '校医', '就医'],
  },
  {
    id: 'international-student-support', name: '国际学生咨询', en: 'International Student Support', code: 'C2-213',
    category: 'life', icon: 'service', approximate: true,
    point: areaCenter(osmArea('w1098450388').rings[0]), altitude: 6, source: sources.travel,
    description: '校方留学网站列出的咨询地点，位于 C2 学生活动中心二楼中段 213 室。',
    aliases: ['留学生', '国际学生服务', '留学咨询'],
  },
]

const parkingPlaces: Place[] = [
  {
    id: 'parking-entry', name: '地下停车场入口', en: 'Underground Parking Entrance',
    category: 'access', icon: 'parking', point: [-127, 187], altitude: 2, source: sources.gateGuide,
    description: '校方指引图标出的车行入口。由 2 号门进入后沿园路向西，前往红鸟广场东南侧的坡道。',
    aliases: ['地下车库', '停车坡道', '停车场', '车库入口'],
  },
  {
    id: 'parking-lift-c1', name: 'C1 停车场电梯', en: 'C1 Parking Lift', code: 'C1',
    category: 'access', icon: 'elevator', point: [-162, 52], altitude: 4, source: sources.gateGuide,
    description: '校方指引图标在红鸟广场北侧的 C1 行政大楼内，可通往地下停车场。',
    aliases: ['地下停车场升降梯', '停车场', '地下车库', 'C1电梯', 'C1升降梯'],
  },
  {
    id: 'parking-lift-c2', name: 'C2 停车场电梯', en: 'C2 Parking Lift', code: 'C2',
    category: 'access', icon: 'elevator', point: [-105, 57], altitude: 4, source: sources.gateGuide,
    description: '校方指引图标在 C2 学生活动中心靠近 C1 的一端，可通往地下停车场。',
    aliases: ['地下停车场升降梯', '停车场', '地下车库', 'C2电梯', 'C2升降梯'],
  },
]

function osmGate(number: number, alias: string, node: string, location: string): Place {
  return {
    id: 'gate-' + number, name: number + ' 号门', en: 'Gate ' + number, category: 'access', icon: 'gate', overview: true,
    point: osmPoint(node), altitude: 3, source: 'https://www.openstreetmap.org/node/' + node.slice(1),
    description: 'OpenStreetMap 入口编号 ' + number + '，位于' + location + '。现场通行安排以校方指引为准。',
    aliases: [alias, '校门'],
  }
}

const additionalGates: Place[] = [
  {
    id: 'gate-2', name: '2 号门', en: 'Gate 2', category: 'access', icon: 'gate', overview: true,
    point: midpoint(osmPoint('n11073090125'), osmPoint('n10763132989')), altitude: 3, source: sources.gateGuide,
    description: '位于笃学路，靠近学生活动中心和南区宿舍。校方指引标为行人及车辆入口，地下停车场入口可由此到达。',
    aliases: ['二号门', '校门', '车行入口'],
  },
  osmGate(3, '三号门', 'n10740248603', '南区宿舍一带的笃学路路段'),
  {
    id: 'gate-4', name: '4 号门', en: 'Gate 4', category: 'access', icon: 'gate', approximate: true,
    point: [305, 505], altitude: 3, source: sources.conferenceMap,
    description: '位于南区宿舍 6C 栋西南侧、笃学路沿线。点位按校方会议导览图估算，开放时段和通行安排以现场指引为准。',
    aliases: ['四号门', '校门'],
    references: [{ title: '校方访客预约指引', href: sources.visitors }],
  },
  osmGate(5, '五号门', 'n10740248584', '校园东侧、体育场东面的道路'),
  osmGate(7, '七号门', 'n10775863300', '校园西北侧'),
]

const phaseTwoPlaces: Place[] = phaseTwo.buildings.map(
  ({ id, name, en, code, category, point, description, source, overview, aliases, height, status }) => ({
    id, name, en, code, category, point, description, source, overview,
    altitude: height ?? 0,
    constructionStatus: status,
    focus: id === 'phase2-c11' ? { zoom: 5.9, angle: -0.53, tilt: 1.17 } : undefined,
    aliases: [...aliases, '二期', statusLabels[status]],
  }),
)

export const places: Place[] = [
  {
    id: 'red-bird', name: '红鸟广场', en: 'Red Bird Plaza', category: 'landmark', overview: true,
    focus: { zoom: 8.25, angle: -0.54, tilt: 1.22 },
    point: osmPoint('n10062712727'), altitude: 8.5, groundHighlightRadius: 2.68, groundHighlightY: 1.05,
    description: '从 1 号门沿步道进入校园，圆形广场的中央是红鸟日晷，身后是环抱广场的 C1 行政大楼。',
    source: sources.kpf, aliases: ['日晷', '红鸟雕塑', 'sundial'], photo: photos.redBird,
  },
  phaseTwoPlaces[0],
  onArea('w1098450394', {
    id: 'library', name: '图书馆', en: 'Library', code: 'C7', category: 'academic', overview: true,
    focus: { zoom: 7.5, angle: -0.46, tilt: 1.18 },
    description: '图书馆横跨中央水道，连接东西两翼。校方打印机分布图在二、三、四楼标有公共打印点。',
    source: sources.library, aliases: ['自助打印', '图书馆打印', '公共打印'],
    references: [{ title: '校方打印机分布图', href: sources.printers }],
  }),
  onArea('w1154868988', {
    id: 'administration', name: '行政大楼', en: 'Administration Building', code: 'C1', category: 'landmark',
    focus: { zoom: 6.4, angle: -0.54, tilt: 1.09 },
    description: '半环形的 C1 大楼面向红鸟广场。两端退台和连续水平窗带围出校园主入口的前场。',
    source: sources.kpf, photo: photos.administration,
  }),
  onArea('w1098450388', {
    id: 'activity', name: '学生活动中心', en: 'Activity Center', code: 'C2', category: 'life', overview: true,
    focus: { zoom: 6.4, angle: -0.73, tilt: 1.02 },
    description: '从主入口沿广场向东，活动中心的低层体量藏在曲线绿化屋面下，室内设有共享交流和活动空间。',
    source: sources.design + '#mua', aliases: ['活动中心', '大学活动中心', '学生活动中心'],
  }),
  onArea('w1098450410', {
    id: 'sports-hall', name: '体育馆', en: 'Sports Hall', category: 'sports', overview: true,
    focus: { zoom: 4.1, angle: 2.57, tilt: 1.1 },
    description: '体育馆位于体育场南侧。馆内设游泳馆、综合球场、乒乓球、壁球等场地。',
    source: sources.sports, aliases: ['运动中心', '游泳馆', 'gym'],
  }),
  onArea('r19105528', {
    id: 'stadium', name: '体育场', en: 'Stadium', category: 'sports', overview: true,
    focus: { zoom: 4.8, angle: -1.05, tilt: 0.72 },
    description: '东侧的室外田径场包含环形跑道、内场与看台，与体育馆及室外球场相邻。',
    source: sources.sports, aliases: ['操场', '田径场', '足球场', 'running track'], point: [366.25, 82.5],
  }, ['w1098450459']),
  onArea('r14632285', {
    id: 'lecture-halls', name: '演讲厅', en: 'Lecture Halls', category: 'academic',
    focus: { zoom: 5.6, angle: -0.65, tilt: 0.91 },
    description: '演讲厅位于教学科研区中央。校方楼栋图将 A 厅标为 C4、B 厅标为 C5，本科开放日曾在两厅的二楼走廊安排活动。具体门口可按现场标识查找。',
    source: sources.plan, aliases: ['演讲厅A', '演讲厅B', 'Lecture Hall A', 'Lecture Hall B', 'C4', 'C5', '报告厅'],
    references: [
      { title: '校方楼栋编号图', href: sources.assemblyPlan },
      { title: '本科开放日楼层指引', href: sources.openDay },
    ],
  }),
  {
    id: 'lecture-hall-c', name: '演讲厅 C', en: 'Lecture Hall C', category: 'academic', approximate: true,
    point: [-132, -36], altitude: 7, source: sources.lectureHallCMap,
    description: '校方会议导览将 C 厅标在教学区中央偏西南、靠近 W1 教学科研楼的二楼。从中央步道往西翼方向可按现场标识查找。',
    aliases: ['报告厅C', 'Lecture Theater C'],
    references: [{ title: '校方会议导览 · 校内步行路线', href: sources.conferenceMap }],
  },
  {
    id: 'food-court', name: '中央饭堂', code: 'C6', en: 'Food Court', category: 'dining',
    point: [-100, -64], altitude: 4, source: sources.dining,
    photo: diningPhoto('2026/09/Catesun-Group-x4.v2-2-1024x696.jpg', '港科大（广州）C6 栋一楼中膳餐厅实拍'),
    description: 'C6 栋一楼为中膳食堂，二楼为逸林港式茶餐厅。创科嘉年华指引图另标出逸林的三楼用餐区。',
    aliases: ['食堂', '饭堂', '餐厅', '中膳餐厅', '中膳食堂', '逸林', '逸林港式茶餐厅', '心连心'],
  },
  ...diningPlaces,
  ...servicePlaces,
  {
    id: 'gate', name: '1 号门', en: 'Main Entrance', category: 'access', icon: 'gate', overview: true,
    point: gateOne.point, altitude: 3, source: sources.gateGuide, aliases: ['主入口', '正门', '校门', '一号门', '南门'],
    description: '一期校园主入口位于笃学路。校名石位于入口中轴，旗台在进门方向的左侧。进门后沿步道可到红鸟广场，来访可查阅校方访客预约指引。',
    focus: { zoom: 8, angle: gateAngle, tilt: 1.04 },
    references: [{ title: '校方访客预约指引', href: sources.visitors }],
    photo: photos.mainGate,
  },
  {
    id: 'name-stone', name: '校名石', en: 'University Name Stone', category: 'landmark',
    point: gateOne.stone, altitude: 2, source: sources.gatePhoto,
    description: '位于笃学路 1 号门前场，白色石面刻有校徽和中英文校名，碑面朝向笃学路。',
    aliases: ['校名牌', '校名碑', '门牌', '红鸟广场', '1号门'],
    focus: { zoom: 23, angle: gateAngle + 0.15, tilt: 1.23 }, groundHighlightRadius: 4.3,
  },
  {
    id: 'flag-platform', name: '国旗台', en: 'Flag Platform', category: 'landmark',
    point: gateOne.flags, altitude: 15.2, source: sources.aerial,
    references: [{ title: '校方旗台实景', href: sources.flagsPhoto }],
    description: '从笃学路面向红鸟广场，旗台在校名石左前方，更靠近笃学路。中间为国旗，两侧分别为香港特别行政区区旗和校旗。',
    aliases: ['旗杆', '旗台', '旗帜', '校旗', '红鸟广场', '1号门'],
    focus: { zoom: 17, angle: gateAngle + 0.15, tilt: 1.18 }, groundHighlightRadius: 5.1,
  },
  ...additionalGates,
  ...parkingPlaces,
  {
    id: 'bus', name: '港科大（广州）公交站', en: 'HKUST(GZ) Bus Stop · Campus Side', category: 'access', icon: 'bus',
    point: osmPoint('n10775863234'), altitude: 3, source: sources.amapBus, aliases: ['公交', '巴士站', '公共交通', '南沙22路', '学校一侧'],
    description: '笃学路靠校园一侧的公交站台，南沙 22 路在这一对站台双向停靠。',
    references: [{ title: '南沙 22 路线路资料', href: sources.busRoute }],
  },
  {
    id: 'bus-opposite', name: '港科大公交站（对侧）', en: 'HKUST(GZ) Bus Stop · Across Duxue Road', category: 'access', icon: 'bus',
    point: osmPoint('n10775863235'), altitude: 3, source: 'https://www.openstreetmap.org/node/10775863235',
    description: '笃学路与校园相对一侧的公交站台，可查看站牌选择行车方向。',
    aliases: ['港科大（广州）公交站', '公交', '巴士站', '公共交通', '南沙22路', '对向', '马路对侧'],
  },
  onArea('w505852917', {
    id: 'metro', name: '东涌站', en: 'Dongchong Station', code: '地铁 4 号线', category: 'access',
    point: osmPoint('n5596100444'), source: sources.travel,
    description: '校园西南侧的广州地铁 4 号线车站。校方到校指引推荐从 A 口出站，沿指示步行至校园 1 号门。',
    aliases: ['地铁', '东涌地铁站', '4号线', '东涌站A口'],
  }),
  {
    id: 'south-residences', name: '南区学生宿舍', en: 'South Residences', category: 'life', overview: true,
    point: [155, 362], altitude: 5, source: sources.nso, aliases: ['宿舍', '学生公寓', '南区住宅'],
    description: '校方平面图将南区宿舍标为 1 至 6 区，并区分部分楼栋的 A、B、C 座。',
  },
  {
    id: 'north-residences', name: '北区教职工宿舍', en: 'North Residences', category: 'life', overview: true,
    focus: { zoom: 3.7, angle: -0.5, tilt: 1.02 },
    point: [225, -281], altitude: 35, geometry: northResidences, source: sources.design + '#nra',
    description: '北区住宅组团位于学术核心区以北、四龙涌附近。规划核实图中 NN-1、NN-3、NN-6 各为 9 层，NN-2 和 NN-9 各为 6 层。',
    aliases: ['教职工宿舍', '北宿舍区'],
  },
  ...[...east, ...west].map(([code, id, ...linked]) => {
    const side = code[0] === 'E' ? '东' : '西'
    return onArea(id, {
      id: code.toLowerCase(), name: code + ' 教学科研楼', en: code + ' Academic Building', code, category: 'academic',
      focus: { zoom: 5.1, angle: side === '东' ? -0.84 : 0.12, tilt: 1.04 },
      description: side + '翼教学科研楼，与' + side + '翼大堂及中央枢纽相连。楼号按校方校园平面图核对。',
      source: sources.plan, aliases: [code[0] + '-' + code[1], side + '翼', side + '区'],
    }, linked)
  }),
  ...dorms.map(([code, id]) => onArea(id, {
    id: 'residence-' + code.toLowerCase(), name: '宿舍 ' + code + ' 栋', en: 'Residence ' + code, code, category: 'life',
    focus: { zoom: 5.2, angle: -0.27, tilt: 1.07 },
    description: '位于南区学生宿舍组团。',
    source: sources.plan, aliases: ['宿舍' + code, code + '栋', '学生宿舍', '南区住宅'],
  })),
  ...phaseTwoPlaces.slice(1),
]

export const placesById = new Map(places.map((place) => [place.id, place]))
export const placeByGeometry = new Map(places.flatMap((place) => (place.geometry ?? []).map((id) => [id, place] as const)))

export type LayerOptions = { labels: boolean; boundary: boolean; context: boolean }
export type ViewMode = '3d' | 'plan'

export function filterPlaces(query: string, category: Category | 'all', scope: CampusScope = 'all') {
  const key = query.trim().toLowerCase().replace(/[\s-]+/g, '')
  return places.filter((place) => {
    if (scope === 'phase1' && place.constructionStatus) return false
    if (scope === 'phase2' && !place.constructionStatus) return false
    if (category !== 'all' && place.category !== category) return false
    return !key || [place.name, place.en, place.code, ...(place.aliases ?? [])]
      .some((field) => field?.toLowerCase().replace(/[\s-]+/g, '').includes(key))
  })
}
