import type { Position } from '../../domain/player/model'
import type { FormationId } from '../../domain/world/tactics'
import type { ClubPlayer, ClubTeamSelection } from '../../domain/world/model'
import { getBenchDepthImpact, planAutomaticSubstitutions } from '../../game-engine/world/substitutions'
import { getFormation } from '../../game-engine/world/teamSelection'
import { getTeamChemistryImpact } from '../../game-engine/team/teamChemistry'
import type { MatchTimelineEvent, SimulatedMatch } from '../../domain/match/model'
export type { MatchTimelineEvent, SimulatedMatch } from '../../domain/match/model'


export type MatchSimulationInput = {
  week: number
  club: string
  playerName: string
  position: Position
  ovr: number
  form: number
  morale: number
  fatigue: number
  coachTrust: number
  traits: string[]
  squad: string
  skills: Record<string, number>
  competitionRank?: number
  teamChemistry?: number
  opponent?: string
  homeIsPlayer?: boolean
  clubStrength?: number
  opponentStrength?: number
  injuryWeeks?:number
  suspensionMatches?:number
  yellowCards?:number
  selectionRole?:'starter'|'bench'|'reserve'
  formation?:FormationId
  opponentFormation?:FormationId
  teamRoster?:ClubPlayer[]
  teamSelection?:ClubTeamSelection
  opponentRoster?:ClubPlayer[]
  opponentSelection?:ClubTeamSelection
}

const opponentsByTier = [
  ['Академия «Смена»', 'Молодёжка «Север»', 'ФК «Вектор» U-19', 'Академия «Олимп»', 'Молодёжная команда «Вымпел»', 'ФК «Метеор» U-19', 'Академия «Старт»', 'Молодёжка «Зенит-Регион»'],
  ['ФК «Спектр» U-19', 'Академия «Восток»', 'Молодёжка «Горизонт»', 'ФК «Импульс» U-19'],
  ['ФК «Сатурн-2»', 'Резерв «Вектор»', 'ФК «Маяк»', 'Резерв «Олимп»'],
  ['ФК «Северный»', 'ФК «Динамо-Регион»', 'ФК «Торпедо-Волга»', 'ФК «Металлург»']
]
const teammates = ['Артём Соколов', 'Максим Волков', 'Даниил Орлов', 'Егор Миронов', 'Кирилл Фомин']
const opponents = ['Алексей Громов', 'Матвей Крылов', 'Роман Белов', 'Илья Захаров', 'Никита Павлов']
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const randomBetween = (min: number, max: number) => min + Math.random() * (max - min)
const pick = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)]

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

function shuffledIndexes(length: number): number[] {
  return Array.from({ length }, (_, index) => index).sort(() => Math.random() - 0.5)
}

