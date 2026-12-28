import type { Career, LifeState, SocialPost } from '../../domain/career/model'
import { createDefaultLifeState } from '../../domain/career/lifeState'
import { maybeCreatePressEvent } from '../media/pressOffice'
import { createSocialNews } from '../media/newsFeed'

type Tone='humble'|'ambitious'|'provocative'
type PostType='match'|'training'|'personal'
type Effects={popularity?:number;fanSupport?:number;teamChemistry?:number;familyBond?:number;friendship?:number;morale?:number;coachTrust?:number}
export type SocialPostOption={id:string;type:PostType;tone:Tone;caption:string;description:string;effects:Effects}

const options:SocialPostOption[]=[
 {id:'match-humble',type:'match',tone:'humble',caption:'Важная игра. Спасибо команде и всем, кто поддерживал.',description:'Сдержанный пост укрепляет отношения с партнёрами и болельщиками.',effects:{popularity:1,fanSupport:3,teamChemistry:2,morale:1}},
 {id:'match-ambitious',type:'match',tone:'ambitious',caption:'Работа продолжается. Мои цели намного выше.',description:'Ты показываешь амбиции и настраиваешься на следующий шаг.',effects:{popularity:2,fanSupport:1,coachTrust:1,morale:2}},
 {id:'match-provocative',type:'match',tone:'provocative',caption:'Я готов играть больше. Остальное докажу на поле.',description:'Смелое заявление привлекает внимание, но может не понравиться штабу.',effects:{popularity:3,fanSupport:-3,coachTrust:-2,teamChemistry:-1}},
 {id:'match-team',type:'match',tone:'humble',caption:'Сегодня каждый отдал себя игре. Горжусь этой командой.',description:'Ты подчёркиваешь вклад партнёров и укрепляешь командную химию.',effects:{fanSupport:2,teamChemistry:3,morale:1}},
 {id:'match-learning',type:'match',tone:'ambitious',caption:'Не всё получилось, но такие матчи делают сильнее.',description:'Ты спокойно принимаешь ошибки и показываешь настрой на развитие.',effects:{popularity:1,coachTrust:1,morale:2}},
 {id:'match-fans',type:'match',tone:'humble',caption:'Слышать трибуны и чувствовать эту поддержку — особенное чувство.',description:'Ты благодаришь болельщиков и усиливаешь их поддержку.',effects:{popularity:2,fanSupport:4}},
 {id:'match-fire',type:'match',tone:'provocative',caption:'Я знаю, на что способен. Скоро вы увидите больше.',description:'Самоуверенный тон привлекает внимание, но повышает ожидания.',effects:{popularity:4,fanSupport:-1,coachTrust:-1,morale:2}},
 {id:'training-humble',type:'training',tone:'humble',caption:'Шаг за шагом. Спасибо тренерам и партнёрам за работу.',description:'Ты отмечаешь общий труд и укрепляешь командные отношения.',effects:{popularity:1,fanSupport:2,teamChemistry:2,morale:1}},
 {id:'training-ambitious',type:'training',tone:'ambitious',caption:'Работу за кадром не всегда видно. Результат увидят все.',description:'Ты подчёркиваешь дисциплину и личные цели.',effects:{popularity:2,fanSupport:1,coachTrust:1,morale:2}},
 {id:'training-provocative',type:'training',tone:'provocative',caption:'Готов к большему. Хочу доказывать это в матчах.',description:'Пост звучит уверенно, но тренер может воспринять его как давление.',effects:{popularity:2,fanSupport:-1,coachTrust:-1,morale:1}},
 {id:'training-discipline',type:'training',tone:'ambitious',caption:'Пока другие считают дни до матча, мы считаем повторения.',description:'Пост о дисциплине укрепляет образ трудолюбивого игрока.',effects:{popularity:2,coachTrust:2,morale:1}},
 {id:'training-team',type:'training',tone:'humble',caption:'Лучшие тренировки — когда рядом сильные партнёры.',description:'Ты отмечаешь конкурентов и партнёров без лишнего самолюбования.',effects:{teamChemistry:3,fanSupport:1,morale:1}},
 {id:'training-recovery',type:'training',tone:'humble',caption:'Восстановление — тоже часть большой работы.',description:'Ты показываешь зрелое отношение к нагрузкам и режиму.',effects:{popularity:1,coachTrust:1,morale:2}},
 {id:'personal-humble',type:'personal',tone:'humble',caption:'За каждым шагом стоит поддержка близких. Ценю это.',description:'Личный пост напоминает о людях, которые были рядом с самого начала.',effects:{popularity:1,fanSupport:2,familyBond:1,friendship:1,morale:2}},
 {id:'personal-ambitious',type:'personal',tone:'ambitious',caption:'Большие цели требуют дисциплины и терпения.',description:'Ты формируешь образ человека, который сосредоточен на своём пути.',effects:{popularity:1,morale:2}},
 {id:'personal-provocative',type:'personal',tone:'provocative',caption:'Не всем понравится мой путь. И это нормально.',description:'Резкая формулировка привлекает обсуждение, но часть аудитории реагирует негативно.',effects:{popularity:2,fanSupport:-2,morale:1}},
 {id:'personal-family',type:'personal',tone:'humble',caption:'Дом — место, где помнят тебя не по результатам на табло.',description:'Ты уделяешь внимание близким и показываешь человеческую сторону карьеры.',effects:{familyBond:3,friendship:1,morale:2}},
 {id:'personal-city',type:'personal',tone:'humble',caption:'Этот город становится частью моей истории. Спасибо за тепло.',description:'Публикация укрепляет связь с местными болельщиками и городом.',effects:{popularity:2,fanSupport:3}},
 {id:'personal-focus',type:'personal',tone:'ambitious',caption:'Меньше обещаний. Больше работы. Увидимся на поле.',description:'Сдержанная амбиция поддерживает спортивный образ без провокаций.',effects:{popularity:2,coachTrust:1,morale:2}},
]

