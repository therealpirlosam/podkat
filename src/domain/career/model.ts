import type { AvatarOptions, Position } from '../../features/career-creation/CareerCreator'
import type { SimulatedMatch } from '../../features/match-simulation/simulateMatch'
import type { PositionCompetitor } from '../../features/squad-competition/competition'

export type CareerStats = {
  speed: number
  shooting: number
  passing: number
  dribbling: number
  defending: number
  physical: number
  tactical: number
}

export type EventItem = {
  id: number
  week: number
  title: string
  description: string
  kind: 'match' | 'training' | 'career'
}

/**
 * Runtime career shape used by the current playable prototype.
 * This is intentionally kept compatible with the original v1 local save.
 * It can be normalized into the long-term domain model incrementally.
 */
export type Career = {
  firstName: string
  lastName: string
  nationality: string
  city: string
  position: Position
  foot: string
  origin: string
  traits: [string, string, string]
  club: string
  avatar: AvatarOptions
  skills: Record<string, number>
  squad: string
  week: number
  age: number
  stats: CareerStats
  ovr: number
  potential: number
  form: number
  morale: number
  coachTrust: number
  appearances: number
  goals: number
  assists: number
  events: EventItem[]
  trained: boolean
  matchPlayed: boolean
  lastMatch?: SimulatedMatch | null
  competitors: PositionCompetitor[]
}
