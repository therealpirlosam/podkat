export type MatchStatus = 'scheduled' | 'in-progress' | 'completed'

export type MatchApproach =
  | 'balanced'
  | 'team-play'
  | 'individual'
  | 'risk-taking'

export interface MatchParticipantStats {
  playerId: string
  minutesPlayed: number
  goals: number
  assists: number
  rating?: number
}

export interface MatchRecord {
  id: string
  competitionId: string
  homeClubId: string
  awayClubId: string
  scheduledAt: string
  status: MatchStatus
  homeScore?: number
  awayScore?: number
  playerApproach?: MatchApproach
  playerStats?: MatchParticipantStats
}
