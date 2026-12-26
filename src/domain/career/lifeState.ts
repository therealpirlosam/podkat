import type { LifeState } from './model'

export function createDefaultLifeState():LifeState{
 return {familyBond:65,friendship:65,teamChemistry:50,popularity:0,fanSupport:50,followers:36,socialPosts:[],lastPostWeek:0,recentEventIds:[],eventCooldowns:{},lastEventWeek:0,pendingEvent:null,history:[]}
}
