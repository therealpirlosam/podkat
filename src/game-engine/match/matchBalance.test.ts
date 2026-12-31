import { describe, expect, it } from 'vitest'
import type { Career } from '../../domain/career/model'
import type { MatchSession } from '../../domain/match/session'
import { createMatchSession } from '../../application/match/createMatchSession'
import { createFootballWorld, getPlayerLeagueFixture } from '../world/rplLeague'
import { attachCareerPlayer } from '../world/rosterEngine'
import { createTeamSelection } from '../world/teamSelection'
import { advanceMatchSegment, resolveMatchEpisode } from './matchEngine'

type BalanceReport = {
  matches: number
  homeWins: number
  draws: number
  awayWins: number
  totalGoals: number
  totalChances: number
  totalYellowCards: number
  totalRedCards: number
  matchesWithInjury: number
  totalSubstitutions: number
  matchesWithTenOrMoreSubs: number
  matchesWithOneOrLessGoals: number
  totalTacticalChanges: number
  totalPlayerEpisodes: number
  totalPlayerGoals: number
  totalPlayerMinutes: number
  totalPlayerRatings: number
  ratedAppearances: number
  scorelines: Record<string, number>
}

function createBalanceFixture(seed: number, world: ReturnType<typeof createFootballWorld>, career: Career): MatchSession {
  const template = getPlayerLeagueFixture(world, career.club)
  if (!template) throw new Error('Balance fixture missing')
  const careerClubId = world.clubs.find(club => (world.rosters[club.id] ?? []).some(player => player.isCareerPlayer))!.id
  const opponents = world.clubs.filter(club => club.id !== careerClubId)
  const opponent = opponents[(seed - 1) % opponents.length]
  const playerIsHome = seed % 2 === 1
  return createMatchSession(career, world, {
    ...template,
    id: 'balance-simulation-' + seed,
    homeClubId: playerIsHome ? careerClubId : opponent.id,
    awayClubId: playerIsHome ? opponent.id : careerClubId,
    played: false,
  })
}

function simulateOne(session: MatchSession): MatchSession {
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
  if (current.status !== 'completed') throw new Error('Match did not complete')
  return current
}

function collectReport(seedCount: number): BalanceReport {
  let world = createFootballWorld('Зенит')
  const base = {
    firstName: 'Алексей', lastName: 'Тестов', nationality: 'Россия', city: 'Санкт-Петербург',
    position: 'Центральный полузащитник', foot: 'Правая', origin: 'Выпускник академии',
    traits: ['Командный игрок', 'Лидер', 'Хладнокровный'] as [string, string, string],
    club: 'Зенит',
    avatar: { hair: 'Короткая', hairColor: 'Тёмный', skin: 'Средний', face: 'Обычное', facialHair: 'Без бороды', body: 'Атлетичное' },
    skills: { speed: 65, passing: 68, shooting: 62, dribbling: 65, defending: 60, physical: 66, shortPassing: 68, longPassing: 66, finishing: 60, tackling: 60, interceptions: 62, positioning: 64, oneOnOne: 40, reflexes: 40, comingOut: 40 },
    skillProgress: {}, fatigue: 0, injuryWeeks: 0, suspensionMatches: 0, yellowCards: 0,
    weeklyTraining: { plan: { week: 1, category: 'Тактика', title: 'Тактика', description: 'План', intensity: 1, targetSkills: [] }, situation: null, completed: true, choiceId: null, outcome: null },
    ratingHistory: [], trainingSituationHistory: [], lifeState: undefined,
    squad: 'Основной состав', week: 1, age: 20,
    stats: { speed: 65, shooting: 62, passing: 68, dribbling: 65, defending: 60, physical: 66, tactical: 64 },
    ovr: 65, potential: 85, form: 70, morale: 70, coachTrust: 75,
    appearances: 0, goals: 0, assists: 0, events: [],
    trained: true, matchPlayed: false, lastMatch: null, competitors: [],
  } as unknown as Career
  world = attachCareerPlayer(world, base.club, {
    firstName: base.firstName, lastName: base.lastName, age: base.age, position: base.position,
    overall: base.ovr, potential: base.potential, form: base.form, fatigue: base.fatigue,
    appearances: base.appearances, goals: base.goals, assists: base.assists, squadLevel: base.squad,
  })
  const club = world.clubs.find(item => item.name === base.club)!
  const roster = world.rosters[club.id]
  const selection = createTeamSelection(roster, world.teamSelections[club.id]?.formation)
  const replaceIndex = selection.startingXI.findIndex(id => roster.find(player => player.id === id)?.position === 'Полузащитник')
  if (replaceIndex < 0) throw new Error('No midfielder to replace in balance lineup')
  selection.startingXI[replaceIndex] = 'career-player-' + club.id
  world = { ...world, teamSelections: { ...world.teamSelections, [club.id]: selection } }

  const report: BalanceReport = {
    matches: 0, homeWins: 0, draws: 0, awayWins: 0, totalGoals: 0,
    totalChances: 0, totalYellowCards: 0, totalRedCards: 0, matchesWithInjury: 0,
    totalSubstitutions: 0, matchesWithTenOrMoreSubs: 0, matchesWithOneOrLessGoals: 0, totalTacticalChanges: 0,
    totalPlayerEpisodes: 0, totalPlayerGoals: 0, totalPlayerMinutes: 0,
    totalPlayerRatings: 0, ratedAppearances: 0, scorelines: {},
  }

  for (let seed = 1; seed <= seedCount; seed++) {
    const session = simulateOne(createBalanceFixture(seed, world, base))
    report.matches++
    if (session.homeScore > session.awayScore) {
      if (session.homeIsPlayer) report.homeWins++; else report.awayWins++
    } else if (session.homeScore < session.awayScore) {
      if (session.homeIsPlayer) report.awayWins++; else report.homeWins++
    } else report.draws++
    report.totalGoals += session.homeScore + session.awayScore
    if (session.homeScore + session.awayScore <= 1) report.matchesWithOneOrLessGoals++
    report.totalChances += session.timeline.filter(event => event.type === 'chance').length
    report.totalYellowCards += session.timeline.filter(event => event.type === 'yellow-card').length
    report.totalRedCards += session.timeline.filter(event => event.type === 'red-card').length
    if (session.timeline.some(event => event.type === 'injury')) report.matchesWithInjury++
    report.totalSubstitutions += session.home.substitutionsUsed + session.away.substitutionsUsed
    if (session.home.substitutionsUsed + session.away.substitutionsUsed >= 10) report.matchesWithTenOrMoreSubs++
    report.totalTacticalChanges += session.timeline.filter(event => event.type === 'tactical-change').length
    report.totalPlayerEpisodes += session.playerEpisodesResolved ?? 0
    const participants = [...session.home.onPitch, ...session.home.bench, ...session.away.onPitch, ...session.away.bench]
    const player = participants.find(item => item.isCareerPlayer)
    report.totalPlayerGoals += player?.goals ?? 0
    report.totalPlayerMinutes += player?.minutesPlayed ?? 0
    if (session.playerRatingSamples > 0) {
      report.totalPlayerRatings += session.playerRatingTotal / session.playerRatingSamples
      report.ratedAppearances++
    }
    const scoreline = session.homeScore + ':' + session.awayScore
    report.scorelines[scoreline] = (report.scorelines[scoreline] ?? 0) + 1
  }
  return report
}

