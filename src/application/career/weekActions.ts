import type { Career } from '../../domain/career/model'

type WeekState = Pick<Career, 'trained' | 'matchPlayed' | 'activeMatchSession'>

/** A player can complete at most one training session in a week, before the match. */
export function canTrain(career: WeekState): boolean {
  return !career.trained && !career.matchPlayed && !career.activeMatchSession
}

/** The match is available only after training and can be played once. */
export function canPlayMatch(career: WeekState): boolean {
  return career.trained && !career.matchPlayed && !career.activeMatchSession
}

/** Normal week progression is unlocked only after the weekly match is completed. */
export function canAdvanceWeek(career: WeekState): boolean {
  return career.matchPlayed
}

/** Skipping is a separate, explicit action and is unavailable after the match. */
export function canSkipWeek(career: WeekState): boolean {
  return !career.matchPlayed && !career.activeMatchSession
}
