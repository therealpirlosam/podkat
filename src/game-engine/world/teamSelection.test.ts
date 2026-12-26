import {describe,expect,it} from 'vitest'
import {createFootballWorld} from './rplLeague'
import {assignPlayerToSelection,createTeamSelection,moveBenchPriority,normalizeTeamSelection} from './teamSelection'

describe('club tactical selection',()=>{
 it('creates a complete starting eleven and seven substitutes for every formation',()=>{
  const world=createFootballWorld('Зенит')
  for(const formation of ['4-3-3','4-2-3-1','3-5-2','4-4-2','3-4-3'] as const){
   const roster=world.rosters.zenit
   const selection=createTeamSelection(roster,formation)
   expect(selection.startingXI).toHaveLength(11)
   expect(selection.bench).toHaveLength(7)
   expect(new Set([...selection.startingXI,...selection.bench]).size).toBe(18)
   expect(selection.startingXI.map(id=>roster.find(player=>player.id===id)!.position).filter(position=>position==='Вратарь')).toHaveLength(1)
  }
 })
 it('keeps injured and suspended players out of both matchday groups',()=>{
  const world=createFootballWorld('Зенит')
  const roster=world.rosters.zenit.map((player,index)=>index===0?{...player,injuryWeeks:2}:index===2?{...player,suspensionMatches:1}:player)
  const selection=createTeamSelection(roster)
  expect(selection.startingXI).not.toContain(roster[0].id)
  expect(selection.bench).not.toContain(roster[0].id)
  expect(selection.startingXI).not.toContain(roster[2].id)
  expect(selection.bench).not.toContain(roster[2].id)
 })
 it('preserves valid saved choices and fills empty positions after migration',()=>{
  const world=createFootballWorld('Зенит')
  const roster=world.rosters.zenit
  const saved=createTeamSelection(roster,'4-2-3-1')
  const restored=normalizeTeamSelection(roster,{...saved,startingXI:saved.startingXI.slice(0,8),bench:saved.bench.slice(0,4)})
  expect(restored.formation).toBe('4-2-3-1')
  expect(restored.startingXI).toHaveLength(11)
  expect(restored.bench).toHaveLength(7)
  expect(restored.startingXI.slice(0,8)).toEqual(saved.startingXI.slice(0,8))
 })
 it('moves a substitute up and down in the manual priority order',()=>{const world=createFootballWorld('Зенит');const selection=createTeamSelection(world.rosters.zenit);const first=selection.bench[0];const second=selection.bench[1];const moved=moveBenchPriority(selection,second,'up');expect(moved.bench[0]).toBe(second);expect(moved.bench[1]).toBe(first);expect(moveBenchPriority(moved,second,'down').bench).toEqual(selection.bench)})
 it('swaps players between the starting eleven and bench without changing squad sizes',()=>{
  const world=createFootballWorld('Зенит')
  const roster=world.rosters.zenit
  const selection=createTeamSelection(roster)
  const starter=roster.find(player=>selection.startingXI.includes(player.id))!
  const bench=roster.find(player=>selection.bench.includes(player.id)&&player.position===starter.position)!
  const changed=assignPlayerToSelection(roster,selection,bench.id,'starter')
  expect(changed.startingXI).toContain(bench.id)
  expect(changed.bench).toContain(starter.id)
  expect(changed.startingXI).toHaveLength(11)
  expect(changed.bench).toHaveLength(7)
 })
})
