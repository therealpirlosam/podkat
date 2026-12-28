import type { Career, CareerStats } from '../../domain/career/model'
import type { Position } from '../../domain/player/model'
import type { PositionCompetitor } from '../../domain/club/model'
import { FIELD_SKILLS, GOALKEEPER_SKILLS } from '../../data/playerSkills'
import { createDefaultLifeState } from '../../domain/career/lifeState'
import { createFootballWorld } from '../../game-engine/world/rplLeague'
import { attachCareerPlayer } from '../../game-engine/world/rosterEngine'
import { normalizeTeamSelection } from '../../game-engine/world/teamSelection'
import { DEFAULT_FORMATION } from '../../domain/world/tactics'

export const CAREER_STORAGE_KEY = 'podkat-career-v8'
export const PREVIOUS_CAREER_STORAGE_KEY = 'podkat-career-v7'
export const SECOND_PREVIOUS_CAREER_STORAGE_KEY = 'podkat-career-v6'
export const THIRD_PREVIOUS_CAREER_STORAGE_KEY = 'podkat-career-v5'
export const FOURTH_PREVIOUS_CAREER_STORAGE_KEY = 'podkat-career-v4'
export const FIFTH_PREVIOUS_CAREER_STORAGE_KEY = 'podkat-career-v3'
export const SIXTH_PREVIOUS_CAREER_STORAGE_KEY = 'podkat-career-v2'
export const LEGACY_CAREER_STORAGE_KEY = 'podkat-career-v1'
export const CAREER_SCHEMA_VERSION = 8

type LegacyCareer = Partial<Career> & { position?:string; stats?:CareerStats; skills?:Record<string,number> }
type MigrationDependencies = {
 calculateOvr:(skills:Record<string,number>,position:Position)=>number
 createPositionCompetition:(position:Position,playerOvr:number)=>PositionCompetitor[]
 createWeeklyTraining:(career:Pick<Career,'position'|'week'|'fatigue'>,completed?:boolean)=>Career['weeklyTraining']
}
const defaultAvatar:Career['avatar']={hair:'Короткая',hairColor:'Тёмный',skin:'Средний',face:'Обычное',facialHair:'Без бороды',body:'Атлетичное'}
const validPositions:Position[]=['Вратарь','Центральный защитник','Левый защитник','Правый защитник','Опорный полузащитник','Центральный полузащитник','Атакующий полузащитник','Левый вингер','Правый вингер','Центральный нападающий']
const legacyPositionMap:Record<string,Position>={'Нападающий':'Центральный нападающий','Вингер':'Правый вингер','Защитник':'Центральный защитник'}
function isRecord(value:unknown):value is Record<string,unknown>{return typeof value==='object'&&value!==null&&!Array.isArray(value)}

