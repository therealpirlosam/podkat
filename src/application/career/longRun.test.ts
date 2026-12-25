import {describe,expect,it} from 'vitest'
import type {Career} from '../../domain/career/model'
import {advanceCareerWeek} from './advanceWeek'
import {completeTrainingSession,createWeeklyTraining} from '../../game-engine/training/trainingEngine'

function createCareer():Career{
 const skills:Record<string,number>={finishing:58,shooting:58,shotPower:58,speed:58,acceleration:58,dribbling:58,heading:58,weakFoot:58,shortPassing:58,stamina:58,strength:58,positioning:58,interceptions:58,marking:58,tackling:58,crossing:58,longPassing:58,agility:58}
 const career:Career={
  firstName:'Алексей',lastName:'Тестов',nationality:'Россия',city:'Калуга',position:'Центральный нападающий',foot:'Правая',origin:'Выпускник академии',
  traits:['Командный игрок','Лидер','Хладнокровный'],club:'Тестовый клуб',
  avatar:{hair:'Короткая',hairColor:'Тёмный',skin:'Средний',face:'Обычное',facialHair:'Без бороды',body:'Атлетичное'},
  skills,skillProgress:{},fatigue:0,ratingHistory:[{week:1,from:null,to:60,change:0,reason:'Стартовый рейтинг'}],trainingSituationHistory:[],
  weeklyTraining:createWeeklyTraining({position:'Центральный нападающий',week:1,fatigue:0}),squad:'Академия',week:1,age:16,
  stats:{speed:58,shooting:58,passing:58,dribbling:58,defending:58,physical:58,tactical:58},ovr:60,potential:85,form:65,morale:70,
  coachTrust:40,appearances:0,goals:0,assists:0,events:[],trained:false,matchPlayed:false,lastMatch:null,competitors:[]
 }
 return career
}

describe('30-week career balance simulation',()=>{
 it('keeps fatigue controlled and produces gradual skill and rating growth',()=>{
  let career=createCareer()
  let maxFatigue=0
  let recoveryWeeks=0
  let playedWeeks=0
  const initialSkills={...career.skills}
  for(let index=0;index<30;index++){
   const situation=career.weeklyTraining.situation
   const choiceId=situation?.choices[0]?.id??null
   career=completeTrainingSession(career,choiceId)
   if(career.weeklyTraining.plan.category==='Восстановление')recoveryWeeks++
   career={...career,fatigue:Math.min(100,career.fatigue+12),matchPlayed:true,appearances:career.appearances+1,lastMatch:{id:index+1,week:career.week,opponent:'Тестовый соперник',homeIsPlayer:true,homeScore:1,awayScore:0,outcome:'win',minutesPlayed:65,rating:7,playerGoals:0,playerAssists:0,timeline:[]}}
   maxFatigue=Math.max(maxFatigue,career.fatigue)
   playedWeeks++
   career=advanceCareerWeek(career,()=>index+1000).career
  }
  const improvedSkills=Object.keys(career.skills).filter(key=>career.skills[key]>initialSkills[key])
  expect(career.week).toBe(31)
  expect(playedWeeks).toBe(30)
  expect(maxFatigue).toBeLessThanOrEqual(100)
  expect(career.fatigue).toBeLessThan(72)
  expect(recoveryWeeks).toBeGreaterThan(0)
  expect(improvedSkills.length).toBeGreaterThan(0)
  expect(career.ovr).toBeGreaterThanOrEqual(60)
  expect(career.ratingHistory.length).toBeGreaterThan(1)
 })
})
