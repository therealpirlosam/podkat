import { describe, expect, it } from 'vitest'
import type { Career } from '../../domain/career/model'
import type { MatchSession } from '../../domain/match/session'
import { advanceCareerWeek } from './advanceWeek'
import { createMatchSession } from '../match/createMatchSession'
import { finalizeCompletedMatch } from '../match/finalizeMatch'
import { completeTrainingSession, createWeeklyTraining } from '../../game-engine/training/trainingEngine'
import { createFootballWorld, getPlayerLeagueFixture } from '../../game-engine/world/rplLeague'
import { attachCareerPlayer } from '../../game-engine/world/rosterEngine'
import { createTeamSelection } from '../../game-engine/world/teamSelection'
import { advanceMatchSegment, resolveMatchEpisode } from '../../game-engine/match/matchEngine'

function createSeasonCareer(): Career {
  const career: Career = {
    firstName: 'Алексей', lastName: 'Тестов', nationality: 'Россия', city: 'Калуга',
    position: 'Центральный полузащитник', foot: 'Правая', origin: 'Выпускник академии',
    traits: ['Командный игрок', 'Лидер', 'Хладнокровный'], club: 'Зенит',
    avatar: { hair: 'Короткая', hairColor: 'Тёмный', skin: 'Средний', face: 'Обычное', facialHair: 'Без бороды', body: 'Атлетичное' },
    skills: {
      speed: 65, acceleration: 65, shooting: 62, finishing: 60, dribbling: 65,
      passing: 68, shortPassing: 68, longPassing: 66, tackling: 60, interceptions: 62,
      positioning: 64, marking: 60, stamina: 66, strength: 66, agility: 65,
      balance: 65, heading: 60, crossing: 62, weakFoot: 58,
    },
    skillProgress: {}, fatigue: 0, injuryWeeks: 0, suspensionMatches: 0, yellowCards: 0,
    ratingHistory: [], trainingSituationHistory: [],
    weeklyTraining: createWeeklyTraining({ position: 'Центральный полузащитник', week: 1, fatigue: 0 }),
    squad: 'Основной состав', week: 1, age: 16,
    stats: { speed: 65, shooting: 62, passing: 68, dribbling: 65, defending: 60, physical: 66, tactical: 64 },
    ovr: 65, potential: 85, form: 70, morale: 70, coachTrust: 75,
    appearances: 0, goals: 0, assists: 0, events: [],
    trained: false, matchPlayed: false, lastMatch: null, competitors: [],
    activeMatchSession: null,
  }
  let world = createFootballWorld(career.club)
  world = attachCareerPlayer(world, career.club, {
    firstName: career.firstName, lastName: career.lastName, age: career.age, position: career.position,
    overall: career.ovr, potential: career.potential, form: career.form, fatigue: career.fatigue,
    appearances: career.appearances, goals: career.goals, assists: career.assists, squadLevel: career.squad,
  })
  const club = world.clubs.find(item => item.name === career.club)!
  const roster = world.rosters[club.id]
  const selection = createTeamSelection(roster, world.teamSelections[club.id]?.formation)
  const replaceIndex = selection.startingXI.findIndex(id => roster.find(player => player.id === id)?.position === 'Полузащитник')
  if (replaceIndex < 0) throw new Error('Не найден слот полузащитника для тестового игрока')
  selection.startingXI[replaceIndex] = 'career-player-' + club.id
  world = { ...world, teamSelections: { ...world.teamSelections, [club.id]: selection } }
  return { ...career, world }
}

function simulateFullMatch(session: MatchSession): MatchSession {
  let current: MatchSession = session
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
  if (current.status !== 'completed') throw new Error('Матч сезона не завершился')
  return current
}

describe('two-season native match balance', () => {
  it('keeps a 60-match career stable with the higher-scoring match tuning', () => {
    let career = createSeasonCareer()
    let eventId = 10000
    let totalMatchGoals = 0
    let appearances = 0
    const ratings: number[] = []
    const fatigueSamples: number[] = []
    const seasonGoalTotals = [0, 0]
    const seasonAppearances = [0, 0]

    for (let index = 0; index < 60; index++) {
      const choiceId = career.weeklyTraining.situation?.choices[0]?.id ?? null
      career = completeTrainingSession(career, choiceId)

      const world = career.world!
      const fixture = getPlayerLeagueFixture(world, career.club)
      if (!fixture) throw new Error('Не найден матч текущего тура: ' + world.season + '/' + world.currentRound)
      const session = createMatchSession(career, world, fixture)
      const completed = simulateFullMatch(session)
      const finalized = finalizeCompletedMatch({ ...career, activeMatchSession: completed })
      if (finalized.status !== 'finalized') throw new Error('Не удалось завершить матч карьеры')

      career = finalized.career
      const seasonIndex = completed.season - 1
      const matchGoals = completed.homeScore + completed.awayScore
      totalMatchGoals += matchGoals
      seasonGoalTotals[seasonIndex] += matchGoals
      if ((career.lastMatch?.minutesPlayed ?? 0) > 0) {
        appearances++
        seasonAppearances[seasonIndex]++
      }
      if (career.lastMatch?.rating !== null && career.lastMatch?.rating !== undefined) ratings.push(career.lastMatch.rating)
      fatigueSamples.push(career.fatigue)

      if (index < 59) {
        career = advanceCareerWeek(career, () => eventId++).career
      }
    }

    const world = career.world!
    const averageGoals = totalMatchGoals / 60
    const report = {
      matches: 60,
      seasons: world.season,
      currentRound: world.currentRound,
      averageGoals: Number(averageGoals.toFixed(3)),
      seasonAverageGoals: seasonGoalTotals.map(value => Number((value / 30).toFixed(3))),
      appearances,
      seasonAppearances,
      careerGoals: career.goals,
      averageRating: Number((ratings.reduce((sum, value) => sum + value, 0) / Math.max(1, ratings.length)).toFixed(2)),
      averageFatigue: Number((fatigueSamples.reduce((sum, value) => sum + value, 0) / fatigueSamples.length).toFixed(1)),
      maxFatigue: Math.max(...fatigueSamples),
      age: career.age,
      ovr: career.ovr,
      leaguePlayedCounts: world.table.map(row => row.played),
    }
    console.info('[TWO-SEASON CAREER REPORT]', JSON.stringify(report, null, 2))

    expect(appearances).toBeGreaterThan(45)
    expect(averageGoals).toBeGreaterThan(1.5)
    expect(averageGoals).toBeLessThan(2.6)
    expect(career.goals).toBeGreaterThan(0)
    expect(career.fatigue).toBeLessThan(100)
    expect(world.season).toBe(2)
    expect(world.currentRound).toBe(31)
    expect(world.table.every(row => row.played === 30)).toBe(true)
    expect(seasonAppearances.every(value => value > 20)).toBe(true)
  }, 120_000)
})
