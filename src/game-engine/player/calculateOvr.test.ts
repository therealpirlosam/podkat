import { describe, expect, it } from 'vitest'
import { calculateOvr } from './calculateOvr'

describe('calculateOvr', () => {
  it('uses the baseline value for missing skills', () => {
    expect(calculateOvr({}, 'Центральный нападающий')).toBe(53)
  })

  it('weights skills according to the selected position', () => {
    const attackingSkills = { finishing: 90, shooting: 70, tackling: 35, interceptions: 35, positioning: 50, marking: 35, heading: 50, strength: 50, speed: 50, acceleration: 50, dribbling: 50, shotPower: 70, weakFoot: 50, stamina: 50 }
    const defensiveSkills = { ...attackingSkills, finishing: 35, tackling: 90, interceptions: 80, marking: 85 }

    expect(calculateOvr(attackingSkills, 'Центральный нападающий')).toBeGreaterThan(calculateOvr(attackingSkills, 'Центральный защитник'))
    expect(calculateOvr(defensiveSkills, 'Центральный защитник')).toBeGreaterThan(calculateOvr(defensiveSkills, 'Центральный нападающий'))
  })

  it('clamps the result to the supported 40–99 range', () => {
    const elite = Object.fromEntries(['finishing', 'shooting', 'shotPower', 'speed', 'acceleration', 'dribbling', 'heading', 'weakFoot'].map(key => [key, 120]))
    expect(calculateOvr(elite, 'Центральный нападающий')).toBe(99)
    expect(calculateOvr({}, 'Вратарь')).toBe(53)
  })
})
