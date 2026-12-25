import {describe,expect,it} from 'vitest'
import type {Career} from '../../domain/career/model'
import {completeTrainingSession,createWeeklyTraining} from './trainingEngine'
const makeCareer=(overrides:Partial<Career>={}):Career=>{
 const base={firstName:'Алексей',lastName:'Тестов',nationality:'Россия',city:'Калуга',position:'Центральный нападающий' as const,foot:'Правая',origin:'Выпускник академии',traits:['Командный игрок','Лидер','Хладнокровный'] as [string,string,string],club:'Тестовый клуб',avatar:{hair:'Короткая',hairColor:'Тёмный',skin:'Средний',face:'Обычное',facialHair:'Без бороды',body:'Атлетичное'},skills:{finishing:60,shooting:60,dribbling:60,shortPassing:60,weakFoot:60,stamina:55,strength:55,acceleration:55},skillProgress:{},fatigue:0,weeklyTraining:createWeeklyTraining({position:'Центральный нападающий',week:1,fatigue:0}),squad:'Академия',week:1,age:16,stats:{speed:55,shooting:60,passing:55,dribbling:55,defending:40,physical:55,tactical:55},ovr:56,potential:80,form:65,morale:70,coachTrust:65,appearances:0,goals:0,assists:0,events:[],trained:false,matchPlayed:false,lastMatch:null,competitors:[]} satisfies Career
 return {...base,...overrides}
}
describe('weekly training plan',()=>{
 it('changes focus by week and position',()=>{expect(createWeeklyTraining({position:'Центральный нападающий',week:1,fatigue:0}).plan.category).toBe('Техника');expect(createWeeklyTraining({position:'Центральный нападающий',week:2,fatigue:0}).plan.targetSkills).toContain('positioning')})
 it('switches to recovery at high fatigue',()=>{expect(createWeeklyTraining({position:'Вратарь',week:4,fatigue:80}).plan.category).toBe('Восстановление')})
 it('offers contextual situations only on selected weeks',()=>{expect(createWeeklyTraining({position:'Центральный нападающий',week:1,fatigue:0}).situation).toBeNull();expect(createWeeklyTraining({position:'Центральный нападающий',week:3,fatigue:0}).situation?.id).toBe('training-duel')})
})
describe('training outcomes',()=>{
 it('accumulates skill progress rather than granting an automatic +1',()=>{const result=completeTrainingSession(makeCareer(),null);expect(result.skills.dribbling).toBe(60);expect(result.skillProgress.dribbling).toBeGreaterThan(0);expect(result.trained).toBe(true)})
 it('requires a choice for a contextual situation',()=>{const state=createWeeklyTraining({position:'Центральный нападающий',week:3,fatigue:0});expect(()=>completeTrainingSession(makeCareer({week:3,weeklyTraining:state}),null)).toThrow('Нужно выбрать реакцию')})
 it('raises a skill only after progress crosses 100',()=>{const state=createWeeklyTraining({position:'Центральный нападающий',week:1,fatigue:0});const result=completeTrainingSession(makeCareer({weeklyTraining:state,skillProgress:{dribbling:95,firstTouch:95,shortPassing:95}}),null);expect(result.skills.dribbling).toBe(61);expect(result.skillProgress.dribbling).toBeLessThan(100)})
 it('adds training load and reduces fatigue in recovery sessions',()=>{expect(completeTrainingSession(makeCareer(),null).fatigue).toBeGreaterThan(0);const state=createWeeklyTraining({position:'Центральный нападающий',week:4,fatigue:80});expect(completeTrainingSession(makeCareer({week:4,fatigue:80,weeklyTraining:state}),'recover').fatigue).toBeLessThan(80)})
 it('applies situation effects and character bonuses',()=>{const state=createWeeklyTraining({position:'Центральный нападающий',week:3,fatigue:0});const result=completeTrainingSession(makeCareer({week:3,traits:['Самоуверенный','Лидер','Командный игрок'],weeklyTraining:state}),'compete');expect(result.coachTrust).toBeGreaterThan(65);expect(result.fatigue).toBeGreaterThan(0)})
 it('rejects duplicate sessions',()=>{expect(()=>completeTrainingSession(makeCareer({trained:true}),null)).toThrow('уже завершена')})
})
