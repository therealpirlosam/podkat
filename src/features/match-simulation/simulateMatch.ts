export type SimulatedMatch = {
  id: number
  week: number
  opponent: string
  homeIsPlayer: boolean
  homeScore: number
  awayScore: number
  outcome: 'win' | 'draw' | 'loss'
  minutesPlayed: number
  rating: number | null
  playerGoals: number
  playerAssists: number
}

export type MatchSimulationInput = {
  week: number
  club: string
  position: string
  ovr: number
  form: number
  morale: number
  traits: string[]
  squad: string
  skills: Record<string, number>
}

const youthOpponents = [
  'Академия «Смена»',
  'Молодёжка «Север»',
  'ФК «Вектор» U-19',
  'Академия «Олимп»',
  'Молодёжная команда «Вымпел»',
  'ФК «Метеор» U-19',
  'Академия «Старт»',
  'Молодёжка «Зенит-Регион»'
]

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const randomBetween = (min: number, max: number) => min + Math.random() * (max - min)

function poisson(lambda: number): number {
  const limit = Math.exp(-lambda)
  let product = 1
  let count = 0
  do {
    count++
    product *= Math.random()
  } while (product > limit && count < 8)
  return count - 1
}

function countPersonalGoals(teamGoals: number, chance: number): number {
  let goals = 0
  for (let i = 0; i < teamGoals; i++) if (Math.random() < chance) goals++
  return goals
}

export function simulateMatch(input: MatchSimulationInput): SimulatedMatch {
  const opponent = youthOpponents[(input.week - 1) % youthOpponents.length]
  const opponentStrength = Math.round(randomBetween(52, 67))
  const playerContribution = (input.ovr - 50) * 0.32 + (input.form - 60) * 0.07 + (input.morale - 60) * 0.035
  const teamStrength = clamp(56 + playerContribution + (input.squad === 'Молодёжная команда' ? 1.5 : 0), 48, 72)
  const strengthDifference = teamStrength - opponentStrength
  const expectedFor = clamp(1.25 + strengthDifference * 0.045, 0.35, 2.45)
  const expectedAgainst = clamp(1.3 - strengthDifference * 0.035, 0.35, 2.35)
  const teamGoals = poisson(expectedFor)
  const opponentGoals = poisson(expectedAgainst)
  const homeIsPlayer = input.week % 2 === 1
  const homeScore = homeIsPlayer ? teamGoals : opponentGoals
  const awayScore = homeIsPlayer ? opponentGoals : teamGoals
  const outcome = teamGoals > opponentGoals ? 'win' : teamGoals < opponentGoals ? 'loss' : 'draw'

  const isGoalkeeper = input.position === 'Вратарь'
  const starterChance = clamp(0.68 + (input.ovr - 55) * 0.025 + (input.form - 60) * 0.004 + (input.squad === 'Академия' ? -0.08 : 0.05), 0.28, 0.96)
  const played = Math.random() < starterChance
  const minutesPlayed = played ? Math.round(randomBetween(28, 90)) : 0
  const timeFactor = minutesPlayed / 90
  const hasTrait = (trait: string) => input.traits.includes(trait)

  let goalShare = isGoalkeeper ? 0.002 : input.position === 'Центральный нападающий' ? 0.28 : input.position.includes('вингер') ? 0.2 : input.position.includes('полузащитник') ? 0.105 : 0.035
  if (hasTrait('Индивидуалист')) goalShare += 0.045
  if (hasTrait('Хладнокровный завершитель')) goalShare += 0.06
  const assistShare = isGoalkeeper ? 0.025 : input.position.includes('полузащитник') || input.position.includes('вингер') ? 0.18 : 0.095
  const playerGoals = played ? countPersonalGoals(teamGoals, clamp(goalShare * timeFactor, 0, 0.55)) : 0
  const remainingTeamGoals = Math.max(0, teamGoals - playerGoals)
  const playerAssists = played ? countPersonalGoals(remainingTeamGoals, clamp(assistShare * timeFactor + (hasTrait('Командный игрок') ? 0.06 : 0), 0, 0.4)) : 0

  const resultBoost = outcome === 'win' ? 0.35 : outcome === 'draw' ? 0.05 : -0.3
  const keySkill = isGoalkeeper
    ? input.skills.reflexes || 40
    : input.position === 'Центральный нападающий'
      ? input.skills.finishing || input.skills.shooting || 40
      : input.position.includes('защитник')
        ? input.skills.tackling || 40
        : input.skills.shortPassing || 40
  const skillBoost = (keySkill - 50) * 0.012
  const rating = played
    ? Math.round(clamp(6.15 + resultBoost + playerGoals * 0.9 + playerAssists * 0.58 + skillBoost + (input.form - 60) * 0.012 + randomBetween(-0.55, 0.55), 4.5, 9.8) * 10) / 10
    : null

  return {
    id: Date.now() + Math.floor(Math.random() * 999),
    week: input.week,
    opponent,
    homeIsPlayer,
    homeScore,
    awayScore,
    outcome,
    minutesPlayed,
    rating,
    playerGoals,
    playerAssists
  }
}
