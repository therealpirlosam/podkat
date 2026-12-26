import type { Career, LifeState, SocialPost } from '../../domain/career/model'
import { createDefaultLifeState } from '../../domain/career/lifeState'
import { maybeCreatePressEvent } from '../media/pressOffice'
import { createSocialNews } from '../media/newsFeed'

type Tone='humble'|'ambitious'|'provocative'
type PostType='match'|'training'|'personal'
type Effects={popularity?:number;fanSupport?:number;teamChemistry?:number;familyBond?:number;friendship?:number;morale?:number;coachTrust?:number}
export type SocialPostOption={id:string;type:PostType;tone:Tone;caption:string;description:string;effects:Effects}

const templates:Record<PostType,Record<Tone,Omit<SocialPostOption,'id'|'type'|'tone'>>> = {
 match:{
  humble:{caption:'Важная игра. Спасибо команде и всем, кто поддерживал.',description:'Сдержанный пост укрепляет отношения с партнёрами и болельщиками.',effects:{popularity:1,fanSupport:3,teamChemistry:2,morale:1}},
  ambitious:{caption:'Работа продолжается. Мои цели намного выше.',description:'Ты показываешь амбиции и настраиваешься на следующий шаг.',effects:{popularity:2,fanSupport:1,coachTrust:1,morale:2}},
  provocative:{caption:'Я готов играть больше. Остальное докажу на поле.',description:'Смелое заявление привлекает внимание, но может не понравиться штабу.',effects:{popularity:3,fanSupport:-3,coachTrust:-2,teamChemistry:-1}}
 },
 training:{
  humble:{caption:'Шаг за шагом. Спасибо тренерам и партнёрам за работу.',description:'Ты отмечаешь общий труд и укрепляешь командные отношения.',effects:{popularity:1,fanSupport:2,teamChemistry:2,morale:1}},
  ambitious:{caption:'Работу за кадром не всегда видно. Результат увидят все.',description:'Ты подчёркиваешь дисциплину и личные цели.',effects:{popularity:2,fanSupport:1,coachTrust:1,morale:2}},
  provocative:{caption:'Готов к большему. Хочу доказывать это в матчах.',description:'Пост звучит уверенно, но тренер может воспринять его как давление.',effects:{popularity:2,fanSupport:-1,coachTrust:-1,morale:1}}
 },
 personal:{
  humble:{caption:'За каждым шагом стоит поддержка близких. Ценю это.',description:'Личный пост напоминает о людях, которые были рядом с самого начала.',effects:{popularity:1,fanSupport:2,familyBond:1,friendship:1,morale:2}},
  ambitious:{caption:'Большие цели требуют дисциплины и терпения.',description:'Ты формируешь образ человека, который сосредоточен на своём пути.',effects:{popularity:1,morale:2}},
  provocative:{caption:'Не всем понравится мой путь. И это нормально.',description:'Резкая формулировка привлекает обсуждение, но часть аудитории реагирует негативно.',effects:{popularity:2,fanSupport:-2,morale:1}}
 }
}
const clamp=(value:number,min=0,max=100)=>Math.max(min,Math.min(max,value))

export function getSocialPostOptions(career:Career):SocialPostOption[]{
 const options:SocialPostOption[]=[]
 const add=(type:PostType)=>{for(const tone of ['humble','ambitious','provocative'] as const){const item=templates[type][tone];options.push({id:type+'-'+tone,type,tone,...item})}}
 if(career.matchPlayed&&career.lastMatch?.week===career.week)add('match')
 else if(career.trained)add('training')
 add('personal')
 return options
}

function commentsFor(option:SocialPostOption,popularity:number):SocialPost['comments']{
 if(option.tone==='provocative')return [
  {author:'Болельщик',text:popularity>=20?'Слова громкие. Ждём, что покажешь на поле.':'Смело сказано. Главное теперь подтвердить.'},
  {author:'Подписчик',text:'Обсуждать будут долго. Удачи в следующем матче.'}
 ]
 if(option.type==='match')return [
  {author:'Партнёр по команде',text:'Работаем дальше вместе!'},
  {author:'Болельщик',text:option.tone==='humble'?'Спасибо за игру! Верим в тебя.':'Вперёд! Следующий матч за нами.'}
 ]
 if(option.type==='training')return [
  {author:'Партнёр по команде',text:'До встречи на следующей тренировке.'},
  {author:'Болельщик',text:'Продолжай работать, у тебя всё получится.'}
 ]
 return [
  {author:'Друг',text:'Всегда рядом, брат!'},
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
