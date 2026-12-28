import { describe, expect, it } from 'vitest'
import { canAdvanceWeek, canPlayMatch, canSkipWeek, canTrain } from './weekActions'

describe('weekly action rules', () => {
  it('allows one training session at the start of the week', () => {
    expect(canTrain({ trained: false, matchPlayed: false })).toBe(true)
    expect(canTrain({ trained: true, matchPlayed: false })).toBe(false)
    expect(canTrain({ trained: false, matchPlayed: true })).toBe(false)
  })

  it('requires training before the match and prevents a second match', () => {
    expect(canPlayMatch({ trained: false, matchPlayed: false })).toBe(false)
    expect(canPlayMatch({ trained: true, matchPlayed: false })).toBe(true)
    expect(canPlayMatch({ trained: true, matchPlayed: true })).toBe(false)
  })

  it('locks training, match start and skipping while a saved match is active', () => {
    const active = { trained: true, matchPlayed: false, activeMatchSession: {} as never }
    expect(canTrain(active)).toBe(false)
    expect(canPlayMatch(active)).toBe(false)
    expect(canSkipWeek(active)).toBe(false)
    expect(canAdvanceWeek(active)).toBe(false)
  })

  it('locks normal week progression until the match is completed', () => {
    expect(canAdvanceWeek({ trained: false, matchPlayed: false })).toBe(false)
    expect(canAdvanceWeek({ trained: true, matchPlayed: false })).toBe(false)
    expect(canAdvanceWeek({ trained: true, matchPlayed: true })).toBe(true)
  })

  it('allows skipping only as a separate action before the match', () => {
    expect(canSkipWeek({ trained: false, matchPlayed: false })).toBe(true)
    expect(canSkipWeek({ trained: true, matchPlayed: false })).toBe(true)
    expect(canSkipWeek({ trained: true, matchPlayed: true })).toBe(false)
  })
})
