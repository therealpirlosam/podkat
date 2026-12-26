import type { Career, LifeEvent, LifeEventHistoryItem, LifeState } from '../../domain/career/model'
import { createDefaultLifeState } from '../../domain/career/lifeState'
export { createDefaultLifeState } from '../../domain/career/lifeState'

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
 ]},
 {id:'family-birthday',category:'family',title:'Семейный праздник совпал с матчем',description:'У близкого человека день рождения. Родные собираются вечером, но футбольный календарь снова вмешался в планы.',cooldownWeeks:10,choices:[
  {id:'birthday-arrive',label:'Приехать хотя бы ненадолго',description:'Ты успеешь поздравить близкого и показать, что семья для тебя важна.',effects:{familyBond:9,morale:3,fatigue:2}},
  {id:'birthday-call',label:'Поздравить по видеосвязи',description:'Не получится быть рядом лично, зато ты сохранишь режим и уделишь время восстановлению.',effects:{familyBond:2,fatigue:-5}}
 ]},
 {id:'family-call',category:'family',title:'Мама просит не пропадать',description:'Последние недели ты отвечал близким короткими сообщениями между тренировками. Сегодня тебе напоминают, что дома волнуются и скучают.',cooldownWeeks:9,choices:[
  {id:'family-long-call',label:'Спокойно поговорить',description:'Ты находишь время для разговора, и близкие чувствуют, что остаются частью твоей жизни.',effects:{familyBond:8,morale:3}},
  {id:'family-short-call',label:'Обещать созвониться позже',description:'Разговор откладывается. Ничего страшного, но дистанция понемногу растёт.',effects:{familyBond:-3}}
 ]},
 {id:'friends-watch-match',category:'friends',title:'Друзья хотят поддержать тебя на трибуне',description:'Компания старых друзей собирается на следующий домашний матч. Они предлагают после игры ненадолго увидеться.',cooldownWeeks:9,choices:[
  {id:'friends-after-match',label:'Встретиться после матча',description:'Поддержка старых друзей добавит эмоций, а короткая встреча поможет переключиться.',effects:{friendship:8,morale:4,fatigue:2}},
  {id:'friends-thanks',label:'Поблагодарить и сосредоточиться на игре',description:'Ты ценишь поддержку, но решаешь не менять привычный режим перед матчем.',effects:{friendship:2,fatigue:-2}}
 ]},
 {id:'friends-old-neighborhood',category:'friends',title:'Знакомые из родного района',description:'Ты случайно встречаешь ребят, с которыми гонял мяч во дворе. Они шутят, что теперь до тебя не так просто достучаться.',cooldownWeeks:12,choices:[
  {id:'friends-stay',label:'Остаться и поболтать',description:'Вспомните старые времена. Ты снова почувствуешь связь с людьми, которые знали тебя до футбольной известности.',effects:{friendship:10,morale:4,fatigue:2}},
  {id:'friends-leave',label:'Перекинуться парой слов и уйти',description:'Ты тепло попрощаешься, но встреча получится короткой.',effects:{friendship:2}}
 ]},
 {id:'team-dinner',category:'team',title:'Команда собирается вместе',description:'Несколько игроков предлагают поужинать после тренировки. Разговоры о футболе постепенно сменяются обычными шутками.',cooldownWeeks:9,choices:[
  {id:'team-dinner-join',label:'Пойти вместе со всеми',description:'Ты лучше узнаешь партнёров и укрепишь атмосферу в коллективе.',effects:{teamChemistry:8,morale:3,fatigue:2}},
  {id:'team-dinner-rest',label:'Поужинать отдельно и лечь пораньше',description:'Дополнительное восстановление сейчас важнее, хотя общения с командой будет меньше.',effects:{teamChemistry:-2,fatigue:-6}}
 ]},
 {id:'team-debut-congrats',category:'team',title:'Партнёры поздравляют с первым серьёзным шагом',description:'После заметного выступления несколько одноклубников подходят поздравить тебя. Один из старших игроков предлагает не зазнаваться и продолжать работать.',cooldownWeeks:12,choices:[
  {id:'team-debut-humble',label:'Поблагодарить и отметить команду',description:'Ты показываешь, что ценишь вклад партнёров и не ставишь себя выше коллектива.',effects:{teamChemistry:7,coachTrust:1,morale:3}},
  {id:'team-debut-confident',label:'Сказать, что это только начало',description:'Уверенность заметна всем. Кому-то понравится твой настрой, но скромности в ответе маловато.',effects:{teamChemistry:1,morale:4}}
 ]},
 {id:'team-young-player',category:'team',title:'Новичок нервничает перед дебютом',description:'Молодой футболист недавно присоединился к команде и переживает перед первым матчем. Ты узнаёшь в нём себя прежнего.',cooldownWeeks:10,choices:[
  {id:'team-encourage',label:'Поддержать перед выходом на поле',description:'Несколько простых слов помогают новичку почувствовать себя частью команды.',effects:{teamChemistry:9,morale:2,coachTrust:1}},
  {id:'team-let-learn',label:'Дать ему самому пройти через это',description:'Ты не вмешиваешься. Иногда опыт действительно приходит только через собственные ошибки.',effects:{teamChemistry:-1}}
 ]},
 {id:'team-disagreement',category:'team',title:'Спор в раздевалке',description:'После тренировки два партнёра резко спорят о недавнем эпизоде. Остальные стараются не вмешиваться, но напряжение чувствуется.',cooldownWeeks:11,choices:[
  {id:'team-calm',label:'Помочь спокойно обсудить ситуацию',description:'Ты не принимаешь ничью сторону и помогаешь партнёрам услышать друг друга.',effects:{teamChemistry:8,coachTrust:2,fatigue:1}},
  {id:'team-avoid',label:'Не вмешиваться',description:'Конфликт остаётся между ними. Ты избегаешь лишней драмы, но атмосфера не становится лучше.',effects:{teamChemistry:-3}}
 ]},
 {id:'family-distance-talk',category:'family',title:'Близкие устали слышать «потом»',description:'Ты уже не раз переносил звонки и семейные планы. Дома не требуют бросать футбол, но хотят понять, осталось ли у тебя время для родных.',cooldownWeeks:24,choices:[
  {id:'family-distance-apologize',label:'Признать, что перегнул с режимом',description:'Ты объясняешь, что футбол забирает много сил, но не оправдываешь постоянное молчание. Договариваетесь о регулярных звонках.',effects:{familyBond:14,morale:4,fatigue:1}},
  {id:'family-distance-defend',label:'Сказать, что сейчас не до разговоров',description:'Ты защищаешь свой график. Близкие отступают, но дистанция становится ещё заметнее.',effects:{familyBond:-7,morale:-3}}
 ]},
 {id:'friends-distance-talk',category:'friends',title:'Друзья перестали звать тебя',description:'Ты замечаешь, что общий чат давно затих для тебя. Один из друзей честно говорит: вы перестали звать, потому что ты почти всегда отказываешься.',cooldownWeeks:24,choices:[
  {id:'friends-distance-reconnect',label:'Самому предложить встречу',description:'Ты берёшь инициативу на себя и показываешь, что старая дружба всё ещё важна.',effects:{friendship:15,morale:4,fatigue:2}},
  {id:'friends-distance-accept',label:'Сказать, что так сложился футбол',description:'Ты не обещаешь ничего менять. Друзья принимают ответ, но близость уже не та.',effects:{friendship:-7,morale:-2}}
 ]},
 {id:'team-distance-talk',category:'team',title:'Капитан говорит начистоту',description:'Капитан замечает, что ты всё чаще держишься отдельно и отказываешь партнёрам в помощи. Он не обвиняет тебя, но напоминает: в команде нельзя быть только самому за себя.',cooldownWeeks:24,choices:[
  {id:'team-distance-step-up',label:'Взять на себя больше ответственности',description:'Ты предлагаешь помочь с адаптацией новичков и чаще участвовать в командных делах.',effects:{teamChemistry:14,coachTrust:3,morale:3,fatigue:2}},
  {id:'team-distance-ignore',label:'Сказать, что каждый отвечает за себя',description:'Ты остаёшься при своём. Капитан больше не настаивает, но доверие коллектива падает.',effects:{teamChemistry:-7,coachTrust:-2}}
 ]}
