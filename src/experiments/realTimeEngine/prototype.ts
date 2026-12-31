/**
 * Experimental adapter for comparing the external real-time match engine with
 * Podkat's persisted MatchSession simulator. This module is not wired into the
 * production career flow.
 */
import {
  Player,
  Position,
  RealTimeEngine,
  RealTimeReporter,
  Team,
  type PlayerAttributes,
  type Tactics,
} from '@bleckert/football-simulator'
import type { MatchSession, MatchParticipantSnapshot, MatchTeamSnapshot } from '../../domain/match/session'

const ATTRIBUTE_KEYS: (keyof PlayerAttributes)[] = [
  'aggression','anticipation','bravery','composure','concentration','decisions',
  'determination','flair','leadership','offTheBall','positioning','teamwork','vision','workRate',
  'acceleration','agility','balance','jumpingReach','naturalFitness','pace','stamina','strength',
  'corners','crossing','dribbling','finishing','firstTouch','freeKickTaking','heading','longShots',
  'longThrows','marking','passing','penaltyTaking','tackling','technique',
  'aerialReach','commandOfArea','communication','eccentricity','handling','oneOnOnes',
  'reflexes','rushingOut','tendencyToPunch','throwing',
]

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0 || 0x6d2b79f5
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

type PositionGroup = 'goalkeeper' | 'defender' | 'midfielder' | 'forward'

function positionGroup(position: string): PositionGroup {
  if (position.includes('Вратарь')) return 'goalkeeper'
  if (position.includes('Защитник')) return 'defender'
  if (position.includes('Полузащитник')) return 'midfielder'
  return 'forward'
}

function enginePosition(position: string, index: number, groupSize: number): Position {
  const group = positionGroup(position)
  if (group === 'goalkeeper') return Position.GK
  if (group === 'defender') {
    const roles = groupSize === 3 ? [Position.LCB, Position.CB, Position.RCB]
      : groupSize === 4 ? [Position.LB, Position.LCB, Position.RCB, Position.RB]
      : groupSize >= 5 ? [Position.LWB, Position.LCB, Position.CB, Position.RCB, Position.RWB]
      : [Position.CB]
    return roles[index % roles.length]
  }
  if (group === 'midfielder') {
    const roles = groupSize === 2 ? [Position.LCM, Position.RCM]
      : groupSize === 3 ? [Position.LCM, Position.CM, Position.RCM]
      : groupSize === 4 ? [Position.LM, Position.LCM, Position.RCM, Position.RM]
      : groupSize >= 5 ? [Position.LM, Position.LCM, Position.CM, Position.RCM, Position.RM]
      : [Position.CM]
    return roles[index % roles.length]
  }
  const roles = groupSize === 2 ? [Position.LF, Position.RF]
    : groupSize === 3 ? [Position.LW, Position.ST, Position.RW]
    : groupSize >= 4 ? [Position.LW, Position.LF, Position.RF, Position.RW]
    : [Position.ST]
  return roles[index % roles.length]
}

function applyPositionProfile(attributes: PlayerAttributes, position: string): void {
  const profile: (keyof PlayerAttributes)[] = position.includes('Вратарь')
    ? ['anticipation','bravery','concentration','positioning','communication','aerialReach','commandOfArea','handling','oneOnOnes','reflexes','rushingOut','jumpingReach','throwing']
    : position.includes('Защитник')
      ? ['anticipation','bravery','concentration','positioning','marking','tackling','heading','jumpingReach','strength','naturalFitness','stamina']
      : position.includes('Полузащитник')
        ? ['anticipation','decisions','teamwork','vision','workRate','passing','firstTouch','technique','stamina','agility']
        : ['acceleration','pace','agility','offTheBall','composure','flair','dribbling','finishing','technique','heading','balance']

  for (const key of profile) attributes[key] = clamp(attributes[key] + 2, 1, 20)
}

