import type { Career, LifeEvent, LifeEventHistoryItem, LifeState } from '../../domain/career/model'

export function createDefaultLifeState():LifeState{
 return {familyBond:65,friendship:65,teamChemistry:50,recentEventIds:[],eventCooldowns:{},lastEventWeek:0,pendingEvent:null,history:[]}
}

type EventTemplate=Omit<LifeEvent,'week'>
const templates:EventTemplate[]=[
 {id:'family-dinner-invite',category:'family',title:'Дома тебя давно ждут',description:'После насыщенной недели семья предлагает провести вечер вместе. Впереди ещё матч и тренировки, но близким тоже нужно твоё внимание.',cooldownWeeks:5,choices:[
  {id:'family-visit',label:'Провести вечер с семьёй',description:'Поддержка близких поднимет настроение, но вечер будет не самым спокойным для восстановления.',effects:{familyBond:8,morale:5,fatigue:3}},
  {id:'family-rest',label:'Остаться дома и восстановиться',description:'Ты объясняешь, что сейчас важен режим. Организм скажет спасибо, но близкие могут расстроиться.',effects:{familyBond:-3,fatigue:-8}}
 ]},
 {id:'friends-meetup',category:'friends',title:'Друзья зовут выбраться',description:'Старые друзья предлагают встретиться. Они скучают по тебе, а футбольный график всё чаще съедает свободное время.',cooldownWeeks:5,choices:[
  {id:'friends-go',label:'Встретиться с друзьями',description:'Вернёшься к своим, но потратишь часть времени на отдых.',effects:{friendship:9,morale:4,fatigue:3}},
  {id:'friends-focus',label:'Отказаться ради режима',description:'Сохранишь спокойный вечер и восстановление, но друзья почувствуют дистанцию.',effects:{friendship:-4,fatigue:-7}}
 ]},
 {id:'teammate-advice',category:'team',title:'Молодой партнёр просит совета',description:'Одноклубник, который только пробивается в состав, просит помочь разобраться с требованиями тренера.',cooldownWeeks:4,choices:[
  {id:'team-mentor',label:'Помочь ему после тренировки',description:'Ты делишься опытом и укрепляешь отношения в команде.',effects:{teamChemistry:9,morale:2,coachTrust:2,fatigue:2}},
  {id:'team-decline',label:'Сосредоточиться на собственной подготовке',description:'Оставишь силы себе, но партнёр может воспринять отказ как холодность.',effects:{teamChemistry:-3,fatigue:-2}}
 ]},
 {id:'captain-invite',category:'team',title:'Капитан собирает команду',description:'Капитан зовёт нескольких молодых игроков провести время вместе. Он считает, что команда должна быть ближе не только на поле.',cooldownWeeks:6,choices:[
  {id:'captain-join',label:'Присоединиться к команде',description:'Станешь ближе к партнёрам и лучше почувствуешь коллектив.',effects:{teamChemistry:8,friendship:2,morale:3,fatigue:2}},
  {id:'captain-rest',label:'Вежливо отказаться и отдохнуть',description:'Сохранишь силы, но шанс сблизиться с командой будет упущен.',effects:{teamChemistry:-2,fatigue:-7}}
 ]},
 {id:'family-support',category:'family',title:'Близкие переживают после матча',description:'После непростого выступления родные замечают, что ты замкнулся. Они хотят поддержать тебя, а не обсуждать ошибки.',cooldownWeeks:6,choices:[
  {id:'family-talk',label:'Открыться и поговорить',description:'Поделишься переживаниями и получишь поддержку.',effects:{familyBond:8,morale:7}},
  {id:'family-alone',label:'Сказать, что справишься сам',description:'Ты оставишь переживания при себе. Близкие поймут не всё, но дадут пространство.',effects:{familyBond:-2,morale:-2}}
 ]},
 {id:'team-after-loss',category:'team',title:'Команда переживает поражение',description:'После неудачного матча в раздевалке повисла тишина. Несколько игроков собираются поддержать друг друга перед следующей неделей.',cooldownWeeks:5,choices:[
  {id:'team-support',label:'Поддержать партнёров',description:'Поможешь команде переключиться и сохранить единство.',effects:{teamChemistry:8,morale:4,coachTrust:1}},
  {id:'team-solo',label:'Молча уйти и разобрать свою игру',description:'Сосредоточишься на личных ошибках, но останешься в стороне от команды.',effects:{teamChemistry:-3,morale:1}}
 ]}
]

