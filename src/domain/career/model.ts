import type { AvatarOptions, Position } from '../player/model'
import type { SimulatedMatch } from '../match/model'
import type { MatchSession } from '../match/session'
import type { PositionCompetitor } from '../club/model'
import type { FootballWorld } from '../world/model'

export type CareerStats = { speed:number; shooting:number; passing:number; dribbling:number; defending:number; physical:number; tactical:number }
export type EventItem = { id:number; week:number; title:string; description:string; kind:'match'|'training'|'career' }
export type LifeRelationship = 'family'|'friends'|'team'|'fans'
export type LifeEventEffect = { familyBond?:number; friendship?:number; teamChemistry?:number; popularity?:number; fanSupport?:number; morale?:number; fatigue?:number; coachTrust?:number }
export type LifeEventChoice = { id:string; label:string; description:string; effects:LifeEventEffect }
export type LifeEvent = { id:string; week:number; category:LifeRelationship; title:string; description:string; choices:LifeEventChoice[]; cooldownWeeks:number }
export type LifeEventHistoryItem = { id:string; week:number; title:string; choiceId?:string; choiceLabel:string; outcome:string }
export type SocialPostComment = { author:string; text:string }
export type SocialPost = { id:string; week:number; type:'match'|'training'|'personal'; caption:string; tone:'humble'|'ambitious'|'provocative'; likes:number; comments:SocialPostComment[]; followersChange:number; summary:string }
export type PressEventChoice = { id:string; label:string; description:string; effects:{pressReputation?:number;popularity?:number;fanSupport?:number;teamChemistry?:number;coachTrust?:number;morale?:number} }
export type PressEvent = { id:string; week:number; trigger:'provocative-post'|'strong-match'|'poor-match'; headline:string; journalist:string; question:string; choices:PressEventChoice[] }
export type PressHistoryItem = { id:string; week:number; headline:string; journalist:string; choiceLabel:string; outcome:string }
export type NewsCategory = 'match'|'fans'|'social'|'press'|'club'
export type NewsItem = { id:string; week:number; category:NewsCategory; source:string; headline:string; body:string; likes:number; comments:SocialPostComment[]; importance:'normal'|'major' }
export type LifeState = { familyBond:number; friendship:number; teamChemistry:number; popularity:number; fanSupport:number; followers:number; socialPosts:SocialPost[]; lastPostWeek:number; pressReputation:number; pendingPressEvent:PressEvent|null; pressHistory:PressHistoryItem[]; lastPressEventWeek:number; newsFeed:NewsItem[]; recentEventIds:string[]; eventCooldowns:Record<string,number>; lastEventWeek:number; pendingEvent:LifeEvent|null; history:LifeEventHistoryItem[] }
export type RatingHistoryItem = { week:number; from:number|null; to:number; change:number; reason:string }
export type TrainingChoice = { id:string; label:string; description:string; progressMultiplier:number; fatigueDelta:number; trustDelta:number; moraleDelta:number; teamChemistryDelta?:number }
export type TrainingSituation = { id:string; title:string; description:string; choices:TrainingChoice[] }
export type TrainingPlan = {
  week:number
  category:'Техника'|'Тактика'|'Физика'|'Игровая практика'|'Восстановление'
  title:string
  description:string
  intensity:1|2|3
  targetSkills:string[]
}
export type TrainingOutcome = { description:string; progressAdded:number; skillsImproved:string[]; fatigueChange:number; teamChemistryChange?:number }
export type WeeklyTrainingState = { plan:TrainingPlan; situation:TrainingSituation|null; completed:boolean; choiceId:string|null; outcome:TrainingOutcome|null }

/** Runtime career shape. New fields are migrated from older local saves. */
export type Career = {
  firstName:string; lastName:string; nationality:string; city:string; position:Position; foot:string; origin:string
  traits:[string,string,string]; club:string; avatar:AvatarOptions; skills:Record<string,number>
  skillProgress:Record<string,number>; fatigue:number; injuryWeeks?:number; suspensionMatches?:number; yellowCards?:number; weeklyTraining:WeeklyTrainingState
  ratingHistory:RatingHistoryItem[]; trainingSituationHistory:string[]; lifeState?:LifeState; world?:FootballWorld
  squad:string; week:number; age:number; stats:CareerStats; ovr:number; potential:number; form:number; morale:number
  coachTrust:number; appearances:number; goals:number; assists:number; events:EventItem[]
  trained:boolean; matchPlayed:boolean; lastMatch?:SimulatedMatch|null; activeMatchSession?:MatchSession|null; competitors:PositionCompetitor[]
}
