import {describe,expect,it} from 'vitest'
import {simulateMatch} from './simulateMatch'

const base={week:4,club:'Зенит',playerName:'Иван Тестов',position:'Центральный нападающий' as const,ovr:65,form:70,morale:70,fatigue:10,coachTrust:75,traits:[],squad:'Основной состав',skills:{finishing:65},homeIsPlayer:true,clubStrength:75,opponentStrength:70}

describe('player availability in match simulation',()=>{
 it('keeps an injured player out and reduces the injury timer by one matchweek',()=>{
  const result=simulateMatch({...base,injuryWeeks:2})
  expect(result.minutesPlayed).toBe(0)
  expect(result.injuryWeeks).toBe(1)
 })
 it('keeps a suspended player out and reduces the ban by one match',()=>{
  const result=simulateMatch({...base,suspensionMatches:1,yellowCards:2})
  expect(result.minutesPlayed).toBe(0)
  expect(result.suspensionMatches).toBe(0)
  expect(result.yellowCards).toBe(2)
 })
})