const clamp=(value:number,min=0,max=100)=>Math.max(min,Math.min(max,value))

export function getSocialPostOptions(career:Career):SocialPostOption[]{
 return options.filter(option=>
  option.type==='personal' ||
  (option.type==='training'&&career.trained&&!career.matchPlayed) ||
  (option.type==='match'&&career.matchPlayed&&career.lastMatch?.week===career.week),
 )
}

function commentsFor(option:SocialPostOption,popularity:number):SocialPost['comments']{
 if(option.tone==='provocative')return [
  {author:'Болельщик',text:popularity>=20?'Слова громкие. Ждём, что покажешь на поле.':'Смело сказано. Главное теперь подтвердить.'},
  {author:'Подписчик',text:'Обсуждать будут долго. Удачи в следующем матче.'}
 ]
 if(option.type==='match')return [
  {author:'Партнёр по команде',text:'Работаем дальше вместе!'},
  {author:'Болельщик',text:option.id==='match-fans'?'И мы всегда будем рядом!':'Спасибо за игру! Верим в тебя.'}
 ]
 if(option.type==='training')return [
  {author:'Партнёр по команде',text:'До встречи на следующей тренировке.'},
  {author:'Болельщик',text:'Продолжай работать, у тебя всё получится.'}
 ]
 return [
  {author:option.id==='personal-family'?'Родной человек':'Друг',text:option.id==='personal-family'?'Мы всегда рядом.':'Всегда рядом, брат!'},
  {author:'Болельщик',text:'Круто видеть тебя не только на поле.'}
 ]
}

/** A player can publish one considered post per career week. The post changes relationships and public reach. */
export function publishSocialPost(career:Career,optionId:string):Career{
 const state:LifeState=career.lifeState??createDefaultLifeState()
 if(state.lastPostWeek===career.week)throw new Error('На этой неделе ты уже опубликовал пост. Следующая публикация будет доступна на новой неделе.')
 const option=getSocialPostOptions(career).find(item=>item.id===optionId)
 if(!option)throw new Error('Эта публикация сейчас недоступна.')
 const effects=option.effects
 const baseReach=Math.round(3+state.followers*0.08+state.popularity*0.7+(option.type==='match'&&career.lastMatch?.minutesPlayed?2:0))
 const likes=Math.max(2,baseReach+(option.tone==='provocative'?2:0))
 const followersChange=Math.max(1,Math.floor(likes*0.15)+(option.tone==='provocative'?1:0))
 const nextPopularity=clamp(state.popularity+(effects.popularity??0))
 const post:SocialPost={id:'post-'+career.week,week:career.week,type:option.type,caption:option.caption,tone:option.tone,likes,comments:commentsFor(option,nextPopularity),followersChange,summary:option.description}
 const nextState:LifeState={...state,
  popularity:nextPopularity,
  fanSupport:clamp(state.fanSupport+(effects.fanSupport??0)),
  teamChemistry:clamp(state.teamChemistry+(effects.teamChemistry??0)),
  familyBond:clamp(state.familyBond+(effects.familyBond??0)),
  friendship:clamp(state.friendship+(effects.friendship??0)),
  followers:Math.max(0,state.followers+followersChange),
  socialPosts:[post,...state.socialPosts].slice(0,50),
  lastPostWeek:career.week
 }
 const next:Career={...career,lifeState:nextState,morale:clamp(career.morale+(effects.morale??0),20),coachTrust:clamp(career.coachTrust+(effects.coachTrust??0),15,95)}
 const published:Career={...next,events:[{id:career.week*100000+career.events.length+1,week:career.week,title:'Новый пост в соцсетях',description:option.caption+' Реакция: '+likes+' отметок нравится, подписчики '+(followersChange>0?'+':'')+followersChange+'.',kind:'career'},...career.events]}
 return maybeCreatePressEvent(createSocialNews(published))
}
