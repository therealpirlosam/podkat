import { describe, expect, it } from 'vitest'
import type { Career } from '../../domain/career/model'
import type { MatchSession } from '../../domain/match/session'
import { createDefaultLifeState } from '../../domain/career/lifeState'
import { createFootballWorld, getPlayerLeagueFixture } from '../../game-engine/world/rplLeague'
import { attachCareerPlayer } from '../../game-engine/world/rosterEngine'
import { createMatchSession } from './createMatchSession'
import { createTeamSelection } from '../../game-engine/world/teamSelection'
import { finalizeCompletedMatch } from './finalizeMatch'

function makeCareer(): Career {
  let world = createFootballWorld('Зенит')
  const base = {
    firstName: 'Алексей', lastName: 'Тестов', nationality: 'Россия', city: 'Санкт-Петербург',
    position: 'Центральный полузащитник', foot: 'Правая', origin: 'Выпускник академии',
    traits: ['Командный игрок', 'Лидер', 'Хладнокровный'] as [string, string, string],
    club: 'Зенит',
    avatar: { hair: 'Короткая', hairColor: 'Тёмный', skin: 'Средний', face: 'Обычное', facialHair: 'Без бороды', body: 'Атлетичное' },
    skills: { speed: 60, passing: 70, shooting: 55, dribbling: 65, defending: 50, physical: 60 },
    skillProgress: {}, fatigue: 0, injuryWeeks: 0, suspensionMatches: 0, yellowCards: 0,
    weeklyTraining: { plan: { week: 1, category: 'Тактика', title: 'Тактика', description: 'План', intensity: 1, targetSkills: [] }, situation: null, completed: true, choiceId: null, outcome: null },
    ratingHistory: [], trainingSituationHistory: [], lifeState: createDefaultLifeState(),
    squad: 'Основной состав', week: 1, age: 18,
    stats: { speed: 60, shooting: 55, passing: 70, dribbling: 65, defending: 50, physical: 60, tactical: 60 },
    ovr: 63, potential: 85, form: 70, morale: 70, coachTrust: 62,
    appearances: 0, goals: 0, assists: 0, events: [],
    trained: true, matchPlayed: false, lastMatch: null, competitors: [],
  } as unknown as Career
  world = attachCareerPlayer(world, base.club, {
    firstName: base.firstName, lastName: base.lastName, age: base.age, position: base.position,
    overall: base.ovr, potential: base.potential, form: base.form, fatigue: base.fatigue,
    appearances: base.appearances, goals: base.goals, assists: base.assists, squadLevel: base.squad,
  })
  const playerClub = world.clubs.find(item => item.name === base.club)!
  const roster = world.rosters[playerClub.id]
  const selection = createTeamSelection(roster)
  const replaceIndex = selection.startingXI.findIndex(id => roster.find(player => player.id === id)?.position === 'Полузащитник')
  selection.startingXI[replaceIndex] = 'career-player-' + playerClub.id
  world = { ...world, teamSelections: { ...world.teamSelections, [playerClub.id]: selection } }
  const fixture = getPlayerLeagueFixture(world, base.club)
  if (!fixture) throw new Error('Test fixture missing')
  const session = createMatchSession(base, world, fixture)
  const participants = [...session.home.onPitch, ...session.home.bench, ...session.away.onPitch, ...session.away.bench]
  const player = participants.find(item => item.isCareerPlayer)
  if (!player) throw new Error('Career player missing from test lineup')
  player.minutesPlayed = 90
  player.goals = 1
  player.assists = 1
  const completed: MatchSession = {
    ...session, status: 'completed', currentMinute: 90, segmentIndex: 6,
    homeScore: session.homeIsPlayer ? 2 : 1,
    awayScore: session.homeIsPlayer ? 1 : 2,
    playerRatingTotal: 7.6 * 6, playerRatingSamples: 6,
    timeline: [...session.timeline, { id: 'test-final', minute: 90, type: 'whistle', team: 'neutral', title: 'Финальный свисток', detail: 'Матч завершён.', score: session.homeIsPlayer ? '2:1' : '1:2' }],
  }
  return { ...base, world, activeMatchSession: completed }
}

