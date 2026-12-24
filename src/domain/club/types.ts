export type CompetitionId = string

export type SquadLevel = 'academy' | 'youth' | 'reserve' | 'senior'

export interface Club {
  id: string
  name: string
  shortName: string
  competitionId: CompetitionId
  city: string
  squadLevels: SquadLevel[]
  dataSource: string
  dataAsOf: string
}

export interface ClubMembership {
  clubId: string
  squadLevel: SquadLevel
  joinedAt: string
  leftAt?: string
}
