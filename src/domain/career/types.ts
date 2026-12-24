import type { ClubMembership } from '../club/types'

export interface CareerDate {
  season: string
  week: number
  day: number
}

export interface CareerSave {
  id: string
  playerId: string
  currentClubId: string
  currentSquadLevel: ClubMembership['squadLevel']
  clubHistory: ClubMembership[]
  currentDate: CareerDate
  createdAt: string
  updatedAt: string
}
