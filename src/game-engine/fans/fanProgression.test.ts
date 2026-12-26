import {describe,expect,it} from 'vitest'
import type {Career} from '../../domain/career/model'
import type {SimulatedMatch} from '../../domain/match/model'
import {createDefaultLifeState} from '../../domain/career/lifeState'
import {getFanMatchImpact,updateFanProfileAfterMatch} from './fanProgression'

function career(overrides:Partial<Career>={}):Career{
 return {...({week:4,appearances:0,events:[],lifeState:createDefaultLifeState()} as unknown as Career),...overrides}
}
function match(overrides:Partial<SimulatedMatch>={}):SimulatedMatch{
 return {...({id:1,week:4,opponent:'Соперник',homeIsPlayer:true,homeScore:2,awayScore:0,outcome:'win',minutesPlayed:75,rating:8.2,playerGoals:1,playerAssists:1,timeline:[]} as SimulatedMatch),...overrides}
}
describe('fan popularity progression',()=>{
 it('grows local popularity after a debut and a strong contribution',()=>{
  const impact=getFanMatchImpact(career(),match())
  expect(impact.popularityChange).toBe(5)
  expect(impact.supportChange).toBe(6)
 })
 it('does not create popularity for a player who did not play',()=>{
  expect(getFanMatchImpact(career(),match({minutesPlayed:0,rating:null}))).toMatchObject({popularityChange:0,supportChange:0})
  const unchanged=updateFanProfileAfterMatch(career(),match({minutesPlayed:0,rating:null}))
  expect(unchanged.lifeState?.popularity).toBe(0)
 })
 it('reacts to a poor performance without destroying popularity',()=>{
  const impact=getFanMatchImpact(career({appearances:10}),match({outcome:'loss',rating:5.2,playerGoals:0,playerAssists:0}))
  expect(impact.popularityChange).toBe(0)
  expect(impact.supportChange).toBe(-4)
 })
 it('keeps popularity and support within zero to one hundred',()=>{
  const player=career({appearances:10,lifeState:{...createDefaultLifeState(),popularity:99,fanSupport:99}})
  const updated=updateFanProfileAfterMatch(player,match())
  expect(updated.lifeState?.popularity).toBe(100)
  expect(updated.lifeState?.fanSupport).toBe(100)
 })
});
