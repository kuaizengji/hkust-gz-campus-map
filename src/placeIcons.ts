import { BookOpen, DoorClosed, Flag, Footprints, MoveVertical, SquareParking, TrainFront, Trees, Utensils } from 'lucide-react'
import type { Place } from './data/campus'

const categoryIcons = { landmark: Flag, academic: BookOpen, life: Trees, dining: Utensils, sports: Footprints, access: TrainFront }
const entryIcons = { gate: DoorClosed, parking: SquareParking, elevator: MoveVertical }

export function placeIcon(place: Place) {
  return place.icon ? entryIcons[place.icon] : categoryIcons[place.category]
}
