export type SquadStage = 'Академия' | 'Молодёжная команда' | 'Резервная команда' | 'Основной состав'

export type PromotionInput = {
  squad: string
  age: number
  ovr: number
  coachTrust: number
  form: number
  appearances: number
  playedLastMatch: boolean
}

export type PromotionProgress = {
  currentStage: SquadStage
  nextStage: SquadStage | null
  requirements: { label: string; current: number; target: number; met: boolean }[]
  ready: boolean
  playedLastMatch: boolean
}

const stages: SquadStage[] = ['Академия', 'Молодёжная команда', 'Резервная команда', 'Основной состав']

export function squadStageIndex(squad: string): number {
  if (squad === 'Основной состав') return 3
  if (squad === 'Резервная команда') return 2
  if (squad === 'Молодёжная команда') return 1
  return 0
}

export function getPromotionProgress(input: PromotionInput): PromotionProgress {
  const index = squadStageIndex(input.squad)
  const currentStage = stages[index]
  const nextStage = stages[index + 1] ?? null
  if (!nextStage) return { currentStage, nextStage: null, requirements: [], ready: false, playedLastMatch: input.playedLastMatch }

  const thresholds = [
    { age: 16, ovr: 55, trust: 62, appearances: 3, form: 55 },
    { age: 17, ovr: 62, trust: 70, appearances: 12, form: 60 },
    { age: 18, ovr: 70, trust: 82, appearances: 25, form: 65 }
  ][index]

  const requirements = [
    { label: 'Возраст', current: input.age, target: thresholds.age },
    { label: 'Общий рейтинг', current: input.ovr, target: thresholds.ovr },
    { label: 'Доверие тренера', current: input.coachTrust, target: thresholds.trust },
    { label: 'Матчи за карьеру', current: input.appearances, target: thresholds.appearances },
    { label: 'Форма', current: input.form, target: thresholds.form }
  ].map(item => ({ ...item, met: item.current >= item.target }))

  const ready = requirements.every(item => item.met) && input.playedLastMatch
  return { currentStage, nextStage, requirements, ready, playedLastMatch: input.playedLastMatch }
}

export function evaluatePromotion(input: PromotionInput): { from: SquadStage; to: SquadStage } | null {
  const progress = getPromotionProgress(input)
  if (!progress.ready || !progress.nextStage) return null
  return { from: progress.currentStage, to: progress.nextStage }
}
