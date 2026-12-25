import type { Position } from '../../domain/player/model'
import { GOALKEEPER_SKILLS } from '../../data/playerSkills'

const OVR_SKILLS: Record<string, string[]> = {
  'Опорный полузащитник': ['tackling', 'interceptions', 'positioning', 'shortPassing', 'stamina', 'strength', 'marking', 'speed'],
  'Центральный нападающий': ['finishing', 'shooting', 'shotPower', 'speed', 'acceleration', 'dribbling', 'heading', 'weakFoot'],
}

function skillsForPosition(position: Position | ''): string[] {
  if (position === 'Вратарь') return GOALKEEPER_SKILLS.map(([key]) => key)
  if (OVR_SKILLS[position]) return OVR_SKILLS[position]
  if (position.includes('защитник')) return ['tackling', 'interceptions', 'positioning', 'marking', 'heading', 'strength', 'speed', 'stamina']
  if (position.includes('полузащитник')) return ['shortPassing', 'longPassing', 'dribbling', 'positioning', 'stamina', 'agility', 'tackling', 'speed']
  return ['speed', 'acceleration', 'dribbling', 'crossing', 'finishing', 'shortPassing', 'agility', 'weakFoot']
}

/** Position-weighted overall rating used by player creation and career progression. */
export function calculateOvr(skills: Record<string, number>, position: Position | ''): number {
  const keys = skillsForPosition(position)
  const average = keys.reduce((sum, key) => sum + (skills[key] || 40), 0) / keys.length
  const raw = average <= 55 ? 50 + (average - 35) * 0.5 : 60 + (average - 55) * 0.975
  return Math.max(40, Math.min(99, Math.round(raw)))
}
