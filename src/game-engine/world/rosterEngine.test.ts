import {describe,expect,it} from 'vitest'
import {createFootballWorld} from './rplLeague'
import {ageRostersForNewSeason,attachCareerPlayer,createClubRoster,developClubRosters,getSquadStrength} from './rosterEngine'

describe('club squads and player development',()=>{
 it('generates 23 deterministic players with a balanced position distribution for every club',()=>{
  const world=createFootballWorld('Зенит')
  expect(Object.keys(world.rosters)).toHaveLength(16)
  for(const club of world.clubs){
   const roster=world.rosters[club.id]
   expect(roster).toHaveLength(23)
   expect(roster.filter(p=>p.position==='Вратарь')).toHaveLength(2)
   expect(roster.filter(p=>p.position==='Защитник')).toHaveLength(7)
   expect(roster.filter(p=>p.position==='Полузащитник')).toHaveLength(8)
   expect(roster.filter(p=>p.position==='Нападающий')).toHaveLength(6)
   expect(new Set(roster.map(p=>p.id)).size).toBe(23)
   expect(roster.every(p=>p.overall>=52&&p.overall<=88&&p.potential>=p.overall)).toBe(true)
  }
  expect(createClubRoster(world.clubs[0])).toEqual(createClubRoster(world.clubs[0]))
 })
 it('keeps the academy career player in the club roster without changing first-team strength',()=>{
  const world=createFootballWorld('Зенит')
  const before=getSquadStrength(world.rosters.zenit)
  const withPlayer=attachCareerPlayer(world,'Зенит',{firstName:'Иван',lastName:'Тестов',age:16,position:'Центральный нападающий',overall:55,potential:86,form:65,fatigue:10,appearances:0,goals:0,assists:0,squadLevel:'Академия'})
  expect(withPlayer.rosters.zenit).toHaveLength(24)
  expect(withPlayer.rosters.zenit.find(p=>p.isCareerPlayer)).toMatchObject({firstName:'Иван',squadLevel:'Академия',overall:55})
  expect(getSquadStrength(withPlayer.rosters.zenit)).toBe(before)
 })
 it('uses first-team ratings to calculate team strength and ignores youth players',()=>{
  const world=createFootballWorld('Спартак')
  const roster=world.rosters.spartak
  const baseline=getSquadStrength(roster)
  const youth=attachCareerPlayer(world,'Спартак',{firstName:'Молодой',lastName:'Игрок',age:16,position:'Центральный нападающий',overall:99,potential:99,form:100,fatigue:0,appearances:0,goals:0,assists:0,squadLevel:'Академия'})
  expect(getSquadStrength(youth.rosters.spartak)).toBe(baseline)
 })
 it('removes injured and suspended players from the starting eleven and club strength',()=>{
  const world=createFootballWorld('Зенит')
  const roster=world.rosters.zenit
  const baseline=getSquadStrength(roster)
  const topDefenders=roster.filter(player=>player.position==='Защитник').sort((a,b)=>b.overall-a.overall).slice(0,2)
  const unavailable=roster.map(player=>player.id===topDefenders[0].id?{...player,injuryWeeks:2}:player.id===topDefenders[1].id?{...player,suspensionMatches:1}:player)
  expect(getSquadStrength(unavailable)).toBeLessThan(baseline)
 })
 it('reduces injury and suspension timers after the next league match',()=>{
  const world=createFootballWorld('Зенит')
  const roster=world.rosters.zenit.map((player,index)=>index===2?{...player,injuryWeeks:2}:index===3?{...player,suspensionMatches:2}:player)
  const updated=developClubRosters({...world,rosters:{...world.rosters,zenit:roster}},world.fixtures.filter(fixture=>fixture.round===1).map(fixture=>({...fixture,played:true,homeScore:1,awayScore:0})))
  expect(updated.zenit.find(player=>player.id===roster[2].id)?.injuryWeeks).toBe(1)
  expect(updated.zenit.find(player=>player.id===roster[3].id)?.suspensionMatches).toBe(1)
 })
 it('raises team strength when the first-team player ratings improve',()=>{
  const world=createFootballWorld('Зенит')
  const roster=world.rosters.zenit
  const baseline=getSquadStrength(roster)
  const improved=roster.map(player=>({...player,overall:player.overall+5}))
  expect(getSquadStrength(improved)).toBeCloseTo(baseline+5,5)
 })
 it('develops players independently after a completed matchday',()=>{
  const world=createFootballWorld('Краснодар')
  const round=world.fixtures.filter(f=>f.round===1).map(f=>({...f,played:true,homeScore:2,awayScore:0}))
  const rosters=developClubRosters(world,round)
  const roster=rosters.zenit
  expect(roster.filter(p=>p.appearances===1)).toHaveLength(11)
  expect(roster.filter(p=>p.appearances===0)).toHaveLength(12)
  expect(roster.every(p=>p.form>=25&&p.form<=100&&p.fitness>=35&&p.fitness<=100)).toBe(true)
  expect(rosters).not.toEqual(world.rosters);expect(rosters.zenit.reduce((sum,p)=>sum+p.goals,0)).toBe(2);expect(rosters.zenit.reduce((sum,p)=>sum+p.appearances,0)).toBe(11)
 })
 it('improves young players gradually without exceeding their potential',()=>{
  let world=createFootballWorld('Зенит')
  const candidate=world.rosters.zenit.find(player=>player.age<=21&&player.potential>player.overall)!
  const original=candidate.overall
  for(let round=0;round<35;round++){
   const fixtures=world.fixtures.filter(fixture=>fixture.round===world.currentRound).map(fixture=>({...fixture,played:true,homeScore:1,awayScore:0}))
   const rosters=developClubRosters(world,fixtures)
   world={...world,rosters,currentRound:world.currentRound+1}
  }
  const developed=world.rosters.zenit.find(player=>player.id===candidate.id)!
  expect(developed.overall).toBeGreaterThan(original)
  expect(developed.overall).toBeLessThanOrEqual(developed.potential)
 })
 it('ages players and restores fitness between seasons',()=>{
  const world=createFootballWorld('ЦСКА')
  const aged=ageRostersForNewSeason(world.rosters)
  expect(aged.cska[0].age).toBe(world.rosters.cska[0].age+1)
  expect(aged.cska[0].fitness).toBeGreaterThanOrEqual(world.rosters.cska[0].fitness)
 })
})
