import { describe, expect, it } from 'vitest'
import type { MatchSession } from '../../domain/match/session'
import { advanceMatchSegment } from './matchEngine'

function createSession(): MatchSession {
  const player = (id: string, overall: number, isCareerPlayer = false) => ({
    id, name: id, position: 'Полузащитник', overall, fitness: 100,
    isCareerPlayer, yellowCards: 0, redCard: false, injured: false,
    minutesPlayed: 0, goals: 0, assists: 0,
  })
  return {
    id: 'fixture-1', fixtureId: 'fixture-1', season: 1, round: 1, week: 1,
    homeIsPlayer: true,
    home: { clubId: 'home', clubName: 'Домашние', formation: '4-3-3', approach: 'balanced', onPitch: [player('career', 75, true), player('h2', 70)], bench: [], substitutionsUsed: 0, substitutionWindowsUsed: [], redCards: 0 },
    away: { clubId: 'away', clubName: 'Гости', formation: '4-4-2', approach: 'balanced', onPitch: [player('a1', 65), player('a2', 68)], bench: [], substitutionsUsed: 0, substitutionWindowsUsed: [], redCards: 0 },
    homeScore: 0, awayScore: 0, currentMinute: 0, segmentIndex: 0,
    nextDecisionMinute: 45, status: 'in-progress', timeline: [],
    careerPlayerId: 'career', playerRatingTotal: 0, playerRatingSamples: 0,
    randomSeed: 123456, randomState: 123456,
  }
}

describe('interactive match segment engine', () => {
  it('produces the same result for the same persisted RNG state', () => {
    const session = createSession()
    expect(advanceMatchSegment(session)).toEqual(advanceMatchSegment(session))
  })

  it('does not mutate the source session', () => {
    const session = createSession()
    const before = structuredClone(session)
    advanceMatchSegment(session)
    expect(session).toEqual(before)
  })

  it('advances in 15-minute segments and completes after six segments', () => {
    let session = createSession()
    for (let index = 1; index <= 6; index++) {
      session = advanceMatchSegment(session)
      expect(session.currentMinute).toBe(index * 15)
      expect(session.segmentIndex).toBe(index)
    }
    expect(session.status).toBe('completed')
    expect(session.timeline.some(event => event.id === 'fixture-1-halftime')).toBe(true)
    expect(session.timeline.some(event => event.id === 'fixture-1-fulltime')).toBe(true)
    expect(session.home.onPitch.every(player => player.minutesPlayed === 90)).toBe(true)
    expect(session.away.onPitch.every(player => player.minutesPlayed === 90)).toBe(true)
  })

  it('keeps the completed session unchanged when advanced again', () => {
    let session = createSession()
    for (let index = 0; index < 6; index++) session = advanceMatchSegment(session)
    expect(advanceMatchSegment(session)).toBe(session)
  })

  it('accumulates a match rating only while the career player is on the pitch', () => {
    const session = createSession()
    const next = advanceMatchSegment(session)
    expect(next.playerRatingSamples).toBe(1)
    expect(next.playerRatingTotal).toBeGreaterThan(0)

    const benched = createSession()
    const careerPlayer = benched.home.onPitch.find(player => player.isCareerPlayer)!
    benched.home.onPitch = benched.home.onPitch.filter(player => !player.isCareerPlayer)
    benched.home.bench = [careerPlayer]
    const afterBenchSegment = advanceMatchSegment(benched)
    expect(afterBenchSegment.playerRatingSamples).toBe(0)
  })

  it('updates the RNG state and records a valid score on goal events', () => {
    const session = createSession()
    const next = advanceMatchSegment(session)
    expect(next.randomState).not.toBe(session.randomState)
    for (const event of next.timeline.filter(item => item.type === 'goal')) {
      expect(event.score).toMatch(/^\d+:\d+$/)
    }
  })
})
