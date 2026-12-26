import {describe,expect,it} from 'vitest'
import {getTeamChemistryImpact} from './teamChemistry'

describe('team chemistry match impact',()=>{
 it('keeps neutral chemistry neutral',()=>{
  expect(getTeamChemistryImpact(50)).toEqual({teamStrengthDelta:0,expectedGoalsDelta:0,assistChanceDelta:0,ratingDelta:0,selectionDelta:0,narrative:'neutral'})
 })
 it('rewards strong team relationships with small positive effects',()=>{
  const impact=getTeamChemistryImpact(100)
  expect(impact.narrative).toBe('positive')
  expect(impact.teamStrengthDelta).toBeCloseTo(1.1)
  expect(impact.expectedGoalsDelta).toBeCloseTo(.28)
  expect(impact.assistChanceDelta).toBeCloseTo(.05)
  expect(impact.ratingDelta).toBeCloseTo(.18)
  expect(impact.selectionDelta).toBeCloseTo(.025)
 })
 it('penalizes very low chemistry without overwhelming the match model',()=>{
  const impact=getTeamChemistryImpact(0)
  expect(impact.narrative).toBe('negative')
  expect(impact.teamStrengthDelta).toBeCloseTo(-1.1)
  expect(impact.expectedGoalsDelta).toBeCloseTo(-.28)
  expect(impact.assistChanceDelta).toBeCloseTo(-.05)
  expect(impact.ratingDelta).toBeCloseTo(-.18)
 })
 it('clamps invalid and out-of-range values safely',()=>{
  expect(getTeamChemistryImpact(150)).toEqual(getTeamChemistryImpact(100))
  expect(getTeamChemistryImpact(-20)).toEqual(getTeamChemistryImpact(0))
  expect(getTeamChemistryImpact(Number.NaN)).toEqual(getTeamChemistryImpact(50))
 })
});
