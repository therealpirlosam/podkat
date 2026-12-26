import type { Career, LifeState, PressEvent, PressEventChoice } from '../../domain/career/model'
import { createDefaultLifeState } from '../../domain/career/lifeState'
import { createPressNews } from './newsFeed'

const clamp=(value:number,min=0,max=100)=>Math.max(min,Math.min(max,value))
const choice=(id:string,label:string,description:string,effects:PressEventChoice['effects']):PressEventChoice=>({id,label,description,effects})

function createStory(career:Career,trigger:PressEvent['trigger']):PressEvent{
 if(trigger==='provocative-post')return {
  id:'press-post-'+career.week,week:career.week,trigger,journalist:'Алексей Воронов · «Футбольный разбор»',
  headline:'Молодой игрок требует больше игрового времени',
  question:'В соцсетях ты написал, что готов играть больше. Это уверенность в себе или недовольство решениями тренера?',
  choices:[
   choice('explain','Объяснить свою позицию','Подчеркнуть, что уважаешь решения штаба и готов доказывать всё работой.',{pressReputation:3,coachTrust:2,teamChemistry:1,morale:1}),
   choice('stand-firm','Стоять на своём','Сказать, что амбиции нормальны и ты не собираешься отказываться от целей.',{pressReputation:1,popularity:2,fanSupport:1,coachTrust:-2}),
   choice('apologize','Смягчить заявление','Признать, что формулировка была резкой, и поблагодарить тренера за шанс.',{pressReputation:2,coachTrust:3,teamChemistry:1,morale:-1})
  ]
 }
 if(trigger==='strong-match')return {
  id:'press-match-'+career.week,week:career.week,trigger,journalist:'Мария Соколова · «Спорт сегодня»',
  headline:'После яркого матча о тебе заговорили журналисты',
  question:'Ты провёл один из лучших матчей в карьере. Что стало главным фактором такого выступления?',
  choices:[
   choice('team-credit','Отдать должное команде','Отметить партнёров, тренерский штаб и общую работу.',{pressReputation:3,fanSupport:2,teamChemistry:2}),
   choice('self-belief','Говорить о собственной работе','Сказать, что давно готовился к такому моменту и веришь в свой уровень.',{pressReputation:2,popularity:2,morale:2}),
   choice('stay-grounded','Не делать громких выводов','Напомнить, что это только один матч и впереди ещё много работы.',{pressReputation:2,coachTrust:1,fanSupport:1})
  ]
 }
 return {
  id:'press-poor-'+career.week,week:career.week,trigger,journalist:'Илья Миронов · «Матч-пост»',
  headline:'Журналисты спрашивают о неудачном выступлении',
  question:'Команда оступилась, а твоя игра вызвала вопросы. Как оценишь произошедшее?',
  choices:[
   choice('take-responsibility','Взять ответственность','Признать ошибки и сказать, что команда должна ответить на поле.',{pressReputation:3,fanSupport:2,coachTrust:1,morale:1}),
   choice('team-context','Объяснить командный контекст','Спокойно рассказать о сложностях матча, не перекладывая вину на партнёров.',{pressReputation:1,teamChemistry:1}),
   choice('avoid-answer','Не искать оправданий','Коротко ответить, что подробный разговор состоится после следующей игры.',{pressReputation:-1,fanSupport:-1,morale:1})
  ]
 }
}

/** Press attention is unlocked by a meaningful public profile and a concrete news hook. */
export function maybeCreatePressEvent(career:Career):Career{
 const state=career.lifeState??createDefaultLifeState()
 if(state.pendingPressEvent||career.week-state.lastPressEventWeek<3)return career
 const latestPost=state.socialPosts[0]
 const provocative=Boolean(latestPost&&latestPost.week>=career.week-1&&latestPost.tone==='provocative'&&state.popularity>=8&&state.followers>=45)
 const strong=career.appearances>=4&&state.popularity>=12&&career.lastMatch?.week===career.week&&(career.lastMatch.rating??0)>=8
 const poor=career.appearances>=4&&state.popularity>=15&&career.lastMatch?.week===career.week&&career.lastMatch.minutesPlayed>0&&(career.lastMatch.rating??10)<5.5
 const trigger:PressEvent['trigger']|null=provocative?'provocative-post':strong?'strong-match':poor?'poor-match':null
 if(!trigger)return career
 const pendingPressEvent=createStory(career,trigger)
 const nextState:LifeState={...state,pendingPressEvent,lastPressEventWeek:career.week}
 return {...career,lifeState:nextState}
}

/** Resolves a journalist interaction exactly once and applies its public and club consequences. */
export function resolvePressEvent(career:Career,choiceId:string):Career{
 const state=career.lifeState??createDefaultLifeState()
 const event=state.pendingPressEvent
 if(!event)return career
 const selected=event.choices.find(item=>item.id===choiceId)
 if(!selected)throw new Error('Вариант ответа журналисту не найден.')
 const effects=selected.effects
 const nextState:LifeState={
  ...state,pendingPressEvent:null,
  pressReputation:clamp(state.pressReputation+(effects.pressReputation??0)),
  popularity:clamp(state.popularity+(effects.popularity??0)),
  fanSupport:clamp(state.fanSupport+(effects.fanSupport??0)),
  teamChemistry:clamp(state.teamChemistry+(effects.teamChemistry??0)),
  pressHistory:[{id:event.id,week:event.week,headline:event.headline,journalist:event.journalist,choiceLabel:selected.label,outcome:selected.description},...state.pressHistory].slice(0,50)
 }
 const next:Career={...career,lifeState:nextState,coachTrust:clamp(career.coachTrust+(effects.coachTrust??0),15,95),morale:clamp(career.morale+(effects.morale??0),20)}
 const withNews=createPressNews(next,event.headline,event.journalist,selected.label,selected.description,event.id)
 return {...withNews,events:[{id:career.week*100000+career.events.length+90000,week:career.week,title:'Комментарий для прессы',description:event.headline+'. '+selected.description,kind:'career'},...career.events]}
}
