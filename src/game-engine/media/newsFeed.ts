import type { Career, LifeState, NewsCategory, NewsItem } from '../../domain/career/model'
import type { SimulatedMatch } from '../../domain/match/model'
import { createDefaultLifeState } from '../../domain/career/lifeState'

const clamp=(value:number,min=0,max=999999)=>Math.max(min,Math.min(max,value))
const clean=(value:number)=>Math.round(value)

function commentsFor(category:NewsCategory,career:Career,result?:SimulatedMatch):NewsItem['comments']{
 const support=career.lifeState?.fanSupport??50
 if(category==='match'){
  if(result?.playerGoals)return [
   {author:'Болельщик',text:support>=65?'Вот это реализация! Продолжай в том же духе.':'Нужные голы. Теперь главное стабильность.'},
   {author:'Болельщик',text:'Ждём продолжения в следующем туре.'}
  ]
  if(result?.rating!==null&&result?.rating!==undefined&&result.rating<5.8)return [
   {author:'Болельщик',text:support<40?'Слишком много ошибок. Нужно прибавлять.':'Не лучший вечер, но следующий матч всё исправит.'},
   {author:'Болельщик',text:'Работай дальше. Сезон длинный.'}
  ]
  return [
   {author:'Болельщик',text:support>=65?'Команда сегодня порадовала!':'Есть над чем работать, но двигаемся дальше.'},
   {author:'Подписчик',text:'Увидимся на следующем матче.'}
  ]
 }
 if(category==='social')return career.lifeState?.socialPosts[0]?.comments??[]
 if(category==='press')return [
  {author:'Болельщик',text:'Интересно сказано. Теперь посмотрим на поле.'},
  {author:'Подписчик',text:'Такие ответы тоже часть футбола.'}
 ]
 return [
  {author:'Болельщик',text:'Следим за развитием событий.'},
  {author:'Подписчик',text:'Удачи команде в следующем матче.'}
 ]
}

function addNews(career:Career,item:NewsItem):Career{
 const state:LifeState=career.lifeState??createDefaultLifeState()
 if(state.newsFeed.some(existing=>existing.id===item.id))return career
 return {...career,lifeState:{...state,newsFeed:[item,...state.newsFeed].slice(0,60)}}
}

export function createMatchNews(career:Career,result:SimulatedMatch):Career{
 const name=career.firstName+' '+career.lastName
 const score=result.homeIsPlayer?result.homeScore+' : '+result.awayScore:result.awayScore+' : '+result.homeScore
 const teamResult=result.outcome==='win'?'одержал победу':result.outcome==='draw'?'сыграл вничью':'потерпел поражение'
 let headline='Матч завершился: '+career.club+' '+score+' с '+result.opponent
 let body=career.club+' '+teamResult+' в матче против '+result.opponent+'. '
 let importance:NewsItem['importance']='normal'
 let category:NewsCategory='club'
 if(result.minutesPlayed>0&&career.appearances===1){
  headline='Дебют '+name+': первый матч за '+career.club
  body=name+' впервые вышел на поле за '+career.club+'. '+teamResult+'. Итоговый счёт: '+score+'.'
  importance='major';category='match'
 }else if(result.playerGoals>0){
  headline=result.playerGoals>1?name+' оформил дубль и помог '+career.club:name+' забил за '+career.club
  body=name+' отметился '+(result.playerGoals>1?'двумя и более голами':'голом')+' в матче против '+result.opponent+'. '+teamResult+'. Счёт: '+score+'.'
  importance='major';category='match'
 }else if(result.playerAssists>0){
  headline=name+' отметился голевой передачей'
  body='Передача '+name+' помогла '+career.club+' в матче против '+result.opponent+'. '+teamResult+'. Счёт: '+score+'.'
  importance='major';category='match'
 }else if(result.minutesPlayed>0&&(result.rating??0)>=8){
  headline=name+' получил высокую оценку за игру'
  body=name+' провёл '+result.minutesPlayed+' минут и получил '+result.rating!.toFixed(1)+' балла. '+teamResult+'. Счёт: '+score+'.'
  importance='major';category='match'
 }else if(result.minutesPlayed>0&&(result.rating??10)<5.8){
  headline='Сложный матч для '+name
  body=name+' получил '+result.rating!.toFixed(1)+' балла в игре против '+result.opponent+'. Команда '+teamResult+'. Счёт: '+score+'.'
  category='fans'
 }else if(result.minutesPlayed===0){
  body+=''+name+' остался вне игры в этот раз. Счёт: '+score+'.'
 }else{
  body+=''+name+' провёл '+result.minutesPlayed+' минут на поле. Счёт: '+score+'.'
 }
 const popularity=career.lifeState?.popularity??0
 const likes=clean(clamp(8+popularity*1.7+(result.playerGoals*14)+(result.playerAssists*7)+(importance==='major'?10:0),3,9999))
 return addNews(career,{id:'news-match-'+result.week,week:result.week,category,source:category==='fans'?'Трибуна':career.club+' · Клубная хроника',headline,body,likes,comments:commentsFor('match',career,result),importance})
}

export function createSocialNews(career:Career):Career{
 const state=career.lifeState??createDefaultLifeState()
 const post=state.socialPosts[0]
 if(!post)return career
 const name=career.firstName+' '+career.lastName
 const provocative=post.tone==='provocative'
 const headline=provocative?post.caption:name+' опубликовал новую запись'
 const body='Публикация '+name+' собрала '+post.likes+' отметок нравится и '+post.followersChange+' новых подписчиков. '+post.summary
 const likes=clean(clamp(post.likes+state.popularity*0.5,2,9999))
 return addNews(career,{id:'news-social-'+post.week,week:post.week,category:'social',source:'Социальные сети',headline,body,likes,comments:post.comments,importance:provocative?'major':'normal'})
}

export function createPressNews(career:Career,headline:string,journalist:string,choiceLabel:string,outcome:string,eventId:string):Career{
 const state=career.lifeState??createDefaultLifeState()
 const body=journalist+' опубликовал материал после комментария футболиста. Ответ: «'+choiceLabel+'». '+outcome
 const likes=clean(clamp(12+state.popularity*1.4+state.pressReputation*0.25,4,9999))
 return addNews(career,{id:'news-press-'+eventId,week:career.week,category:'press',source:journalist,headline,body,likes,comments:commentsFor('press',career),importance:state.popularity>=25?'major':'normal'})
}
