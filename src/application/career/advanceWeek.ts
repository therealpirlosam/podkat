import type { Career } from '../../domain/career/model'
import { evaluatePromotion } from '../../features/career-progression/progressCareer'
import { createWeeklyTraining } from '../../game-engine/training/trainingEngine'
import { expirePendingLifeEvent } from '../../game-engine/life/lifeEvents'
import { startNextLeagueSeason } from '../../game-engine/world/rplLeague'

export type AdvanceWeekResult = { career:Career; promotion:{from:string;to:string}|null }

/** Applies end-of-week rules, recovery and the next staff training plan. */
export function advanceCareerWeek(career:Career,createEventId:()=>number,options:{skipped?:boolean}={}):AdvanceWeekResult{
 if(!career.matchPlayed&&!options.skipped)throw new Error('Нельзя начать следующую неделю до матча. Используй явный пропуск недели.')
 if(options.skipped&&career.matchPlayed)throw new Error('Нельзя пропустить неделю после уже сыгранного матча.')
 const settledCareer=expirePendingLifeEvent(career)
 const nextWeek=settledCareer.week+1
 const promotion=evaluatePromotion({squad:settledCareer.squad,age:settledCareer.age,ovr:settledCareer.ovr,coachTrust:settledCareer.coachTrust,form:settledCareer.form,appearances:settledCareer.appearances,playedLastMatch:Boolean(settledCareer.matchPlayed&&settledCareer.lastMatch&&settledCareer.lastMatch.week===settledCareer.week&&settledCareer.lastMatch.minutesPlayed>0)})
 const recoveredFatigue=Math.max(0,settledCareer.fatigue-(options.skipped?30:20))
 const world=settledCareer.world?startNextLeagueSeason(settledCareer.world):undefined
 const nextBase={...settledCareer,world,squad:promotion?.to??settledCareer.squad,week:nextWeek,age:16+Math.floor((nextWeek-1)/52),fatigue:recoveredFatigue,trained:false,matchPlayed:false}
 const nextCareer:Career={...nextBase,weeklyTraining:createWeeklyTraining({...nextBase,fatigue:recoveredFatigue})}
 const weekEvent={id:createEventId(),week:nextWeek,title:options.skipped?'Неделя пропущена':'Началась новая неделя',description:options.skipped?'Ты пропустил тренировку и матч. Организм получил дополнительное время на восстановление.':'Тренерский штаб обновил недельный план с учётом твоего состояния.',kind:'career' as const}
 const promotionEvent=promotion?{id:createEventId(),week:career.week,title:'Повышение: '+promotion.to,description:'Тренерский штаб перевёл тебя из команды «'+promotion.from+'» в «'+promotion.to+'». Ты сделал следующий шаг в карьере.',kind:'career' as const}:null
 return {promotion,career:{...nextCareer,events:[...(promotionEvent?[promotionEvent]:[]),weekEvent,...settledCareer.events]}}
}
