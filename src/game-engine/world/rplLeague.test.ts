import {describe,expect,it} from 'vitest'
import type { SimulatedMatch } from '../../domain/match/model'
import {createFootballWorld,getLeagueClub,getPlayerLeagueFixture,resolveLeagueClubId,simulateLeagueRound,startNextLeagueSeason} from './rplLeague'

describe('RPL world simulation',()=>{
 it('creates a 16-club double round-robin season with 30 rounds and 240 fixtures',()=>{
  const world=createFootballWorld('Зенит')
  expect(world.clubs).toHaveLength(16)
  expect(world.fixtures).toHaveLength(240)
  expect(new Set(world.fixtures.map(x=>x.round))).toHaveProperty('size',30)
  for(let round=1;round<=30;round++){
   const games=world.fixtures.filter(x=>x.round===round)
   expect(games).toHaveLength(8)
   expect(new Set(games.flatMap(x=>[x.homeClubId,x.awayClubId])).size).toBe(16)
  }
 })
 it('assigns tactical formations, a starting eleven and a seven-player bench to every club',()=>{const world=createFootballWorld('Зенит');expect(Object.keys(world.teamSelections)).toHaveLength(16);expect(new Set(Object.values(world.teamSelections).map(selection=>selection.formation)).size).toBe(5);for(const club of world.clubs){const selection=world.teamSelections[club.id];expect(selection.startingXI).toHaveLength(11);expect(selection.bench).toHaveLength(7);expect(new Set([...selection.startingXI,...selection.bench]).size).toBe(18)}})
 it('plays every opponent home and away across the season',()=>{
  const world=createFootballWorld('Спартак')
  const zenitHome=world.fixtures.filter(x=>x.homeClubId==='zenit'&&x.awayClubId==='spartak')
  const spartakHome=world.fixtures.filter(x=>x.homeClubId==='spartak'&&x.awayClubId==='zenit')
  expect(zenitHome).toHaveLength(1)
  expect(spartakHome).toHaveLength(1)
 })
 it('resolves all clubs available to the career creator and both Dynamo sides',()=>{
  expect(resolveLeagueClubId('Динамо')).toBe('dynamo-moscow')
  expect(resolveLeagueClubId('Динамо (Махачкала)')).toBe('dynamo-makhachkala')
  expect(resolveLeagueClubId('ЦСКА')).toBe('cska')
  expect(()=>resolveLeagueClubId('Несуществующий клуб')).toThrow()
 })
 it('uses the player match score in the league table and simulates all other games',()=>{
  const world=createFootballWorld('Зенит')
  const fixture=getPlayerLeagueFixture(world,'Зенит')!
  const homeIsPlayer=fixture.homeClubId==='zenit'
  const result:SimulatedMatch={id:1,week:1,opponent:getLeagueClub(world,homeIsPlayer?fixture.awayClubId:fixture.homeClubId).name,homeIsPlayer,homeScore:homeIsPlayer?3:1,awayScore:homeIsPlayer?1:3,outcome:'win',minutesPlayed:90,rating:8.1,playerGoals:1,playerAssists:0,timeline:[]}
  const updated=simulateLeagueRound(world,'Зенит',result)
  expect(updated.currentRound).toBe(2)
  expect(updated.fixtures.filter(x=>x.round===1&&x.played)).toHaveLength(8)
  const zenit=updated.table.find(x=>x.clubId==='zenit')!
  expect(zenit).toMatchObject({played:1,wins:1,points:3,goalsFor:3,goalsAgainst:1})
 })
 it('simulates a skipped player fixture as a normal club match',()=>{
  const world=createFootballWorld('Акрон')
  const updated=simulateLeagueRound(world,'Акрон')
  const akron=updated.table.find(x=>x.clubId==='akron')!
  expect(akron.played).toBe(1)
  expect(updated.fixtures.filter(x=>x.round===1&&x.played)).toHaveLength(8)
 })
 it('produces reproducible results for the same world seed',()=>{
  const world=createFootballWorld('Краснодар')
  const a=simulateLeagueRound(world,'Краснодар')
  const b=simulateLeagueRound(world,'Краснодар')
  expect(a.fixtures.filter(x=>x.round===1)).toEqual(b.fixtures.filter(x=>x.round===1))
  expect(a.table).toEqual(b.table)
 })
 it('starts a new season and preserves the previous champion and table',()=>{
  let world=createFootballWorld('Родина')
  for(let i=0;i<30;i++)world=simulateLeagueRound(world,'Родина')
  expect(world.currentRound).toBe(31)
  const champion=world.table[0].clubId
  const next=startNextLeagueSeason(world)
  expect(next.season).toBe(2)
  expect(next.currentRound).toBe(1)
  expect(next.previousSeasonChampion).toBe(getLeagueClub(world,champion).name)
  expect(next.previousSeasonTable).toEqual(world.table)
  expect(next.table.every(row=>row.played===0)).toBe(true)
  expect(next.rosters.zenit[0].age).toBe(world.rosters.zenit[0].age+1)
  expect(next.rosters.zenit[0].appearances).toBe(world.rosters.zenit[0].appearances)
 })
})