,
 {id:'fans-first-photo',category:'fans',title:'Болельщики просят фотографию',description:'После матча несколько ребят ждут у выхода со стадиона. Они следили за твоими выступлениями и хотят сделать совместное фото. Пока тебя узнают немногие, но для них эта встреча важна.',cooldownWeeks:12,choices:[
  {id:'fans-first-photo-yes',label:'Остановиться и сделать фото',description:'Ты уделяешь время болельщикам. Такие небольшие встречи постепенно создают настоящую поддержку.',effects:{fanSupport:8,popularity:2,morale:2,fatigue:1}},
  {id:'fans-first-photo-no',label:'Поблагодарить и уехать отдыхать',description:'Ты вежливо объясняешь, что после матча нужно восстановиться. Часть болельщиков поймёт, но кто-то расстроится.',effects:{fanSupport:-3,fatigue:-4}}
 ]},
 {id:'fans-support-after-poor-match',category:'fans',title:'Болельщики ждут реакции',description:'Последний матч получился неудачным. В соцсетях появились первые критические комментарии, но несколько постоянных болельщиков всё равно поддерживают тебя. Можно ответить спокойно или закрыться от шума.',cooldownWeeks:10,choices:[
  {id:'fans-answer-calmly',label:'Поблагодарить за поддержку и признать ошибки',description:'Ты не оправдываешься и показываешь, что слышишь людей. Честность укрепляет доверие.',effects:{fanSupport:7,morale:2,popularity:1}},
  {id:'fans-ignore-noise',label:'Не реагировать на комментарии',description:'Ты сохраняешь личное пространство и не тратишь силы на споры. Большинство быстро переключится на следующий матч.',effects:{fanSupport:-1,morale:1,fatigue:-2}}
 ]},
 {id:'fans-young-supporter',category:'fans',title:'Юный болельщик верит в тебя',description:'После игры к тебе подходит мальчишка в шарфе клуба. Он говорит, что тоже играет на твоей позиции и старается повторять твои движения. Для него ты уже пример, хотя сам ещё только строишь карьеру.',cooldownWeeks:18,choices:[
  {id:'fans-encourage-child',label:'Поддержать его и дать совет',description:'Ты находишь несколько минут, чтобы поговорить о тренировках и вере в себя. Эта встреча остаётся важной для вас обоих.',effects:{fanSupport:10,popularity:3,morale:3}},
  {id:'fans-quick-thanks',label:'Поблагодарить и ограничиться автографом',description:'Ты тепло расписываешься на шарфе, но не задерживаешься надолго. Небольшой жест всё равно запомнится.',effects:{fanSupport:4,popularity:1}}
 ]}


]

