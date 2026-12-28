import type { FormationId } from '../world/tactics'
import type { MatchTimelineEvent } from './model'

export type MatchTacticalApproach =
  | 'balanced'
  | 'attacking'
  | 'defensive'
  | 'high-press'
  | 'counter-attack'

export type MatchParticipantSnapshot = {
  id: string
  name: string
  position: string
  overall: number
  fitness: number
  isCareerPlayer: boolean
  yellowCards: number
  matchYellowCards?: number
  redCard: boolean
  injured: boolean
  injuryWeeks?: number
  substitutedOut?: boolean
  episodeSkills?: Record<string, number>
  episodeTraits?: string[]
  episodeForm?: number
  episodeMorale?: number
  minutesPlayed: number
  goals: number
  assists: number
}

export type MatchTeamSnapshot = {
  clubId: string
  clubName: string
  formation: FormationId
  approach: MatchTacticalApproach
  onPitch: MatchParticipantSnapshot[]
  bench: MatchParticipantSnapshot[]
  substitutionsUsed: number
  substitutionWindowsUsed: number[]
  redCards: number
}

export type MatchDecisionMinute = 45 | 60 | 75 | 85 | 90

export type MatchEpisodeAction = 'shoot' | 'dribble' | 'pass' | 'control' | 'tackle' | 'intercept' | 'cover' | 'save' | 'claim' | 'distribution'
export type MatchEpisodeOption = { id: string; label: string; description: string; action: MatchEpisodeAction; skill: string; risk: 'low' | 'medium' | 'high' }
export type PendingMatchEpisode = { id: string; minute: number; type: 'attack' | 'build-up' | 'defense' | 'goalkeeper'; title: string; description: string; options: MatchEpisodeOption[] }
export type HalftimeReport = { coachMessage: string; personalFocus: string; playerRating: number | null; teamSituation: 'leading' | 'level' | 'trailing' }
export type MatchSessionStatus = 'in-progress' | 'completed'

/**
 * Persisted state of a match that has started but has not yet been finalized
 * into the career's historical SimulatedMatch report.
 */
export type MatchSession = {
  id: string
  fixtureId: string
  season: number
  round: number
  week: number
  homeIsPlayer: boolean
  home: MatchTeamSnapshot
  away: MatchTeamSnapshot
  homeScore: number
  awayScore: number
  currentMinute: number
  segmentIndex: number
  nextDecisionMinute: MatchDecisionMinute
  status: MatchSessionStatus
  timeline: MatchTimelineEvent[]
  careerPlayerId: string
  playerRatingTotal: number
  playerRatingSamples: number
  randomSeed: number
  randomState: number
  pendingEpisode?: PendingMatchEpisode | null
  playerEpisodesResolved?: number
  halftimeReport?: HalftimeReport | null
}
