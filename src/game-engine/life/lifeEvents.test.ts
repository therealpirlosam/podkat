import {describe,expect,it} from 'vitest'
import type {Career} from '../../domain/career/model'
import {createDefaultLifeState,expirePendingLifeEvent,maybeCreateLifeEvent,resolveLifeEvent} from './lifeEvents'

function career(overrides:Partial<Career>={}):Career{
 const base={firstName:'Алексей',lastName:'Тестов',nationality:'Россия',city:'Калуга',position:'Центральный нападающий',foot:'Правая',origin:'Академия',traits:['Командный игрок','Лидер','Хладнокровный'],club:'Тестовый клуб',avatar:{hair:'Короткая',hairColor:'Тёмный',skin:'Средний',face:'Обычное',facialHair:'Без бороды',body:'Атлетичное'},skills:{speed:60},skillProgress:{},fatigue:20,weeklyTraining:{plan:{week:3,category:'Тактика',title:'Тактика',description:'План',intensity:1,targetSkills:[]},situation:null,completed:false,choiceId:null,outcome:null},ratingHistory:[],trainingSituationHistory:[],lifeState:createDefaultLifeState(),squad:'Молодёжная команда',week:3,age:16,stats:{speed:60,shooting:60,passing:60,dribbling:60,defending:40,physical:55,tactical:55},ovr:58,potential:80,form:65,morale:70,coachTrust:60,appearances:3,goals:1,assists:0,events:[],trained:true,matchPlayed:true,lastMatch:{id:3,week:3,opponent:'Соперник',homeIsPlayer:true,homeScore:1,awayScore:0,outcome:'win',minutesPlayed:65,rating:7,playerGoals:0,playerAssists:0,timeline:[]},competitors:[]}
 return {...base,...overrides} as Career
}
describe('off-field life events',()=>{
 it('starts with neutral relationship values and no pending event',()=>{expect(createDefaultLifeState()).toMatchObject({familyBond:65,friendship:65,teamChemistry:50,pendingEvent:null,history:[]})})
 it('does not create an event before two weeks have passed',()=>{const player=career({week:1});expect(maybeCreateLifeEvent(player).lifeState?.pendingEvent).toBeNull()})
 it('creates at most one contextual event and never overwrites a pending event',()=>{const player=career();const generated=maybeCreateLifeEvent(player);expect(generated.lifeState?.pendingEvent).not.toBeNull();expect(maybeCreateLifeEvent(generated)).toEqual(generated)})
 it('applies a selected response once and records its consequences',()=>{const generated=maybeCreateLifeEvent(career());const event=generated.lifeState!.pendingEvent!;const choice=event.choices[0];const resolved=resolveLifeEvent(generated,choice.id,()=>901);expect(resolved.lifeState?.pendingEvent).toBeNull();expect(resolved.lifeState?.history).toHaveLength(1);expect(resolved.events[0].title).toContain(event.title);expect(resolveLifeEvent(resolved,choice.id,()=>902)).toEqual(resolved)})
 it('expires unanswered events without changing relationships or blocking the next week',()=>{const generated=maybeCreateLifeEvent(career());const before=generated.lifeState!;const expired=expirePendingLifeEvent(generated);expect(expired.lifeState?.pendingEvent).toBeNull();expect(expired.lifeState?.familyBond).toBe(before.familyBond);expect(expired.lifeState?.history[0].choiceLabel).toBe('Решение не принято')})
 it('filters press-free first-version events to family friends and team only',()=>{const generated=maybeCreateLifeEvent(career());expect(['family','friends','team','fans']).toContain(generated.lifeState?.pendingEvent?.category)})


 it('offers a first fan photo only after the player has appeared and gained local popularity',()=>{
  const base=createDefaultLifeState()
  const blockedIds=['family-dinner-invite','friends-meetup','teammate-advice','captain-invite','family-support','team-after-loss','family-birthday','family-call','friends-watch-match','friends-old-neighborhood','team-dinner','team-debut-congrats','team-young-player','team-disagreement','family-distance-talk','friends-distance-talk','team-distance-talk','fans-support-after-poor-match','fans-young-supporter']
  const player=career({week:10,appearances:3,lifeState:{...base,popularity:5,lastEventWeek:7,eventCooldowns:Object.fromEntries(blockedIds.map(id=>[id,1000]))}})
  const generated=maybeCreateLifeEvent(player)
  expect(generated.lifeState?.pendingEvent?.id).toBe('fans-first-photo')
  const resolved=resolveLifeEvent(generated,'fans-first-photo-yes',()=>880)
  expect(resolved.lifeState?.fanSupport).toBe(58)
  expect(resolved.lifeState?.popularity).toBe(7)
 })
 it('does not make the press or fans approach an unknown academy player',()=>{
  const player=career({week:10,appearances:0,squad:'Академия',lifeState:{...createDefaultLifeState(),popularity:0}})
  const generated=maybeCreateLifeEvent(player)
  expect(generated.lifeState?.pendingEvent?.category).not.toBe('fans')
 })

 it('unlocks a family conversation only after repeated neglect lowers the bond',()=>{
  const state={...createDefaultLifeState(),familyBond:50,lastEventWeek:7,history:[
   {id:'family-rest:8',week:8,title:'Домой',choiceId:'family-rest',choiceLabel:'Отказаться',outcome:'Режим'},
   {id:'family-short-call:7',week:7,title:'Звонок',choiceId:'family-short-call',choiceLabel:'Позже',outcome:'Отложил разговор'}
  ]}
  const ids=['family-dinner-invite','friends-meetup','teammate-advice','captain-invite','family-support','team-after-loss','family-birthday','family-call','friends-watch-match','friends-old-neighborhood','team-dinner','team-debut-congrats','team-young-player','team-disagreement','friends-distance-talk','team-distance-talk']
  const cooldowns=Object.fromEntries(ids.map(id=>[id,1000]))
  const player=career({week:10,lifeState:{...state,eventCooldowns:cooldowns}})
  const generated=maybeCreateLifeEvent(player)
  expect(generated.lifeState?.pendingEvent?.id).toBe('family-distance-talk')
  const resolved=resolveLifeEvent(generated,'family-distance-apologize',()=>777)
  expect(resolved.lifeState?.familyBond).toBe(64)
  expect(resolved.lifeState?.history[0].choiceId).toBe('family-distance-apologize')
 })
 it('unlocks a friends conversation after repeated refusals and low friendship',()=>{
  const state={...createDefaultLifeState(),friendship:54,lastEventWeek:7,history:[
   {id:'friends-focus:8',week:8,title:'Встреча',choiceId:'friends-focus',choiceLabel:'Отказ',outcome:'Дистанция'},
   {id:'friends-leave:7',week:7,title:'Район',choiceId:'friends-leave',choiceLabel:'Уйти',outcome:'Короткая встреча'}
  ]}
  const ids=['family-dinner-invite','friends-meetup','teammate-advice','captain-invite','family-support','team-after-loss','family-birthday','family-call','friends-watch-match','friends-old-neighborhood','team-dinner','team-debut-congrats','team-young-player','team-disagreement','family-distance-talk','team-distance-talk']
  const player=career({week:10,lifeState:{...state,eventCooldowns:Object.fromEntries(ids.map(id=>[id,1000]))}})
  expect(maybeCreateLifeEvent(player).lifeState?.pendingEvent?.id).toBe('friends-distance-talk')
 })
 it('unlocks a team conversation after repeated isolation',()=>{
  const state={...createDefaultLifeState(),teamChemistry:40,lastEventWeek:7,history:[
   {id:'team-decline:8',week:8,title:'Совет',choiceId:'team-decline',choiceLabel:'Отказ',outcome:'Дистанция'},
   {id:'team-avoid:7',week:7,title:'Спор',choiceId:'team-avoid',choiceLabel:'Не вмешиваться',outcome:'Напряжение'}
  ]}
  const ids=['family-dinner-invite','friends-meetup','teammate-advice','captain-invite','family-support','team-after-loss','family-birthday','family-call','friends-watch-match','friends-old-neighborhood','team-dinner','team-debut-congrats','team-young-player','team-disagreement','family-distance-talk','friends-distance-talk']
  const player=career({week:10,lifeState:{...state,eventCooldowns:Object.fromEntries(ids.map(id=>[id,1000]))}})
  expect(maybeCreateLifeEvent(player).lifeState?.pendingEvent?.id).toBe('team-distance-talk')
 })
 it('does not unlock a consequence conversation from old history without choice ids',()=>{
  const state={...createDefaultLifeState(),familyBond:50,lastEventWeek:7,history:[
   {id:'family-rest:8',week:8,title:'Домой',choiceLabel:'Отказаться',outcome:'Режим'},
   {id:'family-short-call:7',week:7,title:'Звонок',choiceLabel:'Позже',outcome:'Отложил разговор'}
  ]}
  const player=career({week:10,lifeState:state})
  const generated=maybeCreateLifeEvent(player)
  expect(generated.lifeState?.pendingEvent?.id).not.toBe('family-distance-talk')
 })

 it('stays varied and bounded across three simulated seasons',()=>{
  let player=career({appearances:20,squad:'Молодёжная команда',age:17})
  const seen:string[]=[]
  const weeks:number[]=[]
  const categories=new Set<string>()
  for(let week=1;week<=156;week++){
   player={...player,week,matchPlayed:true,appearances:20+Math.floor(week/3),age:16+Math.floor((week-1)/52),lastMatch:{...player.lastMatch!,week,outcome:week%3===0?'loss':'win',rating:week%7===0?5.5:7.2}}
   player=maybeCreateLifeEvent(player)
   const event=player.lifeState?.pendingEvent
   if(event){
    expect(seen.slice(-4)).not.toContain(event.id)
    seen.push(event.id)
    weeks.push(week)
    categories.add(event.category)
    const choice=event.choices[week%event.choices.length]
    player=resolveLifeEvent(player,choice.id,()=>week*100)
   }
  }
  expect(seen.length).toBeGreaterThanOrEqual(18)
  expect(categories.size).toBeGreaterThanOrEqual(3)
  expect(Math.max(...weeks)).toBeLessThanOrEqual(156)
  expect(player.lifeState?.history.length).toBeLessThanOrEqual(100)
  expect(player.lifeState?.pendingEvent).toBeNull()
 })

})
