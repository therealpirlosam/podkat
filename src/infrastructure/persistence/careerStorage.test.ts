import { describe, expect, it } from 'vitest'
import type { Career } from '../../domain/career/model'
import {
  CAREER_SCHEMA_VERSION,
  CAREER_STORAGE_KEY,
  LEGACY_CAREER_STORAGE_KEY,
  loadCareer,
  saveCareer,
} from './careerStorage'
import { calculateOvr } from '../../features/career-creation/CareerCreator'
import { createPositionCompetition } from '../../features/squad-competition/competition'

function createMemoryStorage(): Storage {
  const values = new Map<string, string>()
  return {
    get length() { return values.size },
    clear: () => values.clear(),
    getItem: (key: string) => values.get(key) ?? null,
    key: (index: number) => [...values.keys()][index] ?? null,
    removeItem: (key: string) => { values.delete(key) },
    setItem: (key: string, value: string) => { values.set(key, String(value)) },
  } as Storage
}

const dependencies = { calculateOvr, createPositionCompetition }

const legacySave = {
  firstName: 'Алексей',
  lastName: 'Тестов',
  nationality: 'Россия',
  city: 'Калуга',
  position: 'Нападающий',
  foot: 'Правая',
  origin: 'Выпускник академии',
  traits: ['Командный игрок', 'Лидер', 'Хладнокровный'],
  club: 'Тестовый клуб',
  squad: 'Молодёжная команда',
  week: 7,
  age: 16,
  stats: { speed: 61, shooting: 64, passing: 58, dribbling: 60, defending: 42, physical: 55, tactical: 57 },
  ovr: 58,
  potential: 83,
  form: 68,
  morale: 72,
  appearances: 3,
  goals: 1,
  assists: 2,
  events: [],
  trained: false,
  matchPlayed: false,
}

describe('career save migration', () => {
  it('migrates the original unversioned v1 save without losing career progress', () => {
    const storage = createMemoryStorage()
    storage.setItem(LEGACY_CAREER_STORAGE_KEY, JSON.stringify(legacySave))

    const career = loadCareer(storage, dependencies)

    expect(career).not.toBeNull()
    expect(career?.firstName).toBe('Алексей')
    expect(career?.position).toBe('Центральный нападающий')
    expect(career?.coachTrust).toBe(62)
    expect(career?.appearances).toBe(3)
    expect(career?.goals).toBe(1)
    expect(career?.skills.speed).toBe(61)
    expect(career?.avatar.face).toBe('Обычное')
    expect(career?.competitors).toHaveLength(3)
  })

  it('writes and reads a versioned v2 envelope while retaining the v1 backup', () => {
    const storage = createMemoryStorage()
    storage.setItem(LEGACY_CAREER_STORAGE_KEY, JSON.stringify(legacySave))
    const migrated = loadCareer(storage, dependencies)

    expect(migrated).not.toBeNull()
    saveCareer(storage, migrated as Career)

    const envelope = JSON.parse(storage.getItem(CAREER_STORAGE_KEY) || '{}') as {
      schemaVersion: number
      career: Career
    }

    expect(envelope.schemaVersion).toBe(CAREER_SCHEMA_VERSION)
    expect(envelope.career.firstName).toBe('Алексей')
    expect(storage.getItem(LEGACY_CAREER_STORAGE_KEY)).not.toBeNull()
    expect(loadCareer(storage, dependencies)?.lastName).toBe('Тестов')
  })

  it('prefers the current v2 save over the legacy backup', () => {
    const storage = createMemoryStorage()
    storage.setItem(LEGACY_CAREER_STORAGE_KEY, JSON.stringify(legacySave))
    storage.setItem(CAREER_STORAGE_KEY, JSON.stringify({
      schemaVersion: CAREER_SCHEMA_VERSION,
      career: { ...legacySave, firstName: 'Новое имя' },
    }))

    expect(loadCareer(storage, dependencies)?.firstName).toBe('Новое имя')
  })

  it('falls back to the legacy backup when the v2 envelope is damaged', () => {
    const storage = createMemoryStorage()
    storage.setItem(LEGACY_CAREER_STORAGE_KEY, JSON.stringify(legacySave))
    storage.setItem(CAREER_STORAGE_KEY, '{broken json')

    expect(loadCareer(storage, dependencies)?.firstName).toBe('Алексей')
  })
})
