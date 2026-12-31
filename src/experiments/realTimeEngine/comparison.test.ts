import { describe, expect, it } from 'vitest'
import type { Career } from '../../domain/career/model'
import { createMatchSession } from '../../application/match/createMatchSession'
import { createFootballWorld } from '../../game-engine/world/rplLeague'
import { attachCareerPlayer } from '../../game-engine/world/rosterEngine'
import { createTeamSelection } from '../../game-engine/world/teamSelection'
import { advanceMatchSegment, resolveMatchEpisode } from '../../game-engine/match/matchEngine'
import type { MatchSession } from '../../domain/match/session'
import { simulateWithRealTimeEngine } from './prototype'

const SAMPLE_SIZE = 24

function createCareer(): Career {
  return {
    firstName: 'Алексей', lastName: 'Тестов', nationality: 'Россия', city: 'Санкт-Петербург',
    position: 'Центральный полузащитник', foot: 'Правая', origin: 'Выпускник академии',
    traits: ['Командный игрок', 'Лидер', 'Хладнокровный'], club: 'Зенит',
    avatar: { hair: 'Короткая', hairColor: 'Тёмный', skin: 'Средний', face: 'Обычное', facialHair: 'Без бороды', body: 'Атлетичное' },
    skills: { speed: 65, passing: 68, shooting: 62, dribbling: 65, defending: 60, physical: 66, tactical: 64, shortPassing: 68, longPassing: 66, finishing: 60, tackling: 60, interceptions: 62, positioning: 64, oneOnOne: 40, reflexes: 40, comingOut: 40 },
    skillProgress: {}, fatigue: 0, injuryWeeks: 0, suspensionMatches: 0, yellowCards: 0,
    weeklyTraining: { plan: { week: 1, category: 'Тактика', title: 'Тактика', description: 'План', intensity: 1, targetSkills: [] }, situation: null, completed: true, choiceId: null, outcome: null },
    ratingHistory: [], trainingSituationHistory: [], lifeState: undefined,
    squad: 'Основной состав', week: 1, age: 20,
    stats: { speed: 65, shooting: 62, passing: 68, dribbling: 65, defending: 60, physical: 66, tactical: 64 },
    ovr: 65, potential: 85, form: 70, morale: 70, coachTrust: 75,
    appearances: 0, goals: 0, assists: 0, events: [],
    trained: true, matchPlayed: false, lastMatch: null, competitors: [],
  } as unknown as Career
}

function createWorld(career: Career) {
  let world = createFootballWorld(career.club)
  world = attachCareerPlayer(world, career.club, {
    firstName: career.firstName, lastName: career.lastName, age: career.age, position: career.position,
    overall: career.ovr, potential: career.potential, form: career.form, fatigue: career.fatigue,
    appearances: career.appearances, goals: career.goals, assists: career.assists, squadLevel: career.squad,
  })
  const club = world.clubs.find(item => item.name === career.club)!
  const roster = world.rosters[club.id]
  const selection = createTeamSelection(roster, world.teamSelections[club.id]?.formation)
  const midfielder = selection.startingXI.findIndex(id => roster.find(player => player.id === id)?.position === 'Полузащитник')
  if (midfielder < 0) throw new Error('Не найден полузащитник для тестового состава')
  selection.startingXI[midfielder] = 'career-player-' + club.id
  return { ...world, teamSelections: { ...world.teamSelections, [club.id]: selection } }
}

function simulateNative(session: MatchSession): MatchSession {
  let current: MatchSession = { ...session, playerEpisodesResolved: 2 }
  let guard = 0
  while (current.status !== 'completed' && guard++ < 12) {
    if (current.pendingEpisode) {
      const safest = [...current.pendingEpisode.options].sort((a, b) => ({ low: 0, medium: 1, high: 2 }[a.risk] - { low: 0, medium: 1, high: 2 }[b.risk]))[0]
      current = resolveMatchEpisode(current, safest.id)
    } else current = advanceMatchSegment(current)
  }
  if (current.status !== 'completed') throw new Error('Родной движок не завершил тестовый матч')
  return current
}

type Totals = { matches: number; playerWins: number; draws: number; playerLosses: number; goals: number; shotsOrChances: number; substitutions: number; yellowCards: number; redCards: number; injuries: number; tacticalChanges: number }
const emptyTotals = (): Totals => ({ matches: 0, playerWins: 0, draws: 0, playerLosses: 0, goals: 0, shotsOrChances: 0, substitutions: 0, yellowCards: 0, redCards: 0, injuries: 0, tacticalChanges: 0 })
function addOutcome(t: Totals, home: number, away: number, playerHome: boolean) {
  const p = playerHome ? home : away, o = playerHome ? away : home
  if (p > o) t.playerWins++
  else if (p < o) t.playerLosses++
  else t.draws++
  t.goals += home + away
  t.matches++
}

