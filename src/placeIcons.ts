import { BookOpen, BusFront, DoorClosed, Flag, Footprints, HeartPulse, Info, MoveVertical, SquareParking, TrainFront, Trees, Utensils } from 'lucide-react'
import type { Place } from './data/campus'

const categoryIcons = { landmark: Flag, academic: BookOpen, life: Trees, dining: Utensils, sports: Footprints, access: TrainFront }
const entryIcons = { gate: DoorClosed, parking: SquareParking, elevator: MoveVertical, bus: BusFront, clinic: HeartPulse, service: Info }

export function placeIcon(place: Place) {
  return place.icon ? entryIcons[place.icon] : categoryIcons[place.category]
}
