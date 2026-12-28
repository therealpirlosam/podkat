import { describe, expect, it } from 'vitest'
import type { Career } from '../../domain/career/model'
import type { ClubPlayer, FootballWorld, LeagueFixture } from '../../domain/world/model'
import { createTeamSelection } from '../../game-engine/world/teamSelection'
import { createMatchSession } from './createMatchSession'

function makeRoster(clubId: string, includeCareer = false): ClubPlayer[] {
  const positions: ClubPlayer['position'][] = [
    'Вратарь','Вратарь',
    'Защитник','Защитник','Защитник','Защитник','Защитник','Защитник',
    'Полузащитник','Полузащитник','Полузащитник','Полузащитник','Полузащитник','Полузащитник','Полузащитник','Полузащитник',
    'Нападающий','Нападающий','Нападающий','Нападающий','Нападающий','Нападающий','Нападающий',
  ]
  const roster = positions.map((position, index): ClubPlayer => ({
    id: clubId + '-p' + index, clubId, firstName: 'Игрок', lastName: String(index),
    age: 22, position, overall: 65 + index % 8, potential: 80, form: 65,
    fitness: 90, appearances: 0, goals: 0, assists: 0, developmentProgress: 0,
    injuryWeeks: 0, suspensionMatches: 0, yellowCards: 0,
    squadLevel: 'Основной состав', isCareerPlayer: false,
  }))
  if (includeCareer) roster.push({
    id: 'career-player-' + clubId, clubId, firstName: 'Мой', lastName: 'Игрок',
    age: 16, position: 'Полузащитник', overall: 58, potential: 82, form: 70,
    fitness: 100, appearances: 0, goals: 0, assists: 0, developmentProgress: 0,
    injuryWeeks: 0, suspensionMatches: 0, yellowCards: 0,
    squadLevel: 'Основной состав', isCareerPlayer: true,
  })
  return roster
}

function makeWorld(): FootballWorld {
  const clubs = [
    { id: 'home', name: 'Домашний клуб', city: 'Москва', strength: 70 },
    { id: 'away', name: 'Гостевой клуб', city: 'Казань', strength: 68 },
  ]
  const rosters = { home: makeRoster('home', true), away: makeRoster('away') }
  const homeSelection = createTeamSelection(rosters.home)
  const careerId = 'career-player-home'
  const replaceIndex = homeSelection.startingXI.findIndex(id => rosters.home.find(player => player.id === id)?.position === 'Полузащитник')
  homeSelection.startingXI[replaceIndex] = careerId
  return {
    leagueId: 'rpl', season: 1, seasonLabel: '2026/27', currentRound: 1,
    clubs, fixtures: [], table: [], rosters,
    teamSelections: {
      home: homeSelection,
      away: createTeamSelection(rosters.away),
    },
    previousSeasonChampion: null, previousSeasonTable: null,
  }
}

const career = {
  firstName: 'Мой', lastName: 'Игрок', position: 'Центральный полузащитник',
  ovr: 58, form: 70, fatigue: 0, coachTrust: 62, squad: 'Основной состав',
  week: 1, injuryWeeks: 0, suspensionMatches: 0,
} as Career

const fixture: LeagueFixture = {
  id: 's1-r1-1', season: 1, round: 1, homeClubId: 'home',
  awayClubId: 'away', played: false, homeScore: null, awayScore: null,
}

describe('createMatchSession', () => {
  it('creates a session with the fixture teams and a career player snapshot', () => {
    const session = createMatchSession(career, makeWorld(), fixture)
    expect(session.homeIsPlayer).toBe(true)
    expect(session.home.clubName).toBe('Домашний клуб')
    expect(session.away.clubName).toBe('Гостевой клуб')
    expect(session.home.onPitch).toHaveLength(11)
    expect(session.home.onPitch.some(player => player.isCareerPlayer)).toBe(true)
    expect(session.currentMinute).toBe(0)
    expect(session.timeline[0].title).toBe('Стартовый свисток')
  })

  it('keeps an injured career player out of the matchday squad', () => {
    const session = createMatchSession({ ...career, injuryWeeks: 2 } as Career, makeWorld(), fixture)
    expect(session.home.onPitch.some(player => player.isCareerPlayer)).toBe(false)
    expect(session.home.bench.some(player => player.isCareerPlayer)).toBe(false)
  })

  it('keeps a suspended career player out of the matchday squad', () => {
    const session = createMatchSession({ ...career, suspensionMatches: 1 } as Career, makeWorld(), fixture)
    expect(session.home.onPitch.some(player => player.isCareerPlayer)).toBe(false)
    expect(session.home.bench.some(player => player.isCareerPlayer)).toBe(false)
  })

  it('is deterministic for the same career, world and fixture', () => {
    const world = makeWorld()
    expect(createMatchSession(career, world, fixture)).toEqual(createMatchSession(career, world, fixture))
  })

  it('rejects a fixture that has already been played', () => {
    expect(() => createMatchSession(career, makeWorld(), { ...fixture, played: true })).toThrow('уже завершён')
  })

  it('preserves home/away orientation when the career club plays away', () => {
    const session = createMatchSession(career, makeWorld(), { ...fixture, homeClubId: 'away', awayClubId: 'home' })
    expect(session.homeIsPlayer).toBe(false)
    expect(session.away.onPitch.some(player => player.isCareerPlayer)).toBe(true)
  })
})
