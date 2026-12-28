import type { Career, EventItem } from '../../domain/career/model'
import type { SimulatedMatch } from '../../domain/match/model'
import { createFootballWorld, simulateLeagueRound } from '../../game-engine/world/rplLeague'
import { syncCareerPlayer } from '../../game-engine/world/rosterEngine'
import { updateFanProfileAfterMatch } from '../../game-engine/fans/fanProgression'
import { createMatchNews } from '../../game-engine/media/newsFeed'
import { maybeCreateLifeEvent } from '../../game-engine/life/lifeEvents'
import { maybeCreatePressEvent } from '../../game-engine/media/pressOffice'

export type MatchFinalizationResult =
  | { status: 'not-ready' }
  | { status: 'already-finalized' }
  | { status: 'finalized'; career: Career; notice: string; tab: 'press' | 'overview' | 'club' | 'calendar' }

/**
 * Converts a completed, persisted MatchSession into career/world consequences.
 * The career-level matchPlayed flag and cleared active session make finalization idempotent.
 */
export function finalizeCompletedMatch(career: Career): MatchFinalizationResult {
  if (career.matchPlayed) return { status: 'already-finalized' }
  const session = career.activeMatchSession
  if (!session || session.status !== 'completed') return { status: 'not-ready' }

  const participants = [...session.home.onPitch, ...session.home.bench, ...session.away.onPitch, ...session.away.bench]
  const player = participants.find(item => item.id === session.careerPlayerId)
  const minutesPlayed = player?.minutesPlayed ?? 0
  const played = minutesPlayed > 0
  const playerScore = session.homeIsPlayer ? session.homeScore : session.awayScore
  const opponentScore = session.homeIsPlayer ? session.awayScore : session.homeScore
  const outcome: SimulatedMatch['outcome'] = playerScore > opponentScore ? 'win' : playerScore < opponentScore ? 'loss' : 'draw'
  const rating = played && session.playerRatingSamples > 0
    ? Math.round(session.playerRatingTotal / session.playerRatingSamples * 10) / 10
    : null
  const careerRedCard = session.timeline.find(item => item.type === 'red-card' && item.team === 'player')
  const directRed = Boolean(careerRedCard?.detail.includes('прямую красную'))
  const accumulatedYellowBan = !careerRedCard && (player?.yellowCards ?? career.yellowCards ?? 0) >= 4
  const nextSuspensionMatches = careerRedCard
    ? (directRed ? 2 : 1)
    : accumulatedYellowBan ? 1 : Math.max(0, (career.suspensionMatches ?? 0) - 1)
  const nextYellowCards = careerRedCard || accumulatedYellowBan ? 0 : player?.yellowCards ?? career.yellowCards ?? 0
  const newInjuryWeeks = (career.injuryWeeks ?? 0) > 0
    ? Math.max(0, (career.injuryWeeks ?? 0) - 1)
    : player?.injured ? player.injuryWeeks ?? 1 : 0
  const newInjury = Boolean((career.injuryWeeks ?? 0) === 0 && player?.injured && (player.injuryWeeks ?? 0) > 0)

  const result: SimulatedMatch = {
    id: session.randomSeed,
    week: career.week,
    opponent: session.homeIsPlayer ? session.away.clubName : session.home.clubName,
    homeIsPlayer: session.homeIsPlayer,
    homeScore: session.homeScore,
    awayScore: session.awayScore,
    outcome,
    minutesPlayed,
    rating,
    playerGoals: player?.goals ?? 0,
    playerAssists: player?.assists ?? 0,
    timeline: session.timeline,
    injuryWeeks: newInjuryWeeks,
    suspensionMatches: nextSuspensionMatches,
    yellowCards: nextYellowCards,
  }

  const resultText = outcome === 'win' ? 'Победа' : outcome === 'draw' ? 'Ничья' : 'Поражение'
  let personalText = 'Тренерский штаб не включил тебя в состав на этот матч.'
  if (played) personalText = 'На поле: ' + minutesPlayed + ' мин. Оценка: ' + rating!.toFixed(1) + '.' +
    (result.playerGoals ? ' Голы: ' + result.playerGoals + '.' : '') +
    (result.playerAssists ? ' Передачи: ' + result.playerAssists + '.' : '')
  else if ((career.injuryWeeks ?? 0) > 0) personalText = 'Матч пропущен из-за травмы. До возвращения: ' + (career.injuryWeeks ?? 0) + ' нед.'
  else if ((career.suspensionMatches ?? 0) > 0) personalText = 'Матч пропущен из-за дисквалификации. Осталось матчей: ' + (career.suspensionMatches ?? 0) + '.'
  if (newInjury) personalText += ' Получена травма: пропуск матчей примерно на ' + newInjuryWeeks +
    (newInjuryWeeks === 1 ? ' неделю.' : newInjuryWeeks < 5 ? ' недели.' : ' недель.')
  if (careerRedCard) personalText += ' Удаление: дисквалификация на ' + nextSuspensionMatches + (nextSuspensionMatches === 1 ? ' матч.' : ' матча.')
  else if (accumulatedYellowBan) personalText += ' Накоплено предупреждений: назначена дисквалификация на один матч.'

  const trustChange = !played ? -2 : rating! >= 8 ? 4 : rating! >= 7 ? 2 : rating! >= 6 ? 0 : -2
  const resultTrustChange = trustChange + (outcome === 'win' ? 1 : outcome === 'loss' ? -1 : 0)
  const updatedTrust = Math.max(15, Math.min(95, career.coachTrust + resultTrustChange))
  // Match-session seed makes the event ID stable if the same persisted session is processed again.
  const event: EventItem = {
    id: Math.abs(session.randomSeed) * 100 + session.week,
    week: career.week,
    title: 'Матч: ' + resultText + ' ' + result.homeScore + ':' + result.awayScore,
    description: result.opponent + '. ' + personalText + ' Доверие тренера: ' + (resultTrustChange > 0 ? '+' : '') + resultTrustChange + '.',
    kind: 'match',
  }
  const formChange = !played ? -1 : rating! >= 7.5 ? 5 : rating! >= 6.5 ? 2 : -3
  const moraleChange = outcome === 'win' ? 3 : outcome === 'draw' ? 1 : -2
  const updatedCareer: Career = {
    ...career,
    world: simulateLeagueRound(career.world ?? createFootballWorld(career.club), career.club, result),
    lastMatch: result,
    activeMatchSession: null,
    coachTrust: updatedTrust,
    injuryWeeks: newInjuryWeeks,
    suspensionMatches: nextSuspensionMatches,
    yellowCards: nextYellowCards,
    appearances: career.appearances + (played ? 1 : 0),
    goals: career.goals + result.playerGoals,
    assists: career.assists + result.playerAssists,
    form: Math.min(100, Math.max(25, career.form + formChange)),
    fatigue: Math.min(100, Math.max(career.fatigue + (played ? Math.round(minutesPlayed * 0.18) : 3), 100 - (player?.fitness ?? 100))),
    morale: Math.min(100, Math.max(20, career.morale + moraleChange)),
    matchPlayed: true,
    events: [event, ...career.events],
  }
  const syncedCareer: Career = {
    ...updatedCareer,
    world: syncCareerPlayer(updatedCareer.world!, updatedCareer.club, {
      firstName: updatedCareer.firstName,
      lastName: updatedCareer.lastName,
      age: updatedCareer.age,
      position: updatedCareer.position,
      overall: updatedCareer.ovr,
      potential: updatedCareer.potential,
      form: updatedCareer.form,
      fatigue: updatedCareer.fatigue,
      injuryWeeks: updatedCareer.injuryWeeks ?? 0,
      suspensionMatches: updatedCareer.suspensionMatches ?? 0,
      yellowCards: updatedCareer.yellowCards ?? 0,
      appearances: updatedCareer.appearances,
      goals: updatedCareer.goals,
      assists: updatedCareer.assists,
      squadLevel: updatedCareer.squad,
    }),
  }
  const fanUpdatedCareer = updateFanProfileAfterMatch(syncedCareer, result)
  const newsUpdatedCareer = createMatchNews(fanUpdatedCareer, result)
  const withLifeEvent = maybeCreateLifeEvent(newsUpdatedCareer)
  const withPressEvent = maybeCreatePressEvent(withLifeEvent)

  const notice = withPressEvent.lifeState?.pendingPressEvent
    ? 'После матча журналисты хотят задать тебе вопрос.'
    : withLifeEvent.lifeState?.pendingEvent
      ? 'Матч завершён. После игры появилась ситуация вне поля.'
      : newInjury
        ? 'Ты получил травму. Срок восстановления: ' + newInjuryWeeks + (newInjuryWeeks === 1 ? ' неделя.' : ' недели.')
        : careerRedCard
          ? 'Ты удалён. Следующий матч придётся пропустить.'
          : accumulatedYellowBan
            ? 'Накоплено четыре предупреждения. Назначена дисквалификация на один матч.'
            : 'Матч завершён. Результат и статистика сохранены в карьере.'
  const tab = withPressEvent.lifeState?.pendingPressEvent
    ? 'press'
    : withLifeEvent.lifeState?.pendingEvent
      ? 'overview'
      : newInjury || careerRedCard || accumulatedYellowBan ? 'club' : 'calendar'

  return { status: 'finalized', career: withPressEvent, notice, tab }
}
