import {describe,expect,it} from 'vitest'
import type {Career} from '../../domain/career/model'
import {completeTrainingSession,createWeeklyTraining} from './trainingEngine'
import {calculateOvr} from '../player/calculateOvr'
const makeCareer=(overrides:Partial<Career>={}):Career=>{
 const base={firstName:'Алексей',lastName:'Тестов',nationality:'Россия',city:'Калуга',position:'Центральный нападающий' as const,foot:'Правая',origin:'Выпускник академии',traits:['Командный игрок','Лидер','Хладнокровный'] as [string,string,string],club:'Тестовый клуб',avatar:{hair:'Короткая',hairColor:'Тёмный',skin:'Средний',face:'Обычное',facialHair:'Без бороды',body:'Атлетичное'},skills:{finishing:60,shooting:60,dribbling:60,shortPassing:60,weakFoot:60,stamina:55,strength:55,acceleration:55},skillProgress:{},fatigue:0,ratingHistory:[{week:1,from:null,to:56,change:0,reason:'Стартовый рейтинг'}],trainingSituationHistory:[],weeklyTraining:createWeeklyTraining({position:'Центральный нападающий',week:1,fatigue:0}),squad:'Академия',week:1,age:16,stats:{speed:55,shooting:60,passing:55,dribbling:55,defending:40,physical:55,tactical:55},ovr:56,potential:80,form:65,morale:70,coachTrust:65,appearances:0,goals:0,assists:0,events:[],trained:false,matchPlayed:false,lastMatch:null,competitors:[]} satisfies Career
 return {...base,...overrides}
}
describe('weekly training plan',()=>{
 it('changes focus by week and position',()=>{expect(createWeeklyTraining({position:'Центральный нападающий',week:1,fatigue:0}).plan.category).toBe('Техника');expect(createWeeklyTraining({position:'Центральный нападающий',week:2,fatigue:0}).plan.targetSkills).toContain('positioning')})
 it('switches to recovery at high fatigue',()=>{expect(createWeeklyTraining({position:'Вратарь',week:4,fatigue:80}).plan.category).toBe('Восстановление')})
 it('offers a varied pool of contextual situations',()=>{expect(createWeeklyTraining({position:'Центральный нападающий',week:1,fatigue:0}).situation).toBeNull();const ids=new Set<string>();for(let week=2;week<=18;week++){const situation=createWeeklyTraining({position:'Центральный нападающий',week,fatigue:0,coachTrust:65,form:65,ovr:56,appearances:4,traits:['Лидер','Хладнокровный','Командный игрок'],squad:'Академия',lastMatch:null,trainingSituationHistory:[...ids]}).situation;if(situation)ids.add(situation.id)}expect(ids.size).toBeGreaterThanOrEqual(7)})
 it('avoids situations shown in the previous four training events',()=>{const history=['training-duel','extra-session','captain-request','set-piece'];const situation=createWeeklyTraining({position:'Центральный нападающий',week:19,fatigue:0,coachTrust:65,form:65,ovr:56,appearances:4,traits:['Лидер','Хладнокровный','Командный игрок'],squad:'Академия',lastMatch:null,trainingSituationHistory:history}).situation;expect(situation).not.toBeNull();expect(history).not.toContain(situation?.id)})
})
describe('training outcomes',()=>{
 it('accumulates skill progress rather than granting an automatic +1',()=>{const result=completeTrainingSession(makeCareer(),null);expect(result.skills.dribbling).toBe(60);expect(result.skillProgress.dribbling).toBeGreaterThan(0);expect(result.trained).toBe(true)})
 it('requires a choice for a contextual situation',()=>{const state=createWeeklyTraining({position:'Центральный нападающий',week:3,fatigue:0});expect(()=>completeTrainingSession(makeCareer({week:3,weeklyTraining:state}),null)).toThrow('Нужно выбрать реакцию')})
 it('raises a skill only after progress crosses 100',()=>{const state=createWeeklyTraining({position:'Центральный нападающий',week:1,fatigue:0});const result=completeTrainingSession(makeCareer({weeklyTraining:state,skillProgress:{dribbling:95,firstTouch:95,shortPassing:95}}),null);expect(result.skills.dribbling).toBe(61);expect(result.skillProgress.dribbling).toBeLessThan(100)})
 it('adds training load and reduces fatigue in recovery sessions',()=>{expect(completeTrainingSession(makeCareer(),null).fatigue).toBeGreaterThan(0);const state={...createWeeklyTraining({position:'Центральный нападающий',week:4,fatigue:80}),situation:{id:'recovery-check',title:'Тренер замечает усталость',description:'Проверка',choices:[{id:'recover',label:'Восстановиться',description:'Проверка',progressMultiplier:.75,fatigueDelta:-18,trustDelta:2,moraleDelta:1}]}};expect(completeTrainingSession(makeCareer({week:4,fatigue:80,weeklyTraining:state}),'recover').fatigue).toBeLessThan(80)})
 it('applies situation effects and character bonuses',()=>{const generated=createWeeklyTraining({position:'Центральный нападающий',week:3,fatigue:0});const choiceId=generated.situation?.choices[0].id??null;const result=completeTrainingSession(makeCareer({week:3,traits:['Самоуверенный','Лидер','Командный игрок'],weeklyTraining:generated}),choiceId);expect(result.coachTrust).toBeGreaterThan(65);expect(result.fatigue).toBeGreaterThan(0)})
 it('makes a volatile player lose more trust after arguing',()=>{const state={...createWeeklyTraining({position:'Центральный нападающий',week:3,fatigue:0}),situation:{id:'training-duel',title:'Конкурент задаёт темп',description:'Проверка характера',choices:[{id:'tilt',label:'Спорить',description:'Проверка',progressMultiplier:1,fatigueDelta:0,trustDelta:-3,moraleDelta:-2}]}};const calm=completeTrainingSession(makeCareer({week:3,weeklyTraining:state}), 'tilt');const volatile=completeTrainingSession(makeCareer({week:3,traits:['Вспыльчивый','Лидер','Командный игрок'],weeklyTraining:state}), 'tilt');expect(volatile.coachTrust).toBeLessThan(calm.coachTrust)})
 it('records an overall-rating increase with the week and reason',()=>{const skills={finishing:65,shooting:60,shotPower:60,speed:60,acceleration:60,dribbling:60,heading:60,weakFoot:60,shortPassing:60};const state=createWeeklyTraining({position:'Центральный нападающий',week:1,fatigue:0});const base=makeCareer({skills,ovr:calculateOvr(skills,'Центральный нападающий'),skillProgress:{dribbling:95,shortPassing:95,weakFoot:95},weeklyTraining:state,ratingHistory:[]});const result=completeTrainingSession(base,null);expect(result.ovr).toBeGreaterThan(base.ovr);expect(result.ratingHistory[result.ratingHistory.length-1]).toMatchObject({week:1,from:base.ovr,to:result.ovr,change:result.ovr-base.ovr})})
 it('uses team chemistry to offer different training situations',()=>{
  const base={position:'Центральный нападающий' as const,fatigue:0,coachTrust:65,form:65,ovr:56,appearances:4,traits:['Лидер','Хладнокровный','Командный игрок'] as [string,string,string],squad:'Молодёжная команда',lastMatch:null,trainingSituationHistory:[] as string[]}
  const lowIds=new Set<string>()
  const highIds=new Set<string>()
  for(let week=3;week<=90;week++){
   const low=createWeeklyTraining({...base,week,lifeState:{familyBond:60,friendship:60,teamChemistry:25,popularity:0,fanSupport:50,followers:36,socialPosts:[],lastPostWeek:0,pressReputation:50,pendingPressEvent:null,pressHistory:[],lastPressEventWeek:0,newsFeed:[],recentEventIds:[],eventCooldowns:{},lastEventWeek:0,pendingEvent:null,history:[]}})
   const high=createWeeklyTraining({...base,week,lifeState:{familyBond:60,friendship:60,teamChemistry:85,popularity:0,fanSupport:50,followers:36,socialPosts:[],lastPostWeek:0,pressReputation:50,pendingPressEvent:null,pressHistory:[],lastPressEventWeek:0,newsFeed:[],recentEventIds:[],eventCooldowns:{},lastEventWeek:0,pendingEvent:null,history:[]}})
   if(low.situation)lowIds.add(low.situation.id)
   if(high.situation)highIds.add(high.situation.id)
  }
  expect(lowIds).toContain('team-tension-drill')
  expect(highIds).toContain('team-combination-drill')
 })
 it('applies team chemistry changes from a training decision',()=>{
  const base=makeCareer({lifeState:{familyBond:65,friendship:65,teamChemistry:50,popularity:0,fanSupport:50,followers:36,socialPosts:[],lastPostWeek:0,pressReputation:50,pendingPressEvent:null,pressHistory:[],lastPressEventWeek:0,newsFeed:[],recentEventIds:[],eventCooldowns:{},lastEventWeek:0,pendingEvent:null,history:[]}})
  const weekly={...createWeeklyTraining({position:base.position,week:3,fatigue:0}),situation:{id:'captain-request',title:'Просьба капитана',description:'Проверка',choices:[{id:'help',label:'Помочь',description:'Работа с партнёрами',progressMultiplier:1,fatigueDelta:0,trustDelta:0,moraleDelta:0,teamChemistryDelta:8}]}}
  const result=completeTrainingSession({...base,week:3,weeklyTraining:weekly},'help')
  expect(result.lifeState?.teamChemistry).toBe(58)
  expect(result.weeklyTraining.outcome?.teamChemistryChange).toBe(8)
  expect(result.weeklyTraining.outcome?.description).toBe('Работа с партнёрами')
 })
 it('remembers resolved situations to prevent immediate repeats',()=>{const state=createWeeklyTraining({position:'Центральный нападающий',week:3,fatigue:0});const result=completeTrainingSession(makeCareer({week:3,weeklyTraining:state}),state.situation?.choices[0].id??null);expect(result.trainingSituationHistory).toContain(state.situation?.id)})
 it('rejects duplicate sessions',()=>{expect(()=>completeTrainingSession(makeCareer({trained:true}),null)).toThrow('уже завершена')})
})
