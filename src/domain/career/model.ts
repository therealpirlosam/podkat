import type { AvatarOptions, Position } from '../player/model'
import type { SimulatedMatch } from '../match/model'
import type { PositionCompetitor } from '../club/model'

export type CareerStats = { speed:number; shooting:number; passing:number; dribbling:number; defending:number; physical:number; tactical:number }
export type EventItem = { id:number; week:number; title:string; description:string; kind:'match'|'training'|'career' }
export type RatingHistoryItem = { week:number; from:number|null; to:number; change:number; reason:string }
export type TrainingChoice = { id:string; label:string; description:string; progressMultiplier:number; fatigueDelta:number; trustDelta:number; moraleDelta:number }
export type TrainingSituation = { id:string; title:string; description:string; choices:TrainingChoice[] }
export type TrainingPlan = {
  week:number
  category:'Техника'|'Тактика'|'Физика'|'Игровая практика'|'Восстановление'
  title:string
  description:string
  intensity:1|2|3
  targetSkills:string[]
}
export type TrainingOutcome = { description:string; progressAdded:number; skillsImproved:string[]; fatigueChange:number }
export type WeeklyTrainingState = { plan:TrainingPlan; situation:TrainingSituation|null; completed:boolean; choiceId:string|null; outcome:TrainingOutcome|null }

/** Runtime career shape. New fields are migrated from older local saves. */
export type Career = {
  firstName:string; lastName:string; nationality:string; city:string; position:Position; foot:string; origin:string
  traits:[string,string,string]; club:string; avatar:AvatarOptions; skills:Record<string,number>
  skillProgress:Record<string,number>; fatigue:number; weeklyTraining:WeeklyTrainingState
  ratingHistory:RatingHistoryItem[]; trainingSituationHistory:string[]
  squad:string; week:number; age:number; stats:CareerStats; ovr:number; potential:number; form:number; morale:number
  coachTrust:number; appearances:number; goals:number; assists:number; events:EventItem[]
  trained:boolean; matchPlayed:boolean; lastMatch?:SimulatedMatch|null; competitors:PositionCompetitor[]
}
