import { describe, expect, it } from 'vitest'
import type { Career } from '../../domain/career/model'
import type { MatchSession } from '../../domain/match/session'
import { advanceCareerWeek } from './advanceWeek'
import { createMatchSession } from '../match/createMatchSession'
import { finalizeCompletedMatch } from '../match/finalizeMatch'
import { completeTrainingSession, createWeeklyTraining } from '../../game-engine/training/trainingEngine'
import { attachCareerPlayer } from '../../game-engine/world/rosterEngine'
import { createFootballWorld, getPlayerLeagueFixture } from '../../game-engine/world/rplLeague'
import { createTeamSelection } from '../../game-engine/world/teamSelection'
import { advanceMatchSegment, resolveMatchEpisode } from '../../game-engine/match/matchEngine'

function positionGroup(position: string): 'goalkeeper' | 'defender' | 'midfielder' | 'forward' {
  const value = position.toLocaleLowerCase('ru-RU')
  if (value.includes('вратар')) return 'goalkeeper'
  if (value.includes('защитник')) return 'defender'
  if (value.includes('полузащитник')) return 'midfielder'
  return 'forward'
}

function createCareerWithWorld(): Career {
  const position = 'Центральный нападающий'
  const base: Career = {
    firstName: 'Алексей', lastName: 'Тестов', nationality: 'Россия', city: 'Калуга',
    position, foot: 'Правая', origin: 'Выпускник академии',
    traits: ['Командный игрок', 'Лидер', 'Хладнокровный'],
    club: 'Зенит',
    avatar: { hair: 'Короткая', hairColor: 'Тёмный', skin: 'Средний', face: 'Обычное', facialHair: 'Без бороды', body: 'Атлетичное' },
    skills: {
      speed: 68, acceleration: 68, shooting: 66, finishing: 66, dribbling: 66,
      shortPassing: 62, longPassing: 60, crossing: 58, tackling: 45,
      interceptions: 45, positioning: 65, marking: 42, heading: 64,
      stamina: 65, strength: 64, agility: 67, balance: 66,
      oneOnOne: 40, reflexes: 40, comingOut: 40,
    },
    skillProgress: {}, fatigue: 0, injuryWeeks: 0, suspensionMatches: 0, yellowCards: 0,
    weeklyTraining: createWeeklyTraining({ position, week: 1, fatigue: 0 }),
    ratingHistory: [{ week: 1, from: null, to: 65, change: 0, reason: 'Стартовый рейтинг' }],
    trainingSituationHistory: [],
    squad: 'Основной состав', week: 1, age: 16,
    stats: { speed: 68, shooting: 66, passing: 62, dribbling: 66, defending: 45, physical: 65, tactical: 62 },
    ovr: 65, potential: 85, form: 70, morale: 70, coachTrust: 75,
    appearances: 0, goals: 0, assists: 0, events: [],
    trained: false, matchPlayed: false, competitors: [],
  }

  let world = createFootballWorld(base.club)
  world = attachCareerPlayer(world, base.club, {
    firstName: base.firstName, lastName: base.lastName, age: base.age, position: base.position,
    overall: base.ovr, potential: base.potential, form: base.form, fatigue: base.fatigue,
    appearances: base.appearances, goals: base.goals, assists: base.assists, squadLevel: base.squad,
  })
  const club = world.clubs.find(item => item.name === base.club)!
  const roster = world.rosters[club.id]
  const selection = createTeamSelection(roster, world.teamSelections[club.id]?.formation)
  const targetGroup = positionGroup(position)
  const replaceIndex = selection.startingXI.findIndex(id => {
    const player = roster.find(item => item.id === id)
    return player ? positionGroup(player.position) === targetGroup : false
  })
  if (replaceIndex < 0) throw new Error('Не найден слот нападающего для тестового игрока')
  selection.startingXI[replaceIndex] = 'career-player-' + club.id
  world = { ...world, teamSelections: { ...world.teamSelections, [club.id]: selection } }

  return { ...base, world }
}

