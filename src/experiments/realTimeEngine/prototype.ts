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

function enginePosition(position: string, index: number): Position {
  if (position.includes('Вратарь')) return Position.GK
  if (position.includes('Защитник')) return [Position.LB, Position.LCB, Position.RCB, Position.RB][index % 4]
  if (position.includes('Полузащитник')) return [Position.LDM, Position.LCM, Position.CM, Position.RCM, Position.RM][index % 5]
  return [Position.LW, Position.CF, Position.ST, Position.RW][index % 4]
}

function toEnginePlayer(player: MatchParticipantSnapshot, index: number): Player {
  // Podkat's generic squad OVR is the baseline. The career player's own
  // episode skills override the matching attributes where available.
  const baseline = clamp(Math.round(player.overall / 5), 1, 20)
  const attributes = Object.fromEntries(ATTRIBUTE_KEYS.map(key => [key, baseline])) as unknown as PlayerAttributes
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
  attributes.stamina = clamp(Math.round(attributes.stamina * player.fitness / 100), 1, 20)
  return new Player(
    { name: player.name, number: index + 1 },
    { height: 180, weight: 75 },
    attributes,
    enginePosition(player.position, index),
  )
}

function toEngineTeam(team: MatchTeamSnapshot, home: boolean): Team {
  const players = [...team.onPitch, ...team.bench].map(toEnginePlayer)
  if (players.length < 11) throw new Error('Для тестовой симуляции нужно минимум 11 игроков в команде.')
  return new Team(home, team.clubName, players)
}

function toTactics(team: MatchTeamSnapshot): Partial<Tactics> {
  const style: Tactics['style'] =
    team.approach === 'attacking' ? 'direct' :
    team.approach === 'defensive' ? 'low_block' :
    team.approach === 'high-press' ? 'high_press' :
    team.approach === 'counter-attack' ? 'counter' : 'balanced'
  return {
    formation: team.formation,
    style,
    mentality: team.approach === 'attacking' || team.approach === 'high-press' ? 'attacking' :
      team.approach === 'defensive' || team.approach === 'counter-attack' ? 'defensive' : 'balanced',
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
  homeStats: { shots: number; offsides: number; passCompletion: number; finalThirdRecoveries: number; averageStamina: number }
  awayStats: { shots: number; offsides: number; passCompletion: number; finalThirdRecoveries: number; averageStamina: number }
}

/** Runs a deterministic, isolated full-match simulation for a saved Podkat session. */
export function simulateWithRealTimeEngine(session: MatchSession): RealTimePrototypeResult {
  const home = toEngineTeam(session.home, true)
  const away = toEngineTeam(session.away, false)
  const engine = new RealTimeEngine(home, away, {
    tickSeconds: 1,
    random: seededRandom(session.randomSeed),
    homeTactics: toTactics(session.home),
    awayTactics: toTactics(session.away),
  })
  const startedAt = Date.now()
  engine.simulate()
  const durationSeconds = (Date.now() - startedAt) / 1000
  const eventSummary: Record<string, number> = {}
  for (const event of engine.events) eventSummary[event.type] = (eventSummary[event.type] ?? 0) + 1
  const report = new RealTimeReporter(engine).getReport()
  return {
    homeScore: engine.state.score.home,
    awayScore: engine.state.score.away,
    durationSeconds,
    snapshotCount: engine.snapshots.length,
    eventCount: engine.events.length,
    eventSummary,
    headline: report.headline,
    homeStats: { shots: report.teams.home.shots, offsides: 0, passCompletion: report.teams.home.passCompletion, finalThirdRecoveries: report.teams.home.finalThirdRecoveries, averageStamina: report.teams.home.averageStamina },
    awayStats: { shots: report.teams.away.shots, offsides: 0, passCompletion: report.teams.away.passCompletion, finalThirdRecoveries: report.teams.away.finalThirdRecoveries, averageStamina: report.teams.away.averageStamina },
  }
}
