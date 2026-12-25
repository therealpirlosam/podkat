import type { Position } from '../../domain/player/model'
import type { PositionCompetitor } from '../../domain/club/model'
export type { PositionCompetitor } from '../../domain/club/model'

const names = ['Артём Соколов','Максим Волков','Даниил Орлов','Егор Миронов','Кирилл Фомин','Илья Захаров','Матвей Крылов','Роман Белов','Никита Павлов','Алексей Громов','Тимур Егоров','Лев Кузнецов']
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function createPositionCompetition(position: Position, playerOvr: number): PositionCompetitor[] {
  const shuffled = [...names].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, 3).map((name, index) => ({
    id: 'rival-' + index,
    name,
    position,
    ovr: clamp(Math.round(playerOvr + (Math.random() * 14 - 5) + (index === 0 ? 2 : 0)), 42, 88),
    form: Math.round(45 + Math.random() * 35)
  }))
}

export function getCompetitionStatus(playerOvr: number, playerForm: number, coachTrust: number, rivals: PositionCompetitor[]) {
  const playerScore = playerOvr * 0.65 + playerForm * 0.25 + coachTrust * 0.1
  const ranked = [
    { id: 'player', name: 'Ты', ovr: playerOvr, form: playerForm, score: playerScore, isPlayer: true },
    ...rivals.map(rival => ({ ...rival, score: rival.ovr * 0.7 + rival.form * 0.3, isPlayer: false }))
  ].sort((a, b) => b.score - a.score)
  return { rank: ranked.findIndex(item => item.isPlayer) + 1, total: ranked.length, ranked }
}
