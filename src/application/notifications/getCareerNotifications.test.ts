import { describe, expect, it } from 'vitest'
import { getCareerNotifications } from './getCareerNotifications'

const base = {
  week: 4,
  trained: false,
  matchPlayed: false,
  activeMatchSession: null,
  weeklyTraining: { situation: null },
}

describe('career attention notifications', () => {
  it('points to the training section when the week is waiting for training', () => {
    expect(getCareerNotifications(base)).toMatchObject([
      { id: 'training-ready', section: 'training', actionLabel: 'Открыть тренировку' },
    ])
  })

  it('explains that a contextual training decision is waiting', () => {
    const career = { ...base, weeklyTraining: { situation: { title: 'Конкурент задаёт темп' } } }
    expect(getCareerNotifications(career)[0]).toMatchObject({
      id: 'training-ready',
      title: 'Нужно выбрать подход',
      description: 'Конкурент задаёт темп',
      actionLabel: 'Выбрать решение',
    })
  })

  it('points to the calendar when training is complete and the match is ready', () => {
    expect(getCareerNotifications({ ...base, trained: true })).toMatchObject([
      { id: 'match-ready', section: 'calendar', actionLabel: 'Перейти к матчу' },
    ])
  })

  it('points to the match screen while a saved match is active', () => {
    expect(getCareerNotifications({
      ...base,
      trained: true,
      activeMatchSession: { status: 'in-progress' },
    })).toMatchObject([
      { id: 'active-match', section: 'match', actionLabel: 'Продолжить матч' },
    ])
  })

  it('shows pending personal and press decisions together', () => {
    const career = {
      ...base,
      lifeState: {
        lastPostWeek: 4,
        pendingEvent: { title: 'Друзья зовут выбраться' },
        pendingPressEvent: { headline: 'После матча о тебе заговорили' },
      },
    }
    expect(getCareerNotifications(career).map(item => item.section)).toEqual(['overview', 'press', 'training'])
  })

  it('shows a social post choice while the current week has no publication', () => {
    const notifications = getCareerNotifications({
      ...base,
      lifeState: { lastPostWeek: 3, pendingEvent: null, pendingPressEvent: null },
    })
    expect(notifications).toContainEqual({
      id: 'social-post',
      section: 'social',
      title: 'Выбор публикации',
      description: 'На этой неделе доступен новый пост. Выбери, что показать подписчикам, или оставь ленту без публикации.',
      actionLabel: 'Выбрать пост',
    })
  })

  it('clears the social notification after a post is published', () => {
    const notifications = getCareerNotifications({
      ...base,
      lifeState: { lastPostWeek: 4, pendingEvent: null, pendingPressEvent: null },
    })
    expect(notifications.some(item => item.section === 'social')).toBe(false)
  })

  it('does not show a stale training action after the match is completed', () => {
    expect(getCareerNotifications({ ...base, trained: true, matchPlayed: true })).toEqual([])
  })
})