function toEnginePlayer(player: MatchParticipantSnapshot, index: number, groupIndex: number, groupSize: number): Player {
  // Podkat's generic squad OVR is the baseline. The career player's own
  // episode skills override the matching attributes where available.
  const baseline = clamp(Math.round(player.overall / 5), 1, 20)
  const attributes = Object.fromEntries(ATTRIBUTE_KEYS.map(key => [key, baseline])) as unknown as PlayerAttributes
  applyPositionProfile(attributes, player.position)
  const skills = player.episodeSkills ?? {}
  const map: Record<string, keyof PlayerAttributes> = {
    speed: 'pace', acceleration: 'acceleration', shooting: 'longShots',
    finishing: 'finishing', dribbling: 'dribbling', shortPassing: 'passing',
    longPassing: 'passing', crossing: 'crossing', tackling: 'tackling',
    interceptions: 'anticipation', positioning: 'positioning', marking: 'marking',
    heading: 'heading', stamina: 'stamina', strength: 'strength', agility: 'agility',
    balance: 'balance', jumping: 'jumpingReach', reflexes: 'reflexes',
    linePlay: 'positioning', comingOut: 'rushingOut', oneOnOne: 'oneOnOnes',
    handling: 'handling', gkPositioning: 'positioning', throwing: 'throwing',
  }
  for (const [source, target] of Object.entries(map)) {
    const value = skills[source]
    if (typeof value === 'number') attributes[target] = clamp(Math.round(value / 5), 1, 20)
  }
  return new Player(
    { name: player.name, number: index + 1 },
    { height: 180, weight: 75 },
    attributes,
    enginePosition(player.position, groupIndex, groupSize),
  )
}

function mapSquad(players: MatchParticipantSnapshot[], numberOffset: number): Player[] {
  const counts: Record<PositionGroup, number> = { goalkeeper: 0, defender: 0, midfielder: 0, forward: 0 }
  for (const player of players) counts[positionGroup(player.position)]++
  const indexes: Record<PositionGroup, number> = { goalkeeper: 0, defender: 0, midfielder: 0, forward: 0 }
  return players.map((player, index) => {
    const group = positionGroup(player.position)
    const groupIndex = indexes[group]++
    return toEnginePlayer(player, numberOffset + index, groupIndex, counts[group])
  })
}

function toEngineTeam(team: MatchTeamSnapshot, home: boolean): Team {
  const starters = mapSquad(team.onPitch, 0)
  const substitutes = mapSquad(team.bench, team.onPitch.length)
  const players = [...starters, ...substitutes]
  if (players.length < 11) throw new Error('Для тестовой симуляции нужно минимум 11 игроков в команде.')
  return new Team(home, team.clubName, players)
}

function tacticsForApproach(approach: MatchTeamSnapshot['approach']): Partial<Tactics> {
  const style: Tactics['style'] =
    approach === 'attacking' ? 'direct' :
    approach === 'defensive' ? 'low_block' :
    approach === 'high-press' ? 'high_press' :
    approach === 'counter-attack' ? 'counter' : 'balanced'
  return {
    style,
    mentality: approach === 'attacking' || approach === 'high-press' ? 'attacking' :
      approach === 'defensive' || approach === 'counter-attack' ? 'defensive' : 'balanced',
  }
}

function toTactics(team: MatchTeamSnapshot): Partial<Tactics> {
  return { formation: team.formation, ...tacticsForApproach(team.approach) }
}

function nextCoachApproach(
  current: MatchTeamSnapshot['approach'],
  scoreDifference: number,
  minute: number,
): MatchTeamSnapshot['approach'] {
  if (scoreDifference <= -1) return minute >= 60 ? 'attacking' : 'high-press'
  if (scoreDifference >= 2) return 'defensive'
  if (scoreDifference === 1) return minute >= 75 ? 'defensive' : 'counter-attack'
  if (minute >= 75) return 'attacking'
  return current === 'high-press' ? 'balanced' : current
}

function simulateWithCoachDecisions(engine: RealTimeEngine, session: MatchSession): void {
  const approaches: { home: MatchTeamSnapshot['approach']; away: MatchTeamSnapshot['approach'] } = {
    home: session.home.approach,
    away: session.away.approach,
  }
  const checkpoints = [
    { minute: 45, targetSeconds: 46 * 60 },
    { minute: 60, targetSeconds: 60 * 60 },
    { minute: 75, targetSeconds: 75 * 60 },
  ]

  for (const checkpoint of checkpoints) {
    engine.simulate(checkpoint.targetSeconds)
    if (checkpoint.minute === 45 && engine.state.period === 1) engine.simulate(50 * 60)

    for (const side of ['home', 'away'] as const) {
      const scoreDifference = side === 'home'
        ? engine.state.score.home - engine.state.score.away
        : engine.state.score.away - engine.state.score.home
      const next = nextCoachApproach(approaches[side], scoreDifference, checkpoint.minute)
      if (next !== approaches[side]) {
        engine.applyTacticalChange(side, tacticsForApproach(next), 'podkat_auto_coach_' + checkpoint.minute)
        approaches[side] = next
      }
    }
  }

  engine.simulate()
}