function simulateCompleteMatch(session: MatchSession): MatchSession {
  let current = session
  let guard = 0
  while (current.status !== 'completed' && guard++ < 10) {
    if (current.pendingEpisode) {
      const safest = [...current.pendingEpisode.options].sort((a, b) => {
        const risk = { low: 0, medium: 1, high: 2 }
        return risk[a.risk] - risk[b.risk]
      })[0]
      current = resolveMatchEpisode(current, safest.id)
    } else {
      current = advanceMatchSegment(current)
    }
  }
  if (current.status !== 'completed') throw new Error('Матч не завершился за 6 игровых отрезков')
  return current
}

describe('three-season career match balance', () => {
  it('keeps the RPL calendar, league table and player statistics coherent across three full seasons', () => {
    let career = createCareerWithWorld()
    let nextEventId = 100000
    const seasonReports: Array<{
      season: number
      played: number
      playerAppearances: number
      playerGoals: number
      playerGoalsPerAppearance: number
      leagueAverageGoals: number
      champion: string | null
    }> = []

    for (let seasonIndex = 0; seasonIndex < 3; seasonIndex++) {
      const seasonNumber = career.world!.season
      const startingGoals = career.goals
      const startingAppearances = career.appearances

      for (let round = 1; round <= 30; round++) {
        const trainingChoice = career.weeklyTraining.situation?.choices[0]?.id ?? null
        career = completeTrainingSession(career, trainingChoice)
        const world = career.world!
        const fixture = getPlayerLeagueFixture(world, career.club)
        if (!fixture) throw new Error('Не найден матч игрока в туре ' + round)

        const session = createMatchSession(career, world, fixture)
        const completedSession = simulateCompleteMatch(session)
        const finalization = finalizeCompletedMatch({ ...career, activeMatchSession: completedSession })
        if (finalization.status !== 'finalized') throw new Error('Не удалось завершить матч в туре ' + round)
        career = finalization.career

        if (round === 30) {
          const table = career.world!.table
          const playerClubId = career.world!.clubs.find(club => club.name === career.club)!.id
          const playerStanding = table.find(row => row.clubId === playerClubId)!
          const totalLeagueGoals = table.reduce((sum, row) => sum + row.goalsFor, 0)
          const totalLeagueMatches = table.reduce((sum, row) => sum + row.played, 0) / 2
          const playerAppearances = career.appearances - startingAppearances
          const playerGoals = career.goals - startingGoals

          seasonReports.push({
            season: seasonNumber,
            played: playerStanding.played,
            playerAppearances,
            playerGoals,
            playerGoalsPerAppearance: Number((playerGoals / Math.max(1, playerAppearances)).toFixed(3)),
            leagueAverageGoals: Number((totalLeagueGoals / Math.max(1, totalLeagueMatches)).toFixed(3)),
            champion: table[0] ? career.world!.clubs.find(club => club.id === table[0].clubId)?.name ?? null : null,
          })
        }

        career = advanceCareerWeek(career, () => nextEventId++).career
      }

      expect(career.world!.season).toBe(seasonNumber + 1)
      expect(career.world!.currentRound).toBe(1)
      expect(career.world!.previousSeasonTable).toHaveLength(16)
      expect(career.world!.previousSeasonChampion).not.toBeNull()
    }

    console.info('[THREE SEASON CAREER REPORT]', JSON.stringify(seasonReports, null, 2))
    expect(seasonReports).toHaveLength(3)
    expect(seasonReports.every(report => report.played === 30)).toBe(true)
    expect(seasonReports.every(report => report.playerAppearances > 15)).toBe(true)
    expect(seasonReports.every(report => report.leagueAverageGoals > 1.8 && report.leagueAverageGoals < 3.5)).toBe(true)
    expect(career.world!.season).toBe(4)
    expect(career.week).toBe(91)
    expect(career.age).toBe(17)
    expect(career.appearances).toBeGreaterThan(45)
    expect(career.goals).toBeGreaterThan(0)
  }, 60_000)
})