function normalizeCareer(old:LegacyCareer,deps:MigrationDependencies):Career|null{
 if(!old.firstName||!old.lastName||!old.club)return null
 const position=old.position&&validPositions.includes(old.position as Position)?old.position as Position:legacyPositionMap[old.position||'']||'Центральный нападающий'
 const allSkills=[...FIELD_SKILLS,...GOALKEEPER_SKILLS]
 const skills:Record<string,number>={...Object.fromEntries(allSkills.map(([key])=>[key,40])),...(old.skills||{})}
 if(!old.skills&&old.stats){skills.speed=old.stats.speed;skills.shooting=old.stats.shooting;skills.shortPassing=old.stats.passing;skills.dribbling=old.stats.dribbling;skills.tackling=old.stats.defending;skills.strength=old.stats.physical;skills.positioning=old.stats.tactical}
 const stats:CareerStats=old.stats||{speed:skills.speed,shooting:skills.shooting,passing:skills.shortPassing,dribbling:skills.dribbling,defending:skills.tackling,physical:skills.strength,tactical:skills.positioning}
 const ovr=old.ovr??Math.max(50,Math.min(60,deps.calculateOvr(skills,position)))
 const normalized={...old,nationality:old.nationality||'Россия',position,avatar:old.avatar||defaultAvatar,skills,stats,coachTrust:old.coachTrust??(old.squad==='Молодёжная команда'?62:58),lastMatch:old.lastMatch?{...old.lastMatch,timeline:old.lastMatch.timeline||[]}:null,competitors:old.competitors||deps.createPositionCompetition(position,ovr),ovr} as Career
 const fatigue=typeof old.fatigue==='number'?Math.max(0,Math.min(100,old.fatigue)):0
 const injuryWeeks=typeof old.injuryWeeks==='number'?Math.max(0,Math.min(12,old.injuryWeeks)):0
 const suspensionMatches=typeof old.suspensionMatches==='number'?Math.max(0,Math.min(5,old.suspensionMatches)):0
 const yellowCards=typeof old.yellowCards==='number'?Math.max(0,Math.min(3,old.yellowCards)):0
 const ratingHistory=Array.isArray(old.ratingHistory)?old.ratingHistory:[{week:old.week||1,from:null,to:ovr,change:0,reason:'История начата с текущего рейтинга'}]
 const trainingSituationHistory=Array.isArray(old.trainingSituationHistory)?old.trainingSituationHistory:[]
 const lifeState=old.lifeState&&typeof old.lifeState==='object'?{...createDefaultLifeState(),...old.lifeState}:createDefaultLifeState()
 const skillProgress=old.skillProgress&&typeof old.skillProgress==='object'?old.skillProgress:{}
 const completed=Boolean(old.trained||old.matchPlayed)
 const weeklyTraining=old.weeklyTraining?.plan
  ? {...old.weeklyTraining,completed:old.weeklyTraining.completed||completed,situation:completed?null:old.weeklyTraining.situation}
  : deps.createWeeklyTraining({...normalized,fatigue},completed)
 const baseWorld=old.world&&typeof old.world==='object'?old.world:createFootballWorld(old.club)
 const generatedWorld=createFootballWorld(old.club,baseWorld.season??1,{champion:baseWorld.previousSeasonChampion,table:baseWorld.previousSeasonTable})
 const migratedRosters=Object.fromEntries(generatedWorld.clubs.map(club=>[club.id,(baseWorld.rosters?.[club.id]?.length?baseWorld.rosters[club.id]:generatedWorld.rosters[club.id]).map(player=>({...player,injuryWeeks:player.injuryWeeks??0,suspensionMatches:player.suspensionMatches??0,yellowCards:player.yellowCards??0}))]))
 const teamSelections=Object.fromEntries(generatedWorld.clubs.map(club=>[club.id,normalizeTeamSelection(migratedRosters[club.id],baseWorld.teamSelections?.[club.id],baseWorld.teamSelections?.[club.id]?.formation??DEFAULT_FORMATION)]))
 const worldWithRosters={...generatedWorld,...baseWorld,rosters:migratedRosters,teamSelections}
 const world=attachCareerPlayer(worldWithRosters,old.club,{firstName:normalized.firstName,lastName:normalized.lastName,age:normalized.age,position:normalized.position,overall:normalized.ovr,potential:normalized.potential??72,form:normalized.form??65,fatigue,injuryWeeks,suspensionMatches,yellowCards,appearances:normalized.appearances??0,goals:normalized.goals??0,assists:normalized.assists??0,squadLevel:normalized.squad})
 return {...normalized,fatigue,injuryWeeks,suspensionMatches,yellowCards,skillProgress,weeklyTraining,ratingHistory,trainingSituationHistory,lifeState,world,activeMatchSession:old.activeMatchSession??null}
}
function decodeVersionedSave(value:unknown,version:number):Career|null{
 if(!isRecord(value)||value.schemaVersion!==version||!isRecord(value.career))return null
 const career=value.career as unknown as Career
 if(typeof career.firstName!=='string'||typeof career.lastName!=='string'||typeof career.club!=='string')return null
 return career
}
/** Loads v8, then migrates v7 through v1 while retaining recovery backups. */
export function loadCareer(storage:Storage,deps:MigrationDependencies):Career|null{
 let currentRaw:string|null
 try{currentRaw=storage.getItem(CAREER_STORAGE_KEY)}catch{return null}
 if(currentRaw){try{const current=decodeVersionedSave(JSON.parse(currentRaw) as unknown,CAREER_SCHEMA_VERSION);if(current)return normalizeCareer(current,deps)}catch{/* Try retained backups below. */}}
 for(const [key,version] of [[PREVIOUS_CAREER_STORAGE_KEY,7],[SECOND_PREVIOUS_CAREER_STORAGE_KEY,6],[THIRD_PREVIOUS_CAREER_STORAGE_KEY,5],[FOURTH_PREVIOUS_CAREER_STORAGE_KEY,4],[FIFTH_PREVIOUS_CAREER_STORAGE_KEY,3],[SIXTH_PREVIOUS_CAREER_STORAGE_KEY,2],[LEGACY_CAREER_STORAGE_KEY,1]] as const){
  try{
   const raw=storage.getItem(key)
   if(!raw)continue
   const parsed=JSON.parse(raw) as unknown
   const legacy=version>=2?decodeVersionedSave(parsed,version):isRecord(parsed)?parsed as LegacyCareer:null
   if(!legacy)continue
   return normalizeCareer(legacy,deps)
  }catch{/* A damaged backup must not block another recovery source. */}
 }
 return null
}
export function saveCareer(storage:Storage,career:Career):void{
 storage.setItem(CAREER_STORAGE_KEY,JSON.stringify({schemaVersion:CAREER_SCHEMA_VERSION,career}))
}
/** Called only after the user explicitly confirms starting a new career. */
export function clearCareer(storage:Storage):void{
 storage.removeItem(CAREER_STORAGE_KEY)
 storage.removeItem(PREVIOUS_CAREER_STORAGE_KEY)
 storage.removeItem(SECOND_PREVIOUS_CAREER_STORAGE_KEY)
 storage.removeItem(THIRD_PREVIOUS_CAREER_STORAGE_KEY)
 storage.removeItem(FOURTH_PREVIOUS_CAREER_STORAGE_KEY)
 storage.removeItem(FIFTH_PREVIOUS_CAREER_STORAGE_KEY)
 storage.removeItem(SIXTH_PREVIOUS_CAREER_STORAGE_KEY)
 storage.removeItem(LEGACY_CAREER_STORAGE_KEY)
}
