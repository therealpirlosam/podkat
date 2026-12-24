export type PlayerPosition =
  | 'goalkeeper'
  | 'centre-back'
  | 'left-back'\n  | 'right-back'
  | 'defensive-midfielder'
  | 'central-midfielder'
  | 'attacking-midfielder'
  | 'winger'
  | 'striker'

export type PreferredFoot = 'right' | 'left'

export type PlayerOriginId =
  | 'football-family'
  | 'village'
  | 'street-talent'
  | 'academy-graduate'
  | 'sporting-family'
  | 'late-discovery'

export type PersonalityTraitCategory =
  | 'gameplay'
  | 'team'
  | 'psychology'

export interface PersonalityTraits {
  gameplay: string
  team: string
  psychology: string
}

export interface OutfieldAttributes {
  speed: number
  shooting: number
  passing: number
  dribbling: number
  defending: number
  physical: number
  tacticalAwareness: number
}

export interface GoalkeeperAttributes {
  reflexes: number
  aerialCommand: number
  handling: number
  distribution: number
  positioning: number
}

export interface PlayerAttributes {
  outfield: OutfieldAttributes
  goalkeeper?: GoalkeeperAttributes
}

export interface Player {
  id: string
  firstName: string
  lastName: string
  birthDate: string
  nationality: string
  birthCity?: string
  heightCm?: number
  weightKg?: number
  position: PlayerPosition
  preferredFoot: PreferredFoot
  originId: PlayerOriginId
  personality: PersonalityTraits
  attributes: PlayerAttributes
  potential: number
  createdAt: string
}