export function simulateMatch(input: MatchSimulationInput): SimulatedMatch {
  const squadTier = input.squad === 'Основной состав' ? 3 : input.squad === 'Резервная команда' ? 2 : input.squad === 'Молодёжная команда' ? 1 : 0
  const opponentPool = opponentsByTier[squadTier]
  const opponent = input.opponent ?? opponentPool[(input.week - 1) % opponentPool.length]
  const homeIsPlayer = input.homeIsPlayer ?? input.week % 2 === 1
  const chemistry = getTeamChemistryImpact(input.teamChemistry ?? 50)
  const teamTactics=getFormation(input.formation)
  const opponentTactics=getFormation(input.opponentFormation)
  const benchDepthImpact=input.teamRoster&&input.teamSelection?getBenchDepthImpact(input.teamRoster,input.teamSelection):0
  const opponentBenchDepthImpact=input.opponentRoster&&input.opponentSelection?getBenchDepthImpact(input.opponentRoster,input.opponentSelection):0
  const playerContribution = (input.ovr - 50) * 0.32 + (input.form - 60) * 0.07 + (input.morale - 60) * 0.035
  const teamStrength = clamp(input.clubStrength ?? (56 + playerContribution + squadTier * 1.5), 48, 95) + (homeIsPlayer ? 2 : 0) + chemistry.teamStrengthDelta
  const opponentStrength = input.opponentStrength ?? Math.round(randomBetween(52 + squadTier * 5, 67 + squadTier * 5))
  const strengthDifference = teamStrength - opponentStrength
  const expectedFor = clamp(1.25 + strengthDifference * 0.045 + chemistry.expectedGoalsDelta + teamTactics.attackModifier*.055 - opponentTactics.defenceModifier*.035 + benchDepthImpact, 0.35, 2.45)
  const expectedAgainst = clamp(1.3 - strengthDifference * 0.035 + opponentTactics.attackModifier*.055 - teamTactics.defenceModifier*.035 + opponentBenchDepthImpact, 0.35, 2.35)
  const teamGoals = poisson(expectedFor)
  const opponentGoals = poisson(expectedAgainst)
  const homeScore = homeIsPlayer ? teamGoals : opponentGoals
  const awayScore = homeIsPlayer ? opponentGoals : teamGoals
  const outcome = teamGoals > opponentGoals ? 'win' : teamGoals < opponentGoals ? 'loss' : 'draw'

  const isGoalkeeper = input.position === 'Вратарь'
  const unavailable=(input.injuryWeeks??0)>0||(input.suspensionMatches??0)>0
  const starterChance = clamp(0.5 + (input.ovr - 55) * 0.02 + (input.form - 60) * 0.004 + (input.coachTrust - 50) * 0.012 + (squadTier === 0 ? -0.06 : squadTier * 0.025) - input.fatigue * 0.003 + chemistry.selectionDelta, 0.12, 0.94)
  const competitionAdjustment = ((input.competitionRank ?? 2) - 2) * -0.035
  const automaticSubstitutions=input.teamRoster&&input.teamSelection?planAutomaticSubstitutions(input.teamRoster,input.teamSelection,teamGoals-opponentGoals):[]
  const careerPlayerId=input.teamRoster?.find(player=>player.isCareerPlayer)?.id
  const plannedEntry=automaticSubstitutions.find(item=>item.playerInId===careerPlayerId)
  const plannedExit=automaticSubstitutions.find(item=>item.playerOutId===careerPlayerId)
  const hasSavedSubstitutionPlan=Boolean(input.teamRoster&&input.teamSelection)
  const played = !unavailable && (input.selectionRole==='starter'?true:input.selectionRole==='bench'?(hasSavedSubstitutionPlan?Boolean(plannedEntry):Math.random()<clamp(0.35+input.coachTrust*.004-input.fatigue*.002,0.2,0.78)):input.selectionRole==='reserve'?false:Math.random()<clamp(starterChance+competitionAdjustment,0.15,0.96))
  const starterRoleChance = clamp(0.18 + input.coachTrust * 0.008 + (input.ovr - 55) * 0.012 - input.fatigue * 0.002, 0.08, 0.92)
  const startsMatch = played && (input.selectionRole==='starter'?true:input.selectionRole==='bench'?false:Math.random()<clamp(starterRoleChance+competitionAdjustment*1.4,0.1,0.95))
  const fatigueMinutesPenalty = Math.min(18, Math.round(input.fatigue * 0.16))
  let minutesPlayed = !played ? 0 : startsMatch ? Math.max(8,(plannedExit?.minute??Math.round(randomBetween(55,90)))-fatigueMinutesPenalty) : Math.max(8,(90-(plannedEntry?.minute??Math.round(randomBetween(52,82))))-fatigueMinutesPenalty)
  const redCard=played&&Math.random()<0.008
  const yellowCard=played&&!redCard&&Math.random()<(input.position.includes('защитник')?0.19:input.position.includes('полузащитник')?0.14:0.08)
  const injury=played&&!redCard&&Math.random()<0.022
  const entryMinute=played&&!startsMatch?(plannedEntry?.minute??Math.max(1,90-minutesPlayed)):0
  const redCardMinute=redCard?Math.round(randomBetween(startsMatch?18:entryMinute+3,startsMatch?78:Math.min(86,entryMinute+20))):0
  const injuryMinute=injury?Math.round(randomBetween(startsMatch?12:entryMinute+2,startsMatch?82:Math.min(88,entryMinute+18))):0
  if(redCard)minutesPlayed=Math.max(1,Math.min(minutesPlayed,startsMatch?redCardMinute:redCardMinute-entryMinute))
  if(injury)minutesPlayed=Math.max(1,Math.min(minutesPlayed,startsMatch?injuryMinute:injuryMinute-entryMinute))
  const injuryWeeks=injury?1+Math.floor(Math.random()*3):Math.max(0,(input.injuryWeeks??0)-1)
  const yellowTotal=(input.yellowCards??0)+(yellowCard?1:0)
  const yellowBan=yellowTotal>=4
  const suspensionMatches=redCard?2:yellowBan?1:Math.max(0,(input.suspensionMatches??0)-(unavailable?1:0))
  const nextYellowCards=redCard||yellowBan?0:yellowTotal
  const timeFactor = minutesPlayed / 90
  const hasTrait = (trait: string) => input.traits.includes(trait)

  let goalShare = isGoalkeeper ? 0.002 : input.position === 'Центральный нападающий' ? 0.28 : input.position.includes('вингер') ? 0.2 : input.position.includes('полузащитник') ? 0.105 : 0.035
  if (hasTrait('Индивидуалист')) goalShare += 0.045
  if (hasTrait('Хладнокровный завершитель')) goalShare += 0.06
  const assistShare = (isGoalkeeper ? 0.025 : input.position.includes('полузащитник') || input.position.includes('вингер') ? 0.18 : 0.095) + chemistry.assistChanceDelta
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
  const fatigueRatingPenalty = input.fatigue * 0.006
  const rating = played
    ? Math.round(clamp(6.15 + resultBoost + playerGoals * 0.9 + playerAssists * 0.58 + skillBoost + (input.form - 60) * 0.012 - fatigueRatingPenalty + chemistry.ratingDelta + randomBetween(-0.55, 0.55), 4.5, 9.8) * 10) / 10
    : null

  const chemistryMoment=chemistry.narrative==='positive'?{minute:Math.round(randomBetween(15,78)),type:'chance' as const,team:'player' as const,title:'Сыгранная комбинация',detail:'Партнёры хорошо поняли движение друг друга и создали опасный момент благодаря взаимопониманию.'}:chemistry.narrative==='negative'?{minute:Math.round(randomBetween(15,78)),type:'chance' as const,team:'player' as const,title:'Сбой взаимодействия',detail:'Игроки не поняли друг друга при розыгрыше. Командной сыгранности не хватило для развития атаки.'}:null
  const drafts: Omit<MatchTimelineEvent, 'id' | 'score'>[] = [
    { minute: 0, type: 'whistle', team: 'neutral', title: 'Стартовый свисток', detail: 'Команды начали матч.' },
    { minute: 45, type: 'whistle', team: 'neutral', title: 'Перерыв', detail: 'Первый тайм завершён.' },
    { minute: 90, type: 'whistle', team: 'neutral', title: 'Финальный свисток', detail: 'Матч завершён.' }
  ]

  const playerEntryMinute = entryMinute
  const playerExitMinute=!played?0:redCard?redCardMinute:injury?injuryMinute:startsMatch?minutesPlayed:Math.min(90,entryMinute+minutesPlayed)
  const playerGoalIndexes = new Set(shuffledIndexes(teamGoals).slice(0, playerGoals))
  const assistIndexes = new Set(shuffledIndexes(teamGoals).filter(index => !playerGoalIndexes.has(index)).slice(0, playerAssists))
  for (let index = 0; index < teamGoals; index++) {
    const scorer = playerGoalIndexes.has(index) ? input.playerName : pick(teammates)
    const assist = assistIndexes.has(index) ? input.playerName : Math.random() < 0.68 ? pick(teammates) : ''
    drafts.push({
      minute: Math.round(randomBetween(playerGoalIndexes.has(index) || assistIndexes.has(index) ? Math.max(4, playerEntryMinute + 1) : 4, playerGoalIndexes.has(index)||assistIndexes.has(index)?Math.max(Math.max(4,playerEntryMinute+1),playerExitMinute):88)),
      type: 'goal',
      team: 'player',
      title: 'ГОЛ! ' + scorer,
      detail: assist ? 'Голевая передача: ' + assist + '.' : 'Атака завершилась точным ударом.'
    })
  }
  if(yellowCard)drafts.push({minute:Math.round(randomBetween(startsMatch?8:playerEntryMinute+1,Math.max(startsMatch?9:playerEntryMinute+2,minutesPlayed))),type:'yellow-card',team:'player',title:'Жёлтая карточка: '+input.playerName,detail:yellowBan?'Четвёртое предупреждение. Игрок пропустит следующий матч.':'Предупреждение за грубое нарушение. До дисквалификации осталось '+(4-nextYellowCards)+' ЖК.'})
  if(redCard)drafts.push({minute:redCardMinute,type:'red-card',team:'player',title:'Удаление: '+input.playerName,detail:'Прямая красная карточка. Игрок пропустит следующие два матча.'})
  if(injury)drafts.push({minute:injuryMinute,type:'injury',team:'player',title:'Травма: '+input.playerName,detail:'Игрок получил повреждение и пропустит '+injuryWeeks+' '+(injuryWeeks===1?'неделю':injuryWeeks<5?'недели':'недель')+'.'})
  if(chemistryMoment)drafts.push(chemistryMoment)
  for (let index = 0; index < opponentGoals; index++) {
    drafts.push({
      minute: Math.round(randomBetween(4, 88)),
      type: 'goal',
      team: 'opponent',
      title: 'Гол соперника: ' + pick(opponents),
      detail: Math.random() < 0.65 ? 'Соперник завершил быструю атаку.' : 'Точный удар после розыгрыша у штрафной.'
    })
  }

  if (played && !startsMatch) {
    drafts.push({ minute: playerEntryMinute, type: 'substitution', team: 'player', title: 'Выход на поле', detail: input.playerName + ' выходит вместо ' + (plannedEntry?.playerOutName??'партнёра по команде') + '.' })
  }
  if (played && startsMatch && plannedExit) {
    drafts.push({ minute: plannedExit.minute, type: 'substitution', team: 'player', title: 'Замена', detail: input.playerName + ' покидает поле. Вместо него выходит ' + plannedExit.playerInName + '.' })
  } else if(played&&startsMatch&&minutesPlayed<90) {
    drafts.push({minute:minutesPlayed,type:'substitution',team:'player',title:'Замена',detail:input.playerName+' покидает поле. Тренер выпускает игрока со скамейки.'})
  }
  for(const substitution of automaticSubstitutions.filter(item=>item.playerInId!==careerPlayerId&&item.playerOutId!==careerPlayerId)){
    drafts.push({minute:substitution.minute,type:'substitution',team:'player',title:'Замена',detail:substitution.playerInName+' выходит вместо '+substitution.playerOutName+'. Причина: '+substitution.reason+'.'})
  }
  for (const team of ['player', 'opponent'] as const) {
    if(team==='opponent'&&Math.random()<0.82){
      drafts.push({minute:Math.round(randomBetween(55,82)),type:'substitution',team,title:'Замена',detail:pick(opponents)+' выходит вместо партнёра по команде.'})
    }
    if (Math.random() < 0.55) {
      drafts.push({
        minute: Math.round(randomBetween(18, 84)),
        type: 'yellow-card',
        team,
        title: 'Жёлтая карточка',
        detail: (team === 'player' ? pick(teammates) : pick(opponents)) + ' наказан за нарушение правил.'
      })
    }
    const saves = Math.floor(randomBetween(1, 4))
    for (let index = 0; index < saves; index++) {
      drafts.push({
        minute: Math.round(randomBetween(8, 87)),
        type: 'save',
        team,
        title: 'Сейв вратаря',
        detail: team === 'player' ? 'Голкипер команды отразил опасный удар.' : 'Вратарь соперника спас команду после удара.'
      })
    }
    if (Math.random() < 0.75) {
      drafts.push({
        minute: Math.round(randomBetween(12, 86)),
        type: 'chance',
        team,
        title: 'Опасный момент',
        detail: team === 'player' ? 'Команда создала момент у чужих ворот, но не попала в створ.' : 'Соперник проверил реакцию нашего голкипера.'
      })
    }
  }

  drafts.sort((a, b) => a.minute - b.minute)
  let playerScore = 0
  let opponentScore = 0
  const timeline: MatchTimelineEvent[] = drafts.map((event, index) => {
    if (event.type === 'goal') {
      if (event.team === 'player') playerScore++
      else opponentScore++
    }
    return {
      ...event,
      id: 'm' + input.week + '-' + index,
      score: event.type === 'goal' ? (homeIsPlayer ? playerScore + ':' + opponentScore : opponentScore + ':' + playerScore) : undefined
    }
  })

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
    playerAssists,
    timeline,
    injuryWeeks,
    suspensionMatches,
    yellowCards:nextYellowCards
  }
}
