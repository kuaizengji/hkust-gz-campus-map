// Run from the project root. Vite evaluates the same OSM / planning selectors
// used by the app, so Blender never needs its own copy of the map database.
import { execFileSync } from 'node:child_process'
import { resolve, join } from 'node:path'
import { existsSync, mkdirSync, readdirSync, writeFileSync, statSync } from 'node:fs'
import { createServer } from 'vite'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt, dedup, prune } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'

function blenderPath() {
  if (process.env.BLENDER_BIN) return process.env.BLENDER_BIN
  if (process.platform === 'win32') {
    for (const base of [
      process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Programs'),
      process.env.ProgramFiles,
    ]) {
      if (!base) continue
      const dir = join(base, 'Blender Foundation')
      if (!existsSync(dir)) continue
      const versions = readdirSync(dir)
        .filter((v) => /^blender[ -]/i.test(v))
        .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))
      for (const v of versions)
        if (existsSync(join(dir, v, 'blender.exe'))) return join(dir, v, 'blender.exe')
    }
  }
  return 'blender'
}
const out = resolve('build/blender')
const web = resolve('src/models')
mkdirSync(out, { recursive: true })
mkdirSync(web, { recursive: true })
const server = await createServer({
  configFile: false,
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false },
})
let entries
try {
  const campus = await server.ssrLoadModule('/src/data/campus.ts')
  const { phaseTwo } = await server.ssrLoadModule('/src/data/phaseTwo.ts')
  const { hallLinks } = await server.ssrLoadModule('/src/map/landmarks.ts')
  const { profiles } = await server.ssrLoadModule('/src/data/architecture.ts')
  const encode = (a) => ({
    id: a.id,
    rings: a.rings,
    center: campus.areaCenter(a.rings[0]),
    name: a.tags.name ?? a.tags.building,
    ...campus.buildingModel(a),
    limit: profiles[a.id]?.limit,
  })
  entries = campus.campusBuildings.map((a) => ({
    ...encode(a),
    wings: campus.residenceWings(a).map(encode),
    place: campus.placeByGeometry.get(a.id)?.id,
  }))
  for (const b of phaseTwo.buildings.filter((b) => b.status === 'complete')) {
    if (b.footprints.length !== 1) throw new Error('Review multi-part phase-II building: ' + b.code)
    entries.push({
      id: b.id,
      name: b.code,
      place: b.id,
      center: b.point,
      rings: b.footprints[0],
      floors: b.floors,
      height: b.height,
      style: 'academic',
    })
  }
  const data = {
    entries,
    hallLinks,
    redBird: campus.placesById.get('red-bird').point,
    gate: campus.gateOne,
    construction: phaseTwo.buildings.filter((b) => b.status === 'construction'),
    source: campus.osm.source,
  }
  writeFileSync(join(out, 'layout.json'), JSON.stringify(data))
} finally {
  await server.close()
}
const raw = join(out, 'architecture.glb')
const edited = process.argv[2] === '--export'
const input = resolve(process.argv[3] || join(out, 'HKUST-GZ.blend'))
if (edited && (!input.endsWith('.blend') || !existsSync(input)))
  throw new Error('Missing .blend file: ' + input)
execFileSync(
  blenderPath(),
  [
    '--background',
    '--factory-startup',
    '--disable-autoexec',
    ...(edited ? [input] : []),
    '--python-exit-code',
    '1',
    '--python',
    resolve(edited ? 'scripts/blender/web_export.py' : 'scripts/blender/campus.py'),
    '--',
    out,
  ],
  { stdio: 'inherit' },
)
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder,
  'meshopt.decoder': MeshoptDecoder,
})
const doc = await io.read(raw)
const validate = (asset) => {
  const nodes = asset.getRoot().listNodes()
  const keys = new Set(nodes.filter((n) => !n.getExtras().closeUp).map((n) => n.getExtras().assetId))
  if (nodes.some((n) => !n.getMesh() || !keys.has(n.getExtras().assetId))) {
    throw new Error('Web export expects unparented mesh objects with assetId on both shell and detail')
  }
  for (const { id } of [...entries, { id: 'sundial' }, { id: 'high-street' }]) {
    if (!keys.has(id)) throw new Error('Missing Blender object: ' + id)
  }
  if (keys.size !== entries.length + 2) throw new Error('Unexpected asset IDs in the Blender export')
  for (const mesh of asset.getRoot().listMeshes())
    for (const p of mesh.listPrimitives()) {
      const pos = p.getAttribute('POSITION')
      if (!pos?.getCount() || pos.getArray().some((x) => !Number.isFinite(x)))
        throw new Error('Invalid mesh ' + mesh.getName())
    }
}
validate(doc)
doc.getRoot().getAsset().copyright =
  'HKUST(GZ) community map · map data © OpenStreetMap contributors · https://www.openstreetmap.org/copyright'
await doc.transform(
  dedup(),
  prune(),
  meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeTexcoord: 16 }),
)
const binary = await io.writeBinary(doc)
validate(await io.readBinary(binary))
writeFileSync(join(web, 'campus.glb'), binary)
console.log(
  entries.length + ' footprints. Web GLB: ' + statSync(raw).size + ' -> ' + binary.length + ' bytes',
)
