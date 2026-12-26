import {describe,expect,it} from 'vitest'
import type {Career} from '../../domain/career/model'
import {createDefaultLifeState} from '../../domain/career/lifeState'
import {maybeCreatePressEvent,resolvePressEvent} from './pressOffice'

function makeCareer(overrides:Partial<Career>={}):Career{
 return {...({week:8,appearances:5,coachTrust:60,morale:70,events:[],lifeState:{...createDefaultLifeState(),popularity:10,followers:80,socialPosts:[{id:'post-8',week:8,type:'personal',caption:'x',tone:'provocative',likes:20,comments:[],followersChange:3,summary:'x'}]}} as unknown as Career),...overrides}
}
describe('press office',()=>{
 it('does not contact an unknown player without a news hook',()=>{
  const career=makeCareer({lifeState:createDefaultLifeState()})
  expect(maybeCreatePressEvent(career).lifeState?.pendingPressEvent).toBeNull()
 })
 it('asks about a provocative post after the player gains a public profile',()=>{
  const updated=maybeCreatePressEvent(makeCareer())
  expect(updated.lifeState?.pendingPressEvent?.trigger).toBe('provocative-post')
  expect(updated.lifeState?.lastPressEventWeek).toBe(8)
 })
 it('applies the selected response and records press history once',()=>{
  const pending=maybeCreatePressEvent(makeCareer())
  const updated=resolvePressEvent(pending,'explain')
  expect(updated.lifeState?.pressReputation).toBe(53)
  expect(updated.coachTrust).toBe(62)
  expect(updated.lifeState?.pendingPressEvent).toBeNull()
  expect(updated.lifeState?.pressHistory[0].choiceLabel).toBe('Объяснить свою позицию')
  expect(updated.events[0].title).toBe('Комментарий для прессы')
  expect(resolvePressEvent(updated,'explain')).toBe(updated)
 })
 it('unlocks a media question after a standout match, not before the experience threshold',()=>{
  const career=makeCareer({lifeState:{...createDefaultLifeState(),popularity:14,followers:80},lastMatch:{week:8,rating:8.4,minutesPlayed:90} as unknown as Career['lastMatch']})
  expect(maybeCreatePressEvent(career).lifeState?.pendingPressEvent?.trigger).toBe('strong-match')
  const inexperienced=makeCareer({appearances:2,lifeState:{...createDefaultLifeState(),popularity:30,followers:200},lastMatch:{week:8,rating:9,minutesPlayed:90} as unknown as Career['lastMatch']})
  expect(maybeCreatePressEvent(inexperienced).lifeState?.pendingPressEvent).toBeNull()
 })
 it('keeps a cooldown between journalist contacts',()=>{
  const career=makeCareer({lifeState:{...makeCareer().lifeState!,lastPressEventWeek:7,pendingPressEvent:null}})
  expect(maybeCreatePressEvent(career).lifeState?.pendingPressEvent).toBeNull()
 })
})
