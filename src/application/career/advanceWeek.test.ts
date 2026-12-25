import { describe, expect, it } from 'vitest'
import type { Career } from '../../domain/career/model'
import { advanceCareerWeek } from './advanceWeek'
import { createWeeklyTraining } from '../../game-engine/training/trainingEngine'
import { createDefaultLifeState } from '../../domain/career/lifeState'

const baseCareer = {
  firstName: 'Алексей',
  lastName: 'Тестов',
  nationality: 'Россия',
  city: 'Калуга',
  position: 'Центральный нападающий',
  foot: 'Правая',
  origin: 'Выпускник академии',
  traits: ['Командный игрок', 'Лидер', 'Хладнокровный'],
  club: 'Тестовый клуб',
  avatar: { hair: 'Короткая', hairColor: 'Тёмный', skin: 'Средний', face: 'Обычное', facialHair: 'Без бороды', body: 'Атлетичное' },
  skills: { speed: 60 },
  skillProgress: {},
  fatigue: 0,
  ratingHistory: [{ week: 1, from: null, to: 56, change: 0, reason: 'Стартовый рейтинг' }],
  trainingSituationHistory: [],
  weeklyTraining: createWeeklyTraining({ position: 'Центральный нападающий', week: 1, fatigue: 0 }),
  squad: 'Академия',
  week: 1,
  age: 16,
  stats: { speed: 60, shooting: 60, passing: 60, dribbling: 60, defending: 40, physical: 55, tactical: 55 },
  ovr: 56,
  potential: 80,
  form: 65,
  morale: 70,
  coachTrust: 65,
  appearances: 3,
  goals: 1,
  assists: 0,
  events: [],
  trained: true,
  matchPlayed: true,
  lastMatch: { id: 1, week: 1, opponent: 'Соперник', homeIsPlayer: true, homeScore: 2, awayScore: 1, outcome: 'win', minutesPlayed: 75, rating: 7.5, playerGoals: 1, playerAssists: 0, timeline: [] },
  competitors: [],
} satisfies Career

describe('advanceCareerWeek', () => {
  it('moves to the next week and resets weekly actions', () => {
    const result = advanceCareerWeek({ ...baseCareer, coachTrust: 50 }, () => 101)

    expect(result.career.week).toBe(2)
    expect(result.career.age).toBe(16)
    expect(result.career.trained).toBe(false)
    expect(result.career.matchPlayed).toBe(false)
    expect(result.career.weeklyTraining.plan.week).toBe(2)
    expect(result.career.weeklyTraining.completed).toBe(false)
    expect(result.career.squad).toBe('Академия')
    expect(result.promotion).toBeNull()
    expect(result.career.events[0].title).toBe('Началась новая неделя')
  })

  it('promotes only when all requirements and a current-week appearance are met', () => {
    const result = advanceCareerWeek(baseCareer, (() => {
      let next = 200
      return () => next++
    })())

    expect(result.promotion).toEqual({ from: 'Академия', to: 'Молодёжная команда' })
    expect(result.career.squad).toBe('Молодёжная команда')
    expect(result.career.events[0].title).toBe('Повышение: Молодёжная команда')
    expect(result.career.events[1].title).toBe('Началась новая неделя')
  })

  it('rejects normal progression when the match has not been played', () => {
    expect(() => advanceCareerWeek({ ...baseCareer, matchPlayed: false }, () => 250)).toThrow('Нельзя начать следующую неделю до матча')
  })

  it('records an explicit skipped week without applying a promotion', () => {
    const result = advanceCareerWeek({
      ...baseCareer,
      trained: false,
      matchPlayed: false,
      lastMatch: null,
    }, () => 260, { skipped: true })

    expect(result.career.week).toBe(2)
    expect(result.promotion).toBeNull()
    expect(result.career.events[0].title).toBe('Неделя пропущена')
    expect(result.career.events[0].description).toContain('пропустил тренировку и матч')
  })

  it('recovers fatigue after a match and blocks skipping after the match', () => {
    const result = advanceCareerWeek({ ...baseCareer, fatigue: 45 }, () => 290)
    expect(result.career.fatigue).toBe(25)
    expect(() => advanceCareerWeek(baseCareer, () => 291, { skipped: true })).toThrow('после уже сыгранного матча')
  })

  it('expires an unanswered life event without blocking week progression', () => {
    const lifeState = createDefaultLifeState()
    lifeState.lastEventWeek = 1
    lifeState.pendingEvent = {
      id: 'family-dinner-invite', week: 1, category: 'family', title: 'Дома тебя ждут',
      description: 'Семья зовёт провести вечер вместе.', cooldownWeeks: 5,
      choices: [{ id: 'visit', label: 'Прийти', description: 'Провести время вместе.', effects: { familyBond: 5 } }],
    }
    const result = advanceCareerWeek({ ...baseCareer, lifeState }, () => 350)
    expect(result.career.week).toBe(2)
    expect(result.career.lifeState?.pendingEvent).toBeNull()
    expect(result.career.lifeState?.history[0].choiceLabel).toBe('Решение не принято')
    expect(result.career.lifeState?.familyBond).toBe(65)
  })

  it('does not promote when the player did not appear in the current week', () => {
    const result = advanceCareerWeek({
      ...baseCareer,
      lastMatch: { ...baseCareer.lastMatch!, minutesPlayed: 0 },
    }, () => 300)

    expect(result.promotion).toBeNull()
    expect(result.career.squad).toBe('Академия')
  })
})
