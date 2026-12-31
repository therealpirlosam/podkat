import { describe, expect, it } from 'vitest'
import type { MatchParticipantSnapshot, MatchSession, MatchTeamSnapshot } from '../../domain/match/session'
import { simulateWithRealTimeEngine } from './prototype'

function createPlayers(prefix: string): MatchParticipantSnapshot[] {
  const positions = [
    'Вратарь',
    'Защитник', 'Защитник', 'Защитник', 'Защитник',
    'Полузащитник', 'Полузащитник', 'Полузащитник',
    'Нападающий', 'Нападающий', 'Нападающий',
  ]

  return positions.map((position, index) => ({
    id: prefix + '-' + index,
    name: prefix + ' ' + (index + 1),
    position,
    overall: 62 + (index % 5) * 3,
    fitness: 96,
    isCareerPlayer: index === 8,
    yellowCards: 0,
    redCard: false,
    injured: false,
    episodeSkills: {
      speed: 68, acceleration: 67, shooting: 65, finishing: 66,
      dribbling: 69, shortPassing: 70, longPassing: 66, crossing: 64,
      tackling: 62, interceptions: 63, positioning: 65, marking: 61,
      heading: 64, stamina: 75, strength: 67, agility: 68, balance: 68,
      jumping: 65, reflexes: 70, linePlay: 68, comingOut: 65,
      oneOnOne: 68, handling: 70, gkPositioning: 70, throwing: 66,
    },
    minutesPlayed: 0,
    goals: 0,
    assists: 0,
  }))
}

function createTeam(prefix: string, clubName: string, approach: MatchTeamSnapshot['approach']): MatchTeamSnapshot {
  return {
    clubId: prefix,
    clubName,
    formation: '4-3-3',
    approach,
    onPitch: createPlayers(prefix),
    bench: [],
    substitutionsUsed: 0,
    substitutionWindowsUsed: [],
    redCards: 0,
  }
}

function createSession(seed = 20261231): MatchSession {
  return {
    id: 'realtime-test-' + seed,
    fixtureId: 'realtime-test-' + seed,
    season: 1,
    round: 1,
    week: 1,
    homeIsPlayer: true,
    home: createTeam('home', 'Домашняя команда', 'attacking'),
    away: createTeam('away', 'Гостевая команда', 'balanced'),
    homeScore: 0,
    awayScore: 0,
    currentMinute: 0,
    segmentIndex: 0,
    nextDecisionMinute: 45,
    status: 'in-progress',
    timeline: [],
    careerPlayerId: 'home-8',
    playerRatingTotal: 0,
    playerRatingSamples: 0,
    randomSeed: seed,
    randomState: seed,
    playerEpisodesResolved: 0,
  }
}

describe('RealTimeEngine adapter prototype', () => {
  it('runs a complete match and returns a valid score, event summary and report', () => {
    const result = simulateWithRealTimeEngine(createSession())

    expect(result.homeScore).toBeGreaterThanOrEqual(0)
    expect(result.awayScore).toBeGreaterThanOrEqual(0)
    expect(Number.isInteger(result.homeScore)).toBe(true)
    expect(Number.isInteger(result.awayScore)).toBe(true)
    expect(result.snapshotCount).toBeGreaterThan(100)
    expect(result.eventCount).toBeGreaterThan(0)
    expect(Object.values(result.eventSummary).reduce((sum, count) => sum + count, 0)).toBe(result.eventCount)
    expect(result.headline.length).toBeGreaterThan(0)
    expect(result.durationSeconds).toBeGreaterThanOrEqual(0)
  })

  it('produces the same football result for the same saved random seed', () => {
    const first = simulateWithRealTimeEngine(createSession(314159))
    const second = simulateWithRealTimeEngine(createSession(314159))

    expect({
      homeScore: first.homeScore,
      awayScore: first.awayScore,
      snapshotCount: first.snapshotCount,
      eventCount: first.eventCount,
      eventSummary: first.eventSummary,
      headline: first.headline,
    }).toEqual({
      homeScore: second.homeScore,
      awayScore: second.awayScore,
      snapshotCount: second.snapshotCount,
      eventCount: second.eventCount,
      eventSummary: second.eventSummary,
      headline: second.headline,
    })
  })

  it('rejects a team roster that cannot field eleven players', () => {
    const session = createSession()
    session.away.onPitch = session.away.onPitch.slice(0, 10)

    expect(() => simulateWithRealTimeEngine(session)).toThrow('Для тестовой симуляции нужно минимум 11 игроков в команде.')
  })
})