describe('match balance simulation', () => {
  it('runs a deterministic 1000-match sample and reports gameplay distributions', () => {
    const report = collectReport(1000)
    const average = (value: number) => Number((value / report.matches).toFixed(3))
    console.info('[MATCH BALANCE REPORT]', JSON.stringify({
      matches: report.matches,
      results: {
        playerWins: report.homeWins,
        draws: report.draws,
        playerLosses: report.awayWins,
        playerWinRate: average(report.homeWins) * 100,
        drawRate: average(report.draws) * 100,
        playerLossRate: average(report.awayWins) * 100,
      },
      averageGoals: average(report.totalGoals),
      goalsPerChance: Number((report.totalGoals / Math.max(1, report.totalChances)).toFixed(3)),
      matchesWithOneOrLessGoalsRate: Number((report.matchesWithOneOrLessGoals / report.matches * 100).toFixed(1)),
      averageChances: average(report.totalChances),
      averageYellowCards: average(report.totalYellowCards),
      averageRedCards: average(report.totalRedCards),
      injuryMatchRate: Number((report.matchesWithInjury / report.matches * 100).toFixed(1)),
      averageSubstitutions: average(report.totalSubstitutions),
      matchesWithTenOrMoreSubsRate: Number((report.matchesWithTenOrMoreSubs / report.matches * 100).toFixed(1)),
      averageTacticalChanges: average(report.totalTacticalChanges),
      averagePlayerEpisodes: average(report.totalPlayerEpisodes),
      averagePlayerGoals: average(report.totalPlayerGoals),
      averagePlayerMinutes: Number((report.totalPlayerMinutes / report.matches).toFixed(1)),
      averagePlayerRating: Number((report.totalPlayerRatings / Math.max(1, report.ratedAppearances)).toFixed(2)),
      mostCommonScorelines: Object.entries(report.scorelines).sort((a, b) => b[1] - a[1]).slice(0, 8),
    }, null, 2))

    expect(report.matches).toBe(1000)
    expect(report.homeWins + report.draws + report.awayWins).toBe(1000)
    expect(report.totalGoals / report.matches).toBeGreaterThan(1.45)
    expect(report.totalGoals / report.matches).toBeLessThan(1.9)
    expect(report.matchesWithOneOrLessGoals / report.matches).toBeLessThan(0.6)
    expect(report.totalPlayerEpisodes).toBeLessThanOrEqual(2000)
  })

  it('produces the same aggregate report for the same deterministic seed range', () => {
    expect(collectReport(30)).toEqual(collectReport(30))
  })
})