describe('RealTimeEngine comparison against Podkat native match engine', () => {
  it('runs both engines on the same 24 club fixtures and reports comparable distributions', () => {
    const career = createCareer()
    const world = createWorld(career)
    const playerClubId = world.clubs.find(club => club.name === career.club)!.id
    const opponents = world.clubs.filter(club => club.id !== playerClubId)
    const native = emptyTotals(), realtime = emptyTotals()
    let realtimeSeconds = 0, realtimeSnapshots = 0
    let realtimePassCompletion = 0, realtimeFinalThirdRecoveries = 0, realtimeAverageStamina = 0, realtimeShotQuality = 0
    let goalkeeperReflexes = 0, goalkeeperOneOnOnes = 0, goalkeeperPositioning = 0
    const realtimeEventTypes: Record<string, number> = {}

    for (let i = 0; i < SAMPLE_SIZE; i++) {
      const opponent = opponents[i % opponents.length]
      const playerHome = i % 2 === 0
      const fixture = {
        id: 'engine-comparison-' + (i + 1), season: 1, round: i + 1,
        homeClubId: playerHome ? playerClubId : opponent.id,
        awayClubId: playerHome ? opponent.id : playerClubId,
        played: false, homeScore: null, awayScore: null,
      }
      const session = createMatchSession({ ...career, week: i + 1 }, world, fixture)
      const baseline = simulateNative(session)
      addOutcome(native, baseline.homeScore, baseline.awayScore, baseline.homeIsPlayer)
      native.shotsOrChances += baseline.timeline.filter(e => e.type === 'chance').length
      native.substitutions += baseline.home.substitutionsUsed + baseline.away.substitutionsUsed
      native.yellowCards += baseline.timeline.filter(e => e.type === 'yellow-card').length
      native.redCards += baseline.timeline.filter(e => e.type === 'red-card').length
      native.injuries += baseline.timeline.filter(e => e.type === 'injury').length
      native.tacticalChanges += baseline.timeline.filter(e => e.type === 'tactical-change').length

      const result = simulateWithRealTimeEngine(session, 0.25)
      addOutcome(realtime, result.homeScore, result.awayScore, session.homeIsPlayer)
      realtime.shotsOrChances += result.homeStats.shots + result.awayStats.shots
      realtime.substitutions += result.eventSummary.substitution ?? 0
      realtime.yellowCards += result.eventSummary.yellow_card ?? 0
      realtime.redCards += result.eventSummary.red_card ?? 0
      realtime.injuries += result.eventSummary.injury ?? 0
      realtime.tacticalChanges += result.eventSummary.tactical_change ?? 0
      realtimeSeconds += result.durationSeconds
      realtimeSnapshots += result.snapshotCount
      realtimePassCompletion += result.homeStats.passCompletion + result.awayStats.passCompletion
      realtimeFinalThirdRecoveries += result.homeStats.finalThirdRecoveries + result.awayStats.finalThirdRecoveries
      realtimeAverageStamina += result.homeStats.averageStamina + result.awayStats.averageStamina
      realtimeShotQuality += result.averageShotQuality * (result.homeStats.shots + result.awayStats.shots)
      goalkeeperReflexes += result.averageGoalkeeperReflexes
      goalkeeperOneOnOnes += result.averageGoalkeeperOneOnOnes
      goalkeeperPositioning += result.averageGoalkeeperPositioning
      for (const [type, count] of Object.entries(result.eventSummary)) realtimeEventTypes[type] = (realtimeEventTypes[type] ?? 0) + count
    }

    const avg = (n: number, d: number) => Number((n / d).toFixed(2))
    console.info('[ENGINE COMPARISON REPORT]', JSON.stringify({
      sampleSize: SAMPLE_SIZE,
      tickSeconds: 0.25,
      native: { ...native, averageGoals: avg(native.goals, native.matches), averageChances: avg(native.shotsOrChances, native.matches), averageSubs: avg(native.substitutions, native.matches), averageYellow: avg(native.yellowCards, native.matches), averageRed: avg(native.redCards, native.matches), injuriesPerMatch: avg(native.injuries, native.matches), tacticalChangesPerMatch: avg(native.tacticalChanges, native.matches) },
      realTime: { ...realtime, averageGoals: avg(realtime.goals, realtime.matches), averageShots: avg(realtime.shotsOrChances, realtime.matches), averageSubs: avg(realtime.substitutions, realtime.matches), averageYellow: avg(realtime.yellowCards, realtime.matches), averageRed: avg(realtime.redCards, realtime.matches), injuriesPerMatch: avg(realtime.injuries, realtime.matches), tacticalChangesPerMatch: avg(realtime.tacticalChanges, realtime.matches), averageSnapshots: avg(realtimeSnapshots, realtime.matches), averagePassCompletion: avg(realtimePassCompletion, realtime.matches * 2), averageFinalThirdRecoveries: avg(realtimeFinalThirdRecoveries, realtime.matches), averageStamina: avg(realtimeAverageStamina, realtime.matches * 2), averageShotQuality: avg(realtimeShotQuality, realtime.shotsOrChances), averageGoalkeeperReflexes: avg(goalkeeperReflexes, realtime.matches), averageGoalkeeperOneOnOnes: avg(goalkeeperOneOnOnes, realtime.matches), averageGoalkeeperPositioning: avg(goalkeeperPositioning, realtime.matches), shotAccuracy: avg((realtimeEventTypes.goal ?? 0) + (realtimeEventTypes.save ?? 0), realtime.shotsOrChances), goalConversion: avg(realtime.goals, realtime.shotsOrChances), totalSimulationSeconds: Number(realtimeSeconds.toFixed(2)), eventTypes: realtimeEventTypes },
    }, null, 2))

    expect(native.matches).toBe(SAMPLE_SIZE)
    expect(realtime.matches).toBe(SAMPLE_SIZE)
    expect(native.playerWins + native.draws + native.playerLosses).toBe(SAMPLE_SIZE)
    expect(realtime.playerWins + realtime.draws + realtime.playerLosses).toBe(SAMPLE_SIZE)
    expect(native.goals).toBeGreaterThanOrEqual(0)
    expect(realtime.goals).toBeGreaterThanOrEqual(0)
    expect(realtimeSnapshots).toBeGreaterThan(SAMPLE_SIZE * 100)
    expect(realtimeSeconds).toBeGreaterThan(0)
  }, 120_000)
})
