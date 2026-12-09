import { DoubleSide, Group, Line, LineBasicMaterial, LineDashedMaterial, Mesh, MeshBasicMaterial } from 'three'
import type { Material, Object3D } from 'three'
import { phaseColors, phaseTwo } from '../data/phaseTwo'
import type { Area } from '../data/campus'
import { flatGeometry, outline, surfaceGeometry } from './geometry'

export function createPhaseTwoLayer(materials: Set<Material>, build: (area: Area) => Group) {
  const group = new Group()
  const pickable: Object3D[] = []
  const parcelFill = new MeshBasicMaterial({
    color: phaseColors.area, side: DoubleSide, opacity: 0.22, transparent: true, depthWrite: false,
  })
  const parcelEdge = new LineDashedMaterial({ color: phaseColors.boundary, dashSize: 10, gapSize: 6 })
  const constructionFill = new MeshBasicMaterial({ color: phaseColors.construction, side: DoubleSide })
  const constructionEdge = new LineBasicMaterial({ color: phaseColors.boundary })
  const completeEdge = new LineBasicMaterial({ color: phaseColors.complete })
  for (const material of [parcelFill, parcelEdge, constructionFill, constructionEdge, completeEdge]) materials.add(material)

  for (const parcel of phaseTwo.ranges) {
    const fill = new Mesh(surfaceGeometry(parcel, 0.167), parcelFill)
    fill.renderOrder = 1
    group.add(fill)
    for (const ring of parcel) {
      const boundary = new Line(flatGeometry(ring.flatMap(([x, z]) => [x, 0.48, z])), parcelEdge)
      boundary.computeLineDistances()
      group.add(boundary)
    }
  }

  for (const building of phaseTwo.buildings) {
    const model = new Group()
    model.userData.placeId = building.id
    for (const [part, rings] of building.footprints.entries()) {
      if (building.status === 'complete') {
        model.add(build({
          id: part ? building.id + '-' + part : building.id,
          kind: 'building',
          rings,
          tags: { building: 'university', name: building.code, height: String(building.height), 'building:levels': String(building.floors) },
        }))
        model.add(outline(rings[0], 0.78, completeEdge))
      } else {
        model.add(new Mesh(surfaceGeometry(rings, 0.58), constructionFill))
        for (const ring of rings) model.add(outline(ring, 0.64, constructionEdge))
      }
    }
    group.add(model)
    pickable.push(model)
  }

  return { group, pickable }
}