function applyStartingFitness(engine: RealTimeEngine, session: MatchSession): void {
  const simulatedPlayers = [
    ...engine.state.players,
    ...engine.state.bench.home,
    ...engine.state.bench.away,
  ]

  for (const simulated of simulatedPlayers) {
    const sourceTeam = simulated.side === 'home' ? session.home : session.away
    const sourcePlayers = [...sourceTeam.onPitch, ...sourceTeam.bench]
    const source = sourcePlayers[simulated.player.info.number - 1]
    if (source) simulated.stamina = clamp(source.fitness, 1, 100)
  }
}

export type RealTimePrototypeResult = {
  homeScore: number
  awayScore: number
  durationSeconds: number
  snapshotCount: number
  eventCount: number
  eventSummary: Record<string, number>
  headline: string
  averageShotQuality: number
  averageGoalkeeperReflexes: number
  averageGoalkeeperOneOnOnes: number
  averageGoalkeeperPositioning: number
  homeStats: { shots: number; passCompletion: number; finalThirdRecoveries: number; averageStamina: number }
  awayStats: { shots: number; passCompletion: number; finalThirdRecoveries: number; averageStamina: number }
}

/** Runs a deterministic, isolated full-match simulation for a saved Podkat session. */
export function simulateWithRealTimeEngine(session: MatchSession, tickSeconds = 0.25): RealTimePrototypeResult {
  const home = toEngineTeam(session.home, true)
  const away = toEngineTeam(session.away, false)
  const engine = new RealTimeEngine(home, away, {
    tickSeconds,
    random: seededRandom(session.randomSeed),
    homeTactics: toTactics(session.home),
    awayTactics: toTactics(session.away),
  })
  applyStartingFitness(engine, session)
  const startedAt = Date.now()
  simulateWithCoachDecisions(engine, session)
  const durationSeconds = (Date.now() - startedAt) / 1000
  const eventSummary: Record<string, number> = {}
  for (const event of engine.events) eventSummary[event.type] = (eventSummary[event.type] ?? 0) + 1
  const report = new RealTimeReporter(engine).getReport()
  const shots = engine.events.filter(event => event.type === 'shot')
  const averageShotQuality = shots.length
    ? shots.reduce((sum, event) => sum + (event.chanceQuality ?? 0), 0) / shots.length
    : 0
  const goalkeepers = engine.state.players.filter(player => player.role === Position.GK)
  const averageGoalkeeperAttribute = (key: 'reflexes' | 'oneOnOnes' | 'positioning') => goalkeepers.length
    ? goalkeepers.reduce((sum, player) => sum + player.attributes[key], 0) / goalkeepers.length
    : 0
  return {
    homeScore: engine.state.score.home,
    awayScore: engine.state.score.away,
    durationSeconds,
    snapshotCount: engine.snapshots.length,
    eventCount: engine.events.length,
    eventSummary,
    headline: report.headline,
    averageShotQuality,
    averageGoalkeeperReflexes: averageGoalkeeperAttribute('reflexes'),
    averageGoalkeeperOneOnOnes: averageGoalkeeperAttribute('oneOnOnes'),
    averageGoalkeeperPositioning: averageGoalkeeperAttribute('positioning'),
    homeStats: { shots: report.teams.home.shots, passCompletion: report.teams.home.passCompletion, finalThirdRecoveries: report.teams.home.finalThirdRecoveries, averageStamina: report.teams.home.averageStamina },
    awayStats: { shots: report.teams.away.shots, passCompletion: report.teams.away.passCompletion, finalThirdRecoveries: report.teams.away.finalThirdRecoveries, averageStamina: report.teams.away.averageStamina },
  }
}
