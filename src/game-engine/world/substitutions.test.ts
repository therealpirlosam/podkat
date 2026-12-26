import {describe,expect,it} from 'vitest'
import {createFootballWorld} from './rplLeague'
import {createTeamSelection} from './teamSelection'
import {getBenchDepthImpact,planAutomaticSubstitutions} from './substitutions'

describe('automatic match substitutions',()=>{
 it('uses up to five substitutes across no more than three windows',()=>{
  const world=createFootballWorld('Зенит')
  const roster=world.rosters.zenit
  const selection=createTeamSelection(roster,'4-3-3')
  const plan=planAutomaticSubstitutions(roster,selection,0)
  expect(plan.length).toBe(5)
  expect(new Set(plan.map(item=>item.minute)).size).toBeLessThanOrEqual(3)
  expect(plan.every(item=>selection.bench.includes(item.playerInId))).toBe(true)
  expect(plan.every(item=>selection.startingXI.includes(item.playerOutId))).toBe(true)
  expect(new Set(plan.map(item=>item.playerInId)).size).toBe(plan.length)
  expect(new Set(plan.map(item=>item.playerOutId)).size).toBe(plan.length)
 })
 it('uses the manager priority order when two substitutes can fill the same position',()=>{const world=createFootballWorld('Зенит');const roster=world.rosters.zenit;const selection=createTeamSelection(roster,'4-3-3');const attackers=selection.bench.filter(id=>roster.find(player=>player.id===id)?.position==='Нападающий');const ordered={...selection,bench:[...selection.bench.filter(id=>!attackers.includes(id)),attackers[1],attackers[0]]};const plan=planAutomaticSubstitutions(roster,ordered,-2);expect(plan[0].playerInId).toBe(attackers[1])})
 it('prioritizes tired or booked players for replacement',()=>{
  const world=createFootballWorld('Зенит')
  const roster=world.rosters.zenit
  const selection=createTeamSelection(roster,'4-3-3')
  const tiredId=selection.startingXI.find(id=>roster.find(player=>player.id===id)?.position==='Полузащитник')!
  const tired=roster.map(player=>player.id===tiredId?{...player,fitness:35,yellowCards:1}:player)
  const plan=planAutomaticSubstitutions(tired,selection,0)
  expect(plan.some(item=>item.playerOutId===tiredId)).toBe(true)
 })
 it('adjusts substitution choices to the match situation',()=>{
  const world=createFootballWorld('Зенит')
  const roster=world.rosters.zenit
  const selection=createTeamSelection(roster,'4-3-3')
  const trailing=planAutomaticSubstitutions(roster,selection,-2)
  const leading=planAutomaticSubstitutions(roster,selection,2)
  expect(trailing.some(item=>item.reason==='усилить атаку')).toBe(true)
  expect(leading.some(item=>item.reason==='сохранить преимущество')).toBe(true)
 })
 it('rewards stronger substitutes with a small squad-depth impact',()=>{
  const world=createFootballWorld('Зенит')
  const roster=world.rosters.zenit
  const selection=createTeamSelection(roster,'4-3-3')
  const stronger=roster.map(player=>selection.bench.includes(player.id)?{...player,overall:95,fitness:100}:player)
  expect(getBenchDepthImpact(stronger,selection)).toBeGreaterThan(0)
 })
})
