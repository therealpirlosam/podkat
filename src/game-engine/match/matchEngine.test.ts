import { describe, expect, it } from 'vitest'
import type { MatchSession } from '../../domain/match/session'
import { advanceMatchSegment, resolveMatchEpisode } from './matchEngine'

function createSession(seed = 123456): MatchSession {
  const player = (id: string, overall: number, isCareerPlayer = false) => ({
    id, name: id, position: 'Полузащитник', overall, fitness: 100,
    isCareerPlayer, yellowCards: 0, redCard: false, injured: false,
    episodeSkills: { shooting: 70, finishing: 72, dribbling: 68, shortPassing: 70, longPassing: 65, tackling: 66, interceptions: 65, positioning: 68, oneOnOne: 70, reflexes: 70, comingOut: 65 },
    episodeTraits: ['Хладнокровный', 'Хладнокровный завершитель'], episodeForm: 70, episodeMorale: 70,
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
    randomSeed: seed, randomState: seed, playerEpisodesResolved: 2,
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
    expect([...session.home.onPitch, ...session.home.bench, ...session.away.onPitch, ...session.away.bench].every(player => player.minutesPlayed <= 90)).toBe(true)
    expect([...session.home.onPitch, ...session.away.onPitch].every(player => player.injured || player.minutesPlayed === 90)).toBe(true)
  })

  it('creates a persisted halftime report with score-aware coach feedback', () => {
    let session = createSession()
    for (let index = 0; index < 3; index++) session = advanceMatchSegment(session)
    expect(session.currentMinute).toBe(45)
    expect(session.pendingEpisode).toBeNull()
    expect(session.halftimeReport).toMatchObject({
      teamSituation: expect.stringMatching(/^(leading|level|trailing)$/),
      coachMessage: expect.any(String),
      personalFocus: expect.any(String),
    })
    expect(session.halftimeReport?.playerRating).toBeTypeOf('number')
    expect(advanceMatchSegment(session).currentMinute).toBe(60)
  })

  it('keeps halftime report stable when the saved match is resumed', () => {
    let session = createSession()
    for (let index = 0; index < 3; index++) session = advanceMatchSegment(session)
    const saved = structuredClone(session)
    expect(advanceMatchSegment(saved).halftimeReport).toEqual(session.halftimeReport)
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

  it('replaces a tired player at halftime and records the coach decision', () => {
    const session = createSession()
    session.home.onPitch[1].position = 'Защитник'
    session.home.onPitch[1].fitness = 48
    session.home.bench = [{
      id: 'fresh-defender', name: 'Свежий защитник', position: 'Защитник',
      overall: 72, fitness: 96, isCareerPlayer: false, yellowCards: 0,
      redCard: false, injured: false, minutesPlayed: 0, goals: 0, assists: 0,
    }]
    let next = session
    for (let index = 0; index < 3; index++) next = advanceMatchSegment(next)
    expect(next.home.substitutionsUsed).toBe(1)
    expect(next.home.onPitch.some(player => player.id === 'fresh-defender')).toBe(true)
    expect(next.home.bench.some(player => player.id === 'h2')).toBe(true)
    expect(next.timeline.some(event => event.type === 'substitution' && event.minute === 45)).toBe(true)
    expect(next.home.substitutionWindowsUsed).toContain(45)
  })

  it('allows the coach to substitute the career player when fatigue warrants it', () => {
    const session = createSession()
    session.home.onPitch[0].fitness = 30
    session.home.onPitch[1].position = 'Защитник'
    session.home.bench = [{
      id: 'fresh-midfielder', name: 'Свежий полузащитник', position: 'Полузащитник',
      overall: 73, fitness: 98, isCareerPlayer: false, yellowCards: 0,
      redCard: false, injured: false, minutesPlayed: 0, goals: 0, assists: 0,
    }]
    let next = session
    for (let index = 0; index < 3; index++) next = advanceMatchSegment(next)
    expect(next.home.onPitch.some(player => player.isCareerPlayer)).toBe(false)
    expect(next.home.bench.some(player => player.isCareerPlayer)).toBe(true)
    expect(next.playerRatingSamples).toBe(3)
    for (let index = 0; index < 3; index++) next = advanceMatchSegment(next)
    expect(next.home.onPitch.some(player => player.isCareerPlayer)).toBe(false)
  })

  it('changes the losing team to a higher-pressing approach at halftime', () => {
    const session = createSession()
    session.homeScore = 0
    session.awayScore = 1
    let next = session
    for (let index = 0; index < 3; index++) next = advanceMatchSegment(next)
    expect(next.home.approach).toBe('high-press')
    expect(next.away.approach).toBe('counter-attack')
    expect(next.timeline.filter(event => event.type === 'tactical-change')).toHaveLength(2)
  })

  it('limits automatic substitutions to five across three coach windows', () => {
    const session = createSession()
    session.home.onPitch = Array.from({ length: 6 }, (_, index) => ({
      id: index === 0 ? 'career' : 'starter-' + index,
      name: 'Игрок ' + index,
      position: 'Полузащитник',
      overall: 60 + index,
      fitness: index === 0 ? 99 : 40,
      isCareerPlayer: index === 0,
      yellowCards: 0,
      redCard: false,
      injured: false,
      minutesPlayed: 0,
      goals: 0,
      assists: 0,
    }))
    session.home.bench = Array.from({ length: 5 }, (_, index) => ({
      id: 'bench-' + index,
      name: 'Запасной ' + index,
      position: 'Полузащитник',
      overall: 70 + index,
      fitness: 100,
      isCareerPlayer: false,
      yellowCards: 0,
      redCard: false,
      injured: false,
      minutesPlayed: 0,
      goals: 0,
      assists: 0,
    }))
    let next = session
    for (let index = 0; index < 5; index++) next = advanceMatchSegment(next)
    expect(next.home.substitutionsUsed).toBe(5)
    expect(next.home.substitutionWindowsUsed).toEqual([45, 60, 75])
    expect(next.timeline.filter(event => event.type === 'substitution' && event.team === 'player')).toHaveLength(5)
    expect(next.home.onPitch.some(player => player.isCareerPlayer)).toBe(true)
  })

  it('generates deterministic bookings and dismissals and persists player card state', () => {
    let foundBooking = false
    let foundDismissal = false
    for (let seed = 1; seed <= 1200 && (!foundBooking || !foundDismissal); seed++) {
      let session = createSession(seed)
      for (let index = 0; index < 6; index++) session = advanceMatchSegment(session)
      foundBooking ||= session.timeline.some(event => event.type === 'yellow-card')
      foundDismissal ||= session.timeline.some(event => event.type === 'red-card')
      if (session.timeline.some(event => event.type === 'yellow-card' && event.team === 'player' && event.detail.includes('career'))) {
        const player = [...session.home.onPitch, ...session.home.bench].find(item => item.isCareerPlayer)
        expect(player?.yellowCards).toBeGreaterThan(0)
        expect(player?.matchYellowCards).toBeGreaterThan(0)
      }
    }
    expect(foundBooking).toBe(true)
    expect(foundDismissal).toBe(true)
  })

  it('creates injuries with a recovery estimate and prevents injured players from accumulating minutes', () => {
    let foundInjury = false
    for (let seed = 1; seed <= 1000 && !foundInjury; seed++) {
      let session = createSession(seed)
      for (let index = 0; index < 6; index++) session = advanceMatchSegment(session)
      const injury = session.timeline.find(event => event.type === 'injury')
      if (injury) {
        foundInjury = true
        expect(injury.detail).toMatch(/восстановления/)
        const participants = [...session.home.onPitch, ...session.home.bench, ...session.away.onPitch, ...session.away.bench]
        const injured = participants.find(player => player.injured)
        expect(injured?.injuryWeeks).toBeGreaterThanOrEqual(1)
        expect(injured?.injuryWeeks).toBeLessThanOrEqual(4)
      }
    }
    expect(foundInjury).toBe(true)
  })

  it('forces the coach to replace an injured outfield player at the next window', () => {
    const session = createSession()
    session.home.onPitch[1].position = 'Защитник'
    session.home.onPitch[1].injured = true
    session.home.onPitch[1].injuryWeeks = 2
    session.home.bench = [{
      id: 'replacement-defender', name: 'Замена', position: 'Защитник',
      overall: 70, fitness: 95, isCareerPlayer: false, yellowCards: 0,
      redCard: false, injured: false, minutesPlayed: 0, goals: 0, assists: 0,
    }]
    let next = session
    for (let index = 0; index < 3; index++) next = advanceMatchSegment(next)
    expect(next.home.onPitch.some(player => player.id === 'replacement-defender')).toBe(true)
    expect(next.home.bench.find(player => player.id === 'h2')?.minutesPlayed).toBe(0)
  })


  it("creates position-specific personal episodes and waits for the player's decision", () => {
    let found = false
    for (let seed = 1; seed <= 500 && !found; seed++) {
      let session = createSession(seed)
      session.playerEpisodesResolved = 0
      session.home.onPitch[0].position = 'Нападающий'
      session = advanceMatchSegment(session)
      if (session.pendingEpisode) {
        found = true
        expect(session.pendingEpisode.type).toBe('attack')
        expect(session.pendingEpisode.options.map(option => option.id)).toEqual(['shoot', 'dribble', 'pass'])
        expect(advanceMatchSegment(session)).toBe(session)
      }
    }
    expect(found).toBe(true)
  })

  it('resolves a chosen episode once and records its effect in the match timeline', () => {
    let session = createSession(1)
    session.playerEpisodesResolved = 0
    session.home.onPitch[0].position = 'Нападающий'
    for (let index = 0; index < 5 && !session.pendingEpisode; index++) session = advanceMatchSegment(session)
    expect(session.pendingEpisode).toBeTruthy()
    const episode = session.pendingEpisode!
    const resolved = resolveMatchEpisode(session, episode.options[0].id)
    expect(resolved.pendingEpisode).toBeNull()
    expect(resolved.playerEpisodesResolved).toBe(1)
    expect(resolved.timeline.some(event => event.id === episode.id + '-resolved')).toBe(true)
    expect(resolveMatchEpisode(resolved, episode.options[0].id)).toBe(resolved)
  })

  it('does not create personal episodes after the career player leaves the pitch', () => {
    let session = createSession(42)
    session.playerEpisodesResolved = 0
    const player = session.home.onPitch.find(item => item.isCareerPlayer)!
    session.home.onPitch = session.home.onPitch.filter(item => !item.isCareerPlayer)
    player.substitutedOut = true
    session.home.bench = [player]
    for (let index = 0; index < 5; index++) session = advanceMatchSegment(session)
    expect(session.pendingEpisode).toBeFalsy()
  })

  it('limits personal episodes to two per match', () => {
    let session = createSession(77)
    session.playerEpisodesResolved = 0
    session.home.onPitch[0].position = 'Нападающий'
    let guard = 0
    while (session.currentMinute < 90 && guard++ < 12) {
      if (session.pendingEpisode) session = resolveMatchEpisode(session, session.pendingEpisode.options[0].id)
      else session = advanceMatchSegment(session)
    }
    expect(session.playerEpisodesResolved ?? 0).toBeLessThanOrEqual(2)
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
