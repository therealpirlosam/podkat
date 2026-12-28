export type MatchTimelineEvent = {
  id: string
  minute: number
  type: 'whistle' | 'goal' | 'substitution' | 'yellow-card' | 'red-card' | 'injury' | 'tactical-change' | 'save' | 'chance' | 'player-decision'
  team: 'player' | 'opponent' | 'neutral'
  title: string
  detail: string
  score?: string
}

export type SimulatedMatch = {
  id: number
  week: number
  opponent: string
  homeIsPlayer: boolean
  homeScore: number
  awayScore: number
  outcome: 'win' | 'draw' | 'loss'
  minutesPlayed: number
  rating: number | null
  playerGoals: number
  playerAssists: number
  timeline: MatchTimelineEvent[]
  injuryWeeks?:number
  suspensionMatches?:number
  yellowCards?:number
}
