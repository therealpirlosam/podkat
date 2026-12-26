import type { Career, LifeState } from '../../domain/career/model'
import type { SimulatedMatch } from '../../domain/match/model'
import { createDefaultLifeState } from '../../domain/career/lifeState'

const clamp=(value:number,min=0,max=100)=>Math.max(min,Math.min(max,value))

export type FanMatchImpact={popularityChange:number;supportChange:number;reason:string}

/** Fame grows slowly from visible match contributions; support reacts to performances and results. */
export function getFanMatchImpact(career:Career,result:SimulatedMatch):FanMatchImpact{
 if(result.minutesPlayed<=0)return {popularityChange:0,supportChange:0,reason:'Игрок не выходил на поле.'}
 const debut=career.appearances===0?2:0
 const performance=result.rating===null?0:result.rating>=8?3:result.rating>=7?2:result.rating<5.8?-1:0
 const contribution=result.playerGoals*2+result.playerAssists
 const popularityChange=Math.max(0,Math.min(5,debut+1+performance+contribution))
 const supportChange=(result.outcome==='win'?2:result.outcome==='loss'?-1:0)+(result.rating!==null&&result.rating>=7.5?2:result.rating!==null&&result.rating<5.8?-3:0)+result.playerGoals+result.playerAssists
 const reason=debut?'Дебют привлёк внимание местных болельщиков.':result.playerGoals>0?'Голы сделали тебя заметнее на трибунах.':result.rating!==null&&result.rating>=7.5?'Уверенная игра укрепила отношение болельщиков.':result.rating!==null&&result.rating<5.8?'Неудачное выступление вызвало первые вопросы.':'Регулярное участие постепенно повышает узнаваемость.'
 return {popularityChange,supportChange,reason}
}

export function updateFanProfileAfterMatch(career:Career,result:SimulatedMatch):Career{
 const current=career.lifeState??createDefaultLifeState()
 const impact=getFanMatchImpact(career,result)
 if(impact.popularityChange===0&&impact.supportChange===0)return career
 const lifeState:LifeState={...current,popularity:clamp(current.popularity+impact.popularityChange),fanSupport:clamp(current.fanSupport+impact.supportChange)}
 const notable=career.appearances===0||result.playerGoals>0||result.playerAssists>0||(result.rating??0)>=7.8
 const events=notable?[{id:career.week*1000+career.appearances,week:career.week,title:'Внимание болельщиков',description:impact.reason+' Популярность '+(impact.popularityChange>0?'+'+impact.popularityChange:'без изменений')+', поддержка '+(impact.supportChange>0?'+':'')+impact.supportChange+'.',kind:'career' as const},...career.events]:career.events
 return {...career,lifeState,events}
}
