import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const boundaryId = 894157108
const origin = [113.4784, 22.8908]
const meters = [102601, 110746]
const date = process.argv[3] ?? new Date().toISOString().slice(0, 10)
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Expected a YYYY-MM-DD snapshot date')

async function getJson(path) {
  const response = await fetch('https://api.openstreetmap.org/api/0.6/' + path, {
    signal: AbortSignal.timeout(45_000),
    headers: { 'User-Agent': 'HKUST-GZ-Campus-Map/0.1 (local data import)' },
  })
  if (!response.ok) throw new Error('OpenStreetMap returned ' + response.status)
  return response.json()
}

function snapshotBounds(elements) {
  const nodes = elements.filter((e) => e.type === 'node')
  return [
    Math.min(...nodes.map((n) => n.lon)) - 0.0027,
    Math.min(...nodes.map((n) => n.lat)) - 0.0025,
    Math.max(...nodes.map((n) => n.lon)) + 0.0027,
    Math.max(...nodes.map((n) => n.lat)) + 0.0025,
  ].map((value) => value.toFixed(7)).join(',')
}

const snapshot = process.argv[2]
  ? JSON.parse(await readFile(process.argv[2], 'utf8'))
  : await getJson('map.json?bbox=' + snapshotBounds((await getJson('way/' + boundaryId + '/full.json')).elements))
const nodes = new Map(snapshot.elements.filter((e) => e.type === 'node').map((e) => [e.id, e]))
const ways = new Map(snapshot.elements.filter((e) => e.type === 'way').map((e) => [e.id, e]))
const boundaryWay = ways.get(boundaryId)
if (boundaryWay?.tags?.['name:zh'] !== '香港科技大学（广州）' || !closed(boundaryWay.nodes)) {
  throw new Error('The snapshot must contain closed Guangzhou campus way ' + boundaryId)
}
const tagKeys = new Set([
  'name', 'name:zh', 'name:en', 'ref', 'height', 'min_height', 'building', 'building:levels', 'building:part',
  'highway', 'surface', 'area', 'width', 'bridge', 'tunnel', 'natural', 'waterway', 'water',
  'leisure', 'sport', 'landuse', 'landcover', 'railway', 'entrance', 'amenity', 'tourism', 'public_transport',
])
const metersFromOrigin = (e) => [
  Math.round((e.lon - origin[0]) * meters[0] * 100) / 100,
  Math.round((origin[1] - e.lat) * meters[1] * 100) / 100,
]
const tagsFor = (tags) => Object.fromEntries(Object.entries(tags).filter(([key]) => tagKeys.has(key)))
function pointsFor(ids) {
  return ids.map((id) => {
    const node = nodes.get(id)
    if (!node) throw new Error('Missing node ' + id)
    return metersFromOrigin(node)
  })
}
function closed(ids) {
  return ids.length >= 4 && ids[0] === ids.at(-1)
}
function joinMembers(members) {
  const todo = members.map((member) => ways.get(member.ref)?.nodes.slice())
  if (todo.some((way) => !way)) return null
  const rings = []
  while (todo.length) {
    const ring = todo.shift()
    while (!closed(ring)) {
      const end = ring.at(-1)
      const index = todo.findIndex((way) => way[0] === end || way.at(-1) === end)
      if (index < 0) return null
      const next = todo.splice(index, 1)[0]
      if (next[0] !== end) next.reverse()
      ring.push(...next.slice(1))
    }
    rings.push(pointsFor(ring))
  }
  return rings
}
function contains(ring, point) {
  let result = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i]
    const [bx, bz] = ring[j]
    if ((az > point[1]) !== (bz > point[1]) && point[0] < (bx - ax) * (point[1] - az) / (bz - az) + ax) {
      result = !result
    }
  }
  return result
}

function polygonKind(t) {
  if (t.building || t['building:part']) return 'building'
  if (t.natural === 'water' || t.water) return 'water'
  if (['pitch', 'track', 'stadium', 'sports_centre'].includes(t.leisure)) return 'sport'
  if (['grass', 'meadow', 'forest', 'farmland'].includes(t.landuse)
    || ['grass', 'trees'].includes(t.landcover)
    || ['garden', 'park'].includes(t.leisure) || t.natural === 'wood') return 'green'
  if (t.highway && t.area === 'yes') return 'paving'
  return undefined
}
function lineKind(t) {
  if (t.highway && !['construction', 'proposed', 'abandoned'].includes(t.highway)) return 'road'
  if (t.waterway && t.tunnel !== 'culvert') return 'water'
  if (['rail', 'light_rail', 'subway'].includes(t.railway) && t.tunnel !== 'yes') return 'rail'
  if (t.natural === 'tree_row') return 'trees'
  return undefined
}

const consumed = new Set()
const areas = []
for (const relation of snapshot.elements.filter((e) => e.type === 'relation' && e.tags?.type === 'multipolygon')) {
  const kind = polygonKind(relation.tags)
  if (!kind) continue
  const members = relation.members.filter((m) => m.type === 'way')
  const outer = joinMembers(members.filter((m) => m.role === 'outer' || m.role === ''))
  const inner = joinMembers(members.filter((m) => m.role === 'inner'))
  if (!outer?.length || !inner) continue
  members.forEach(({ref}) => consumed.add(ref))
  for (const [index, ring] of outer.entries()) {
    areas.push({
      id: 'r' + relation.id + (index ? '-' + (index + 1) : ''),
      kind,
      rings: [ring, ...inner.filter((hole) => contains(ring, hole[0]))],
      tags: tagsFor(relation.tags),
    })
  }
}

const lines = []
for (const way of ways.values()) {
  if (!way.tags || way.id === boundaryId) continue
  const kind = closed(way.nodes) && !consumed.has(way.id) ? polygonKind(way.tags) : undefined
  if (kind) {
    areas.push({ id: 'w' + way.id, kind, rings: [pointsFor(way.nodes)], tags: tagsFor(way.tags) })
    continue
  }
  const line = lineKind(way.tags)
  if (line && !consumed.has(way.id)) {
    lines.push({ id: 'w' + way.id, kind: line, points: pointsFor(way.nodes), tags: tagsFor(way.tags) })
  }
}

const points = [...nodes.values()].filter(({ tags }) =>
  tags && (tags.entrance || tags.natural === 'tree' || tags.tourism === 'artwork'
    || tags.amenity === 'restaurant' || tags.highway === 'bus_stop' || tags.station === 'subway'),
).map((node) => ({ id: 'n' + node.id, point: metersFromOrigin(node), tags: tagsFor(node.tags) }))

const model = {
  source: { provider: 'OpenStreetMap', license: 'ODbL-1.0', date, campusWay: boundaryId, campusVersion: boundaryWay.version, bounds: snapshot.bounds },
  projection: { origin, meters },
  boundary: pointsFor(boundaryWay.nodes),
  areas,
  lines,
  points,
}
const directory = new URL('../src/data/', import.meta.url)
await mkdir(directory, { recursive: true })
const path = new URL('osm.json', directory)
await writeFile(path, JSON.stringify(model) + '\n')
console.log(fileURLToPath(path))
console.log(model.areas.length + ' polygons, ' + model.lines.length + ' lines, ' + model.points.length + ' points')
