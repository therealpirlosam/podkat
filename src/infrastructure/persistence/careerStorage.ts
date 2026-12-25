import type { Career, CareerStats } from '../../domain/career/model'
import type { Position } from '../../domain/player/model'
import type { PositionCompetitor } from '../../domain/club/model'
import { FIELD_SKILLS, GOALKEEPER_SKILLS } from '../../features/career-creation/CareerCreator'

export const CAREER_STORAGE_KEY = 'podkat-career-v2'
export const LEGACY_CAREER_STORAGE_KEY = 'podkat-career-v1'
export const CAREER_SCHEMA_VERSION = 2

type LegacyCareer = Partial<Career> & {
  position?: string
  stats?: CareerStats
  skills?: Record<string, number>
}

type MigrationDependencies = {
  calculateOvr: (skills: Record<string, number>, position: Position) => number
  createPositionCompetition: (position: Position, playerOvr: number) => PositionCompetitor[]
}

const defaultAvatar: Career['avatar'] = {
  hair: 'Короткая',
  hairColor: 'Тёмный',
  skin: 'Средний',
  face: 'Обычное',
  facialHair: 'Без бороды',
  body: 'Атлетичное',
}

const validPositions: Position[] = [
  'Вратарь',
  'Центральный защитник',
  'Левый защитник',
  'Правый защитник',
  'Опорный полузащитник',
  'Центральный полузащитник',
  'Атакующий полузащитник',
  'Левый вингер',
  'Правый вингер',
  'Центральный нападающий',
]

const legacyPositionMap: Record<string, Position> = {
  'Нападающий': 'Центральный нападающий',
  'Вингер': 'Правый вингер',
  'Защитник': 'Центральный защитник',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function normalizeLegacyCareer(old: LegacyCareer, deps: MigrationDependencies): Career | null {
  if (!old.firstName || !old.lastName || !old.club) return null

  const position = old.position && validPositions.includes(old.position as Position)
    ? old.position as Position
    : legacyPositionMap[old.position || ''] || 'Центральный нападающий'

  const allSkills = [...FIELD_SKILLS, ...GOALKEEPER_SKILLS]
  const skills: Record<string, number> = {
    ...Object.fromEntries(allSkills.map(([key]) => [key, 40])),
    ...(old.skills || {}),
  }

  if (!old.skills && old.stats) {
    skills.speed = old.stats.speed
    skills.shooting = old.stats.shooting
    skills.shortPassing = old.stats.passing
    skills.dribbling = old.stats.dribbling
    skills.tackling = old.stats.defending
    skills.strength = old.stats.physical
    skills.positioning = old.stats.tactical
  }

  const stats: CareerStats = old.stats || {
    speed: skills.speed,
    shooting: skills.shooting,
    passing: skills.shortPassing,
    dribbling: skills.dribbling,
    defending: skills.tackling,
    physical: skills.strength,
    tactical: skills.positioning,
  }

  const ovr = old.ovr ?? Math.max(50, Math.min(60, deps.calculateOvr(skills, position)))

  return {
    ...old,
    nationality: old.nationality || 'Россия',
    position,
    avatar: old.avatar || defaultAvatar,
    skills,
    stats,
    coachTrust: old.coachTrust ?? (old.squad === 'Молодёжная команда' ? 62 : 58),
    lastMatch: old.lastMatch ? { ...old.lastMatch, timeline: old.lastMatch.timeline || [] } : null,
    competitors: old.competitors || deps.createPositionCompetition(position, ovr),
    ovr,
  } as Career
}

function decodeVersionedSave(value: unknown): Career | null {
  if (!isRecord(value) || value.schemaVersion !== CAREER_SCHEMA_VERSION || !isRecord(value.career)) return null
  const career = value.career as unknown as Career
  if (typeof career.firstName !== 'string' || typeof career.lastName !== 'string' || typeof career.club !== 'string') return null
  return career
}

/** Loads v2 first; if absent, migrates the original unversioned v1 save in memory. */
export function loadCareer(storage: Storage, deps: MigrationDependencies): Career | null {
  let currentRaw: string | null
  try {
    currentRaw = storage.getItem(CAREER_STORAGE_KEY)
  } catch {
    return null
  }

  if (currentRaw) {
    try {
      const current = decodeVersionedSave(JSON.parse(currentRaw) as unknown)
      if (current) return current
    } catch {
      // A damaged current save must not prevent recovery from the retained v1 backup.
    }
  }

  try {
    const legacyRaw = storage.getItem(LEGACY_CAREER_STORAGE_KEY)
    if (!legacyRaw) return null

    const legacy = JSON.parse(legacyRaw) as unknown
    if (!isRecord(legacy)) return null
    return normalizeLegacyCareer(legacy as LegacyCareer, deps)
  } catch {
    return null
  }
}

/** Writes a versioned v2 envelope. The v1 key is retained as a recovery backup. */
export function saveCareer(storage: Storage, career: Career): void {
  storage.setItem(CAREER_STORAGE_KEY, JSON.stringify({
    schemaVersion: CAREER_SCHEMA_VERSION,
    career,
  }))
}

/** Called only after the user explicitly confirms starting a new career. */
export function clearCareer(storage: Storage): void {
  storage.removeItem(CAREER_STORAGE_KEY)
  storage.removeItem(LEGACY_CAREER_STORAGE_KEY)
}
