import type { Career, LifeState } from '../../domain/career/model'

export type CareerNotificationSection = 'overview' | 'training' | 'calendar' | 'press' | 'match' | 'social'

export type CareerNotification = {
  id: string
  section: CareerNotificationSection
  title: string
  description: string
  actionLabel: string
}

type NotificationCareer = Pick<Career, 'week' | 'trained' | 'matchPlayed'> & {
  activeMatchSession?: Pick<NonNullable<Career['activeMatchSession']>, 'status'> & { pendingEpisode?: Pick<NonNullable<NonNullable<Career['activeMatchSession']>['pendingEpisode']>, 'title' | 'minute'> | null } | null
  weeklyTraining: { situation: Pick<NonNullable<Career['weeklyTraining']['situation']>, 'title'> | null }
  lifeState?: {
    pendingEvent: Pick<NonNullable<LifeState['pendingEvent']>, 'title'> | null
    pendingPressEvent: Pick<NonNullable<LifeState['pendingPressEvent']>, 'headline'> | null
    lastPostWeek: number
  }
}

/** Returns only actions that currently need the player's attention. */
export function getCareerNotifications(career: NotificationCareer): CareerNotification[] {
  const notifications: CareerNotification[] = []
  const life = career.lifeState

  if (life?.pendingEvent) {
    notifications.push({
      id: 'life-event',
      section: 'overview',
      title: 'Событие вне поля',
      description: life.pendingEvent.title,
      actionLabel: 'Принять решение',
    })
  }

  if (life && life.lastPostWeek !== career.week) {
    notifications.push({
      id: 'social-post',
      section: 'social',
      title: 'Выбор публикации',
      description: 'На этой неделе доступен новый пост. Выбери, что показать подписчикам, или оставь ленту без публикации.',
      actionLabel: 'Выбрать пост',
    })
  }

  if (life?.pendingPressEvent) {
    notifications.push({
      id: 'press-event',
      section: 'press',
      title: 'Запрос от журналистов',
      description: life.pendingPressEvent.headline,
      actionLabel: 'Ответить прессе',
    })
  }

  if (career.activeMatchSession) {
    const completed = career.activeMatchSession.status === 'completed'
    const episode = career.activeMatchSession.pendingEpisode
    notifications.push({
      id: 'active-match',
      section: 'match',
      title: episode ? 'Твой игровой эпизод' : completed ? 'Матч завершён' : 'Матч продолжается',
      description: episode ? episode.minute + '-я минута. ' + episode.title + '. Выбери действие.' : completed ? 'Нужно сохранить итоговый результат.' : 'Матч сохранён. Можно продолжить с текущей минуты.',
      actionLabel: episode ? 'Принять решение' : completed ? 'Завершить матч' : 'Продолжить матч',
    })
  } else if (career.trained && !career.matchPlayed) {
    notifications.push({
      id: 'match-ready',
      section: 'calendar',
      title: 'Пора выходить на поле',
      description: 'Тренировка завершена. Матч этой недели ещё не сыгран.',
      actionLabel: 'Перейти к матчу',
    })
  } else if (!career.trained && !career.matchPlayed) {
    const situation = career.weeklyTraining.situation
    notifications.push({
      id: 'training-ready',
      section: 'training',
      title: situation ? 'Нужно выбрать подход' : 'Тренировка ждёт тебя',
      description: situation?.title ?? 'Тренерский штаб подготовил программу на эту неделю.',
      actionLabel: situation ? 'Выбрать решение' : 'Открыть тренировку',
    })
  }

  return notifications
}
