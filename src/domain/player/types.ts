export type PlayerPosition =
  | 'goalkeeper'
  | 'centre-back'
  | 'left-back'
  | 'right-back'
  | 'defensive-midfielder'
  | 'central-midfielder'
  | 'attacking-midfielder'
  | 'left-winger'
  | 'right-winger'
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
  acceleration: number
  shooting: number
  shotPower: number
  finishing: number
  dribbling: number
  shortPassing: number
  longPassing: number
  crossing: number
  tackling: number
  interceptions: number
  positioning: number
  marking: number
  heading: number
  stamina: number
  strength: number
  agility: number
  balance: number
  jumping: number
  weakFoot: number
}

export interface GoalkeeperAttributes {
  reflexes: number
  gkJumping: number
  linePlay: number
  comingOut: number
  oneOnOne: number
  handling: number
  parrying: number
  gkFootwork: number
  gkPositioning: number
  throwing: number
}

export interface PlayerAttributes {
  outfield: OutfieldAttributes
  goalkeeper?: GoalkeeperAttributes
}

export interface PlayerAvatar {
  hair: string
  hairColor: string
  skin: string
  face: string
  facialHair: string
  body: string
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
  avatar?: PlayerAvatar
  attributes: PlayerAttributes
  potential: number
  createdAt: string
}