function clamp(value:number,min=0,max=100){return Math.max(min,Math.min(max,value))}
function stableHash(value:string){let hash=2166136261;for(let i=0;i<value.length;i++){hash^=value.charCodeAt(i);hash=Math.imul(hash,16777619)}return hash>>>0}
function candidatesFor(career:Career,state:LifeState):EventTemplate[]{
 return templates.filter(template=>{
  if(state.recentEventIds.includes(template.id))return false
  if((state.eventCooldowns[template.id]??0)>career.week)return false
  if(template.id==='family-dinner-invite'&&state.familyBond>=92)return false
  if(template.id==='friends-meetup'&&state.friendship>=92)return false
  if(template.id==='teammate-advice'&&career.appearances<1)return false
  if(template.id==='captain-invite'&&(career.week<3||career.squad==='Академия'))return false
  if(template.id==='family-support'&&!(career.lastMatch?.outcome==='loss'||(career.lastMatch?.rating??10)<5.8))return false
  if(template.id==='team-after-loss'&&career.lastMatch?.outcome!=='loss')return false
  return true
 })
}

/** Creates at most one contextual event after a match. The interval is normally 2–3 weeks. */
export function maybeCreateLifeEvent(career:Career):Career{
 const state=career.lifeState??createDefaultLifeState()
 if(state.pendingEvent||!career.matchPlayed)return career
 const weeksSince=career.week-state.lastEventWeek
 if(weeksSince<2)return career
 const roll=stableHash([career.week,career.appearances,career.morale,state.familyBond,state.friendship,state.teamChemistry].join(':'))%3
 if(weeksSince===2&&roll===0)return career
 const candidates=candidatesFor(career,state)
 if(!candidates.length)return career
 const selected=candidates[stableHash(career.week+':'+career.club+':'+career.position)%candidates.length]
 const pendingEvent:LifeEvent={...selected,week:career.week}
 return {...career,lifeState:{...state,lastEventWeek:career.week,pendingEvent}}
}

function recordHistory(state:LifeState,event:LifeEvent,choiceLabel:string,outcome:string):LifeState{
 const item:LifeEventHistoryItem={id:event.id+':'+event.week,week:event.week,title:event.title,choiceLabel,outcome}
 return {...state,pendingEvent:null,recentEventIds:[...state.recentEventIds.filter(id=>id!==event.id),event.id].slice(-4),eventCooldowns:{...state.eventCooldowns,[event.id]:event.week+event.cooldownWeeks},history:[item,...state.history].slice(0,100)}
}

/** Applies one selected response. A resolved event cannot be applied a second time. */
export function resolveLifeEvent(career:Career,choiceId:string,createEventId:()=>number):Career{
 const state=career.lifeState??createDefaultLifeState()
 const event=state.pendingEvent
 if(!event)return career
 const choice=event.choices.find(item=>item.id===choiceId)
 if(!choice)throw new Error('Вариант решения не найден.')
 const effects=choice.effects
 const nextState:LifeState={...state,
  familyBond:clamp(state.familyBond+(effects.familyBond??0)),
  friendship:clamp(state.friendship+(effects.friendship??0)),
  teamChemistry:clamp(state.teamChemistry+(effects.teamChemistry??0))
 }
 const resolved=recordHistory(nextState,event,choice.label,choice.description)
 const next:Career={...career,lifeState:resolved,morale:clamp(career.morale+(effects.morale??0),20),fatigue:clamp(career.fatigue+(effects.fatigue??0)),coachTrust:clamp(career.coachTrust+(effects.coachTrust??0),15,95)}
 return {...next,events:[{id:createEventId(),week:event.week,title:'Личная жизнь: '+event.title,description:choice.description,kind:'career'},...career.events]}
}

/** Unanswered events expire at the end of the week without blocking career progression. */
export function expirePendingLifeEvent(career:Career):Career{
 const state=career.lifeState??createDefaultLifeState()
 const event=state.pendingEvent
 if(!event)return career
 const nextState=recordHistory(state,event,'Решение не принято','Событие завершилось без последствий: игрок не стал принимать приглашение.')
 return {...career,lifeState:nextState}
}
