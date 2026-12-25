import type { Career } from '../../domain/career/model'
import { evaluatePromotion } from '../../features/career-progression/progressCareer'

export type AdvanceWeekResult = {
  career: Career
  promotion: { from: string; to: string } | null
}

/** Applies the existing end-of-week rules without depending on React or browser state. */
export function advanceCareerWeek(career: Career, createEventId: () => number, options: { skipped?: boolean } = {}): AdvanceWeekResult {
  if (!career.matchPlayed && !options.skipped) {
    throw new Error('Нельзя начать следующую неделю до матча. Используй явный пропуск недели.')
  }
  const nextWeek = career.week + 1
  const promotion = evaluatePromotion({
    squad: career.squad,
    age: career.age,
    ovr: career.ovr,
    coachTrust: career.coachTrust,
    form: career.form,
    appearances: career.appearances,
    playedLastMatch: Boolean(
      career.matchPlayed &&
      career.lastMatch &&
      career.lastMatch.week === career.week &&
      career.lastMatch.minutesPlayed > 0
    ),
  })

  const weekEvent = {
    id: createEventId(),
    week: nextWeek,
    title: options.skipped ? 'Неделя пропущена' : 'Началась новая неделя',
    description: options.skipped ? 'Ты пропустил тренировку и матч на этой неделе.' : 'Тренерский штаб обновил недельный план.',
    kind: 'career' as const,
  }
  const promotionEvent = promotion ? {
    id: createEventId(),
    week: career.week,
    title: 'Повышение: ' + promotion.to,
    description: 'Тренерский штаб перевёл тебя из команды «' + promotion.from + '» в «' + promotion.to + '». Ты сделал следующий шаг в карьере.',
    kind: 'career' as const,
  } : null

  return {
    promotion,
    career: {
      ...career,
      squad: promotion?.to ?? career.squad,
      week: nextWeek,
      age: 16 + Math.floor((nextWeek - 1) / 52),
      trained: false,
      matchPlayed: false,
      events: [...(promotionEvent ? [promotionEvent] : []), weekEvent, ...career.events],
    },
  }
}