describe('finalizeCompletedMatch', () => {
  it('applies match, league, player and news consequences exactly once', () => {
    const initial = makeCareer()
    const result = finalizeCompletedMatch(initial)
    expect(result.status).toBe('finalized')
    if (result.status !== 'finalized') return
    const next = result.career
    expect(next.matchPlayed).toBe(true)
    expect(next.activeMatchSession).toBeNull()
    expect(next.lastMatch).toMatchObject({ minutesPlayed: 90, rating: 7.6, playerGoals: 1, playerAssists: 1, outcome: 'win' })
    expect(next.appearances).toBe(1)
    expect(next.goals).toBe(1)
    expect(next.assists).toBe(1)
    expect(next.world?.currentRound).toBe(initial.world!.currentRound + 1)
    expect(next.world?.fixtures.filter(item => item.round === 1 && item.played)).toHaveLength(initial.world!.fixtures.filter(item => item.round === 1).length)
    expect(next.lifeState?.newsFeed.some(item => item.category === 'match')).toBe(true)
    expect(next.events.filter(item => item.kind === 'match')).toHaveLength(1)
  })

  it('does not apply match consequences again after finalization', () => {
    const first = finalizeCompletedMatch(makeCareer())
    if (first.status !== 'finalized') throw new Error('Expected first finalization')
    const second = finalizeCompletedMatch(first.career)
    expect(second.status).toBe('already-finalized')
    if (second.status !== 'finalized') {
      expect(first.career.appearances).toBe(1)
      expect(first.career.goals).toBe(1)
      expect(first.career.world?.currentRound).toBe(2)
      expect(first.career.events.filter(item => item.kind === 'match')).toHaveLength(1)
    }
  })

  it('does not finalize a match before the final whistle', () => {
    const career = makeCareer()
    career.activeMatchSession = { ...career.activeMatchSession!, status: 'in-progress' }
    const result = finalizeCompletedMatch(career)
    expect(result.status).toBe('not-ready')
    expect(career.matchPlayed).toBe(false)
    expect(career.activeMatchSession?.status).toBe('in-progress')
  })

  it('records a player who did not appear without adding an appearance', () => {
    const career = makeCareer()
    const session = career.activeMatchSession!
    const participants = [...session.home.onPitch, ...session.home.bench, ...session.away.onPitch, ...session.away.bench]
    const player = participants.find(item => item.isCareerPlayer)!
    player.minutesPlayed = 0
    player.goals = 0
    player.assists = 0
    const result = finalizeCompletedMatch({ ...career, activeMatchSession: session })
    expect(result.status).toBe('finalized')
    if (result.status !== 'finalized') return
    expect(result.career.appearances).toBe(0)
    expect(result.career.lastMatch?.rating).toBeNull()
    expect(result.career.coachTrust).toBeLessThan(career.coachTrust)
  })

  it('preserves direct-red suspension and adds an injury report', () => {
    const career = makeCareer()
    const session = career.activeMatchSession!
    const player = [...session.home.onPitch, ...session.home.bench, ...session.away.onPitch, ...session.away.bench].find(item => item.isCareerPlayer)!
    player.injured = true
    player.injuryWeeks = 3
    const red = { id: 'test-red', minute: 60, type: 'red-card' as const, team: 'player' as const, title: 'Удаление', detail: 'Игрок получил прямую красную карточку.', score: '2:1' }
    const completed = { ...session, timeline: [...session.timeline, red] }
    const result = finalizeCompletedMatch({ ...career, activeMatchSession: completed })
    expect(result.status).toBe('finalized')
    if (result.status !== 'finalized') return
    expect(result.career.suspensionMatches).toBe(2)
    expect(result.career.injuryWeeks).toBe(3)
    expect(result.career.yellowCards).toBe(0)
    expect(result.notice).toContain('получил травму')
  })
})