function clamp(value:number,min=0,max=100){return Math.max(min,Math.min(max,value))}
function hasRepeatedChoices(state:LifeState,choiceIds:string[],minimum:number):boolean{return state.history.slice(0,12).filter(item=>item.choiceId&&choiceIds.includes(item.choiceId)).length>=minimum}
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
  if(template.id==='family-birthday'&&career.week%52>20)return false
  if(template.id==='friends-old-neighborhood'&&career.age<17)return false
  if(template.id==='team-debut-congrats'&&career.appearances<5)return false
  if(template.id==='team-young-player'&&(career.appearances<2||career.squad==='Академия'))return false
  if(template.id==='team-disagreement'&&career.week<6)return false
  if(template.id==='fans-first-photo'&&!(career.appearances>=1&&state.popularity>=3))return false
  if(template.id==='fans-support-after-poor-match'&&!(state.popularity>=8&&(career.lastMatch?.minutesPlayed??0)>0&&(career.lastMatch?.rating??10)<5.8))return false
  if(template.id==='fans-young-supporter'&&!(state.popularity>=18&&career.appearances>=8))return false

  if(template.id==='family-distance-talk'&&!(state.familyBond<=55&&hasRepeatedChoices(state,['family-rest','family-short-call','family-alone'],2)))return false
  if(template.id==='friends-distance-talk'&&!(state.friendship<=58&&hasRepeatedChoices(state,['friends-focus','friends-leave'],2)))return false
  if(template.id==='team-distance-talk'&&!(state.teamChemistry<=45&&hasRepeatedChoices(state,['team-decline','captain-rest','team-dinner-rest','team-avoid'],2)))return false
  if(['family-distance-talk','friends-distance-talk','team-distance-talk'].includes(template.id)&&state.history.some(item=>item.id.startsWith(template.id+':')&&career.week-item.week<26))return false
  if(template.id==='family-dinner-invite'&&state.familyBond<=55)return false
  if(template.id==='friends-meetup'&&state.friendship<=58)return false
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

function recordHistory(state:LifeState,event:LifeEvent,choiceLabel:string,outcome:string,choiceId?:string):LifeState{
 const item:LifeEventHistoryItem={id:event.id+':'+event.week,week:event.week,title:event.title,...(choiceId?{choiceId}:{}),choiceLabel,outcome}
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
  teamChemistry:clamp(state.teamChemistry+(effects.teamChemistry??0)),
  popularity:clamp(state.popularity+(effects.popularity??0)),
  fanSupport:clamp(state.fanSupport+(effects.fanSupport??0))
 }
 const resolved=recordHistory(nextState,event,choice.label,choice.description,choice.id)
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
