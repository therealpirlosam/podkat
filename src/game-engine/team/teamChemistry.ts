export type TeamChemistryImpact = {
  teamStrengthDelta:number
  expectedGoalsDelta:number
  assistChanceDelta:number
  ratingDelta:number
  selectionDelta:number
  narrative:'positive'|'negative'|'neutral'
}

const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value))

/** Converts the social team-bond score into small, bounded match effects. 50 is neutral. */
export function getTeamChemistryImpact(value:number):TeamChemistryImpact{
 const chemistry=clamp(Number.isFinite(value)?value:50,0,100)
 const normalized=(chemistry-50)/50
 return {
  teamStrengthDelta:normalized*1.1,
  expectedGoalsDelta:normalized*0.28,
  assistChanceDelta:normalized*0.05,
  ratingDelta:normalized*0.18,
  selectionDelta:normalized*0.025,
  narrative:chemistry>=75?'positive':chemistry<=35?'negative':'neutral'
 }
}
