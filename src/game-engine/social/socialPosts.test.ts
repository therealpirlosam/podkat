import {describe,expect,it} from 'vitest'
import type {Career} from '../../domain/career/model'
import {createDefaultLifeState} from '../../domain/career/lifeState'
import {getSocialPostOptions,publishSocialPost} from './socialPosts'

function makeCareer(overrides:Partial<Career>={}):Career{
 return {...({week:4,trained:true,matchPlayed:false,events:[],morale:70,coachTrust:60,lifeState:createDefaultLifeState()} as unknown as Career),...overrides}
}
describe('player social posts',()=>{
 it('offers contextual match and training posts plus a personal post',()=>{
  const career=makeCareer({matchPlayed:true,lastMatch:{week:4,minutesPlayed:75} as unknown as Career['lastMatch']})
  const options=getSocialPostOptions(career)
  expect(options.map(item=>item.id)).toEqual(expect.arrayContaining(['match-humble','personal-provocative']))
  expect(options.some(item=>item.type==='training')).toBe(false)
  expect(options).toHaveLength(13)
 })
 it('offers a wider selection of distinct posts for each context',()=>{
  const training=getSocialPostOptions(makeCareer())
  const match=getSocialPostOptions(makeCareer({matchPlayed:true,lastMatch:{week:4,minutesPlayed:75} as unknown as Career['lastMatch']}))
  expect(training.filter(item=>item.type==='training')).toHaveLength(6)
  expect(training.filter(item=>item.type==='personal')).toHaveLength(6)
  expect(match.filter(item=>item.type==='match')).toHaveLength(7)
  expect(new Set(match.map(item=>item.caption)).size).toBe(match.length)
 })
 it('publishes one post, grows followers and records the post in career history',()=>{
  const updated=publishSocialPost(makeCareer(),'training-humble')
  expect(updated.lifeState?.socialPosts).toHaveLength(1)
  expect(updated.lifeState?.socialPosts[0]).toMatchObject({week:4,type:'training',tone:'humble'})
  expect(updated.lifeState?.followers).toBeGreaterThan(36)
  expect(updated.events[0].title).toBe('Новый пост в соцсетях')
  expect(updated.lifeState?.teamChemistry).toBe(52)
 })
 it('does not allow a second post in the same week',()=>{
  const first=publishSocialPost(makeCareer(),'personal-ambitious')
  expect(()=>publishSocialPost(first,'personal-humble')).toThrow('уже опубликовал пост')
 })
 it('does not offer a match post before a match has been played',()=>{
  expect(getSocialPostOptions(makeCareer()).some(item=>item.type==='match')).toBe(false)
 })
 it('keeps post history limited to the latest fifty posts',()=>{
  const career=makeCareer({lifeState:{...createDefaultLifeState(),socialPosts:Array.from({length:50},(_,i)=>({id:'old-'+i,week:i,type:'personal',caption:'x',tone:'humble',likes:1,comments:[],followersChange:0,summary:'x'}))}})
  const updated=publishSocialPost(career,'personal-humble')
  expect(updated.lifeState?.socialPosts).toHaveLength(50)
  expect(updated.lifeState?.socialPosts[0].id).toBe('post-4')
 })
})
