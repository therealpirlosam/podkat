import type { ClubPlayer, ClubTeamSelection, FootballWorld, LeagueClub, SquadPosition } from '../../domain/world/model'
import { getFormation, normalizeTeamSelection } from './teamSelection'

const FIRST_NAMES=['Александр','Максим','Артём','Иван','Даниил','Михаил','Егор','Кирилл','Матвей','Роман','Никита','Дмитрий','Тимур','Лев','Илья','Сергей','Андрей','Руслан','Марк','Георгий','Али','Эмиль','Ярослав','Павел','Антон','Владислав','Денис','Фёдор','Константин','Богдан','Амир','Давид']
const LAST_NAMES=['Соколов','Кузнецов','Попов','Лебедев','Козлов','Новиков','Морозов','Петров','Волков','Соловьёв','Васильев','Зайцев','Павлов','Семёнов','Голубев','Виноградов','Беляев','Тарасов','Комаров','Орлов','Медведев','Фёдоров','Михайлов','Андреев','Николаев','Гусев','Баранов','Осипов','Жуков','Киселёв','Макаров','Ершов','Захаров','Сергеев','Борисов','Яковлев']
const POSITIONS:SquadPosition[]=['Вратарь','Вратарь','Защитник','Защитник','Защитник','Защитник','Защитник','Защитник','Защитник','Полузащитник','Полузащитник','Полузащитник','Полузащитник','Полузащитник','Полузащитник','Полузащитник','Полузащитник','Нападающий','Нападающий','Нападающий','Нападающий','Нападающий','Нападающий']
function hash(value:string):number{let result=2166136261;for(let i=0;i<value.length;i++){result^=value.charCodeAt(i);result=Math.imul(result,16777619)}return result>>>0}
function randomFor(seed:number):()=>number{let state=seed>>>0;return ()=>{state=(state+0x6D2B79F5)|0;let value=state;value=Math.imul(value^(value>>>15),value|1);value^=value+Math.imul(value^(value>>>7),value|61);return ((value^(value>>>14))>>>0)/4294967296}}
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value))

export function createClubRoster(club:LeagueClub):ClubPlayer[]{
 const random=randomFor(hash(club.id+'-rpl-roster-2026'))
 return POSITIONS.map((position,index)=>{
  const age=18+Math.floor(random()*17)
  const overall=clamp(Math.round(club.strength+(random()-.5)*20+(position==='Вратарь'?-1:0)),52,88)
  const potential=clamp(Math.max(overall,overall+(age<=21?8:age<=24?4:age<=28?1:-2)+Math.floor(random()*13)),overall,94)
  return {id:club.id+'-p'+String(index+1).padStart(2,'0'),clubId:club.id,firstName:FIRST_NAMES[Math.floor(random()*FIRST_NAMES.length)],lastName:LAST_NAMES[Math.floor(random()*LAST_NAMES.length)],age,position,overall,potential,form:55+Math.floor(random()*31),fitness:78+Math.floor(random()*23),appearances:0,goals:0,assists:0,developmentProgress:0,injuryWeeks:0,suspensionMatches:0,yellowCards:0,squadLevel:'Основной состав',isCareerPlayer:false}
 })
}
export function createClubRosters(clubs:LeagueClub[]):Record<string,ClubPlayer[]>{
 return Object.fromEntries(clubs.map(club=>[club.id,createClubRoster(club)]))
}
export function attachCareerPlayer(world:FootballWorld,clubName:string,player:{firstName:string;lastName:string;age:number;position:string;overall:number;potential:number;form:number;fatigue:number;appearances:number;goals:number;assists:number;squadLevel:string;injuryWeeks?:number;suspensionMatches?:number;yellowCards?:number}):FootballWorld{
 const club=world.clubs.find(item=>item.name.toLocaleLowerCase('ru-RU')===clubName.trim().toLocaleLowerCase('ru-RU'))??world.clubs.find(item=>item.id===({ 'Динамо':'dynamo-moscow','ЦСКА':'cska','Динамо (Махачкала)':'dynamo-makhachkala' } as Record<string,string>)[clubName])
 if(!club)throw new Error('Не удалось прикрепить игрока к клубу '+clubName)
 const roster=world.rosters?.[club.id]??createClubRoster(club)
 const existing=roster.filter(item=>!item.isCareerPlayer)
 const previousCareerPlayer=roster.find(item=>item.isCareerPlayer)
 const careerPlayer:ClubPlayer={id:'career-player-'+club.id,clubId:club.id,firstName:player.firstName,lastName:player.lastName,age:player.age,position:player.position==='Вратарь'?'Вратарь':['Центральный защитник','Левый защитник','Правый защитник'].includes(player.position)?'Защитник':['Опорный полузащитник','Центральный полузащитник','Атакующий полузащитник'].includes(player.position)?'Полузащитник':'Нападающий',overall:player.overall,potential:player.potential,form:player.form,fitness:clamp(100-player.fatigue,0,100),appearances:player.appearances,goals:player.goals,assists:player.assists,developmentProgress:previousCareerPlayer?.developmentProgress??0,injuryWeeks:player.injuryWeeks??previousCareerPlayer?.injuryWeeks??0,suspensionMatches:player.suspensionMatches??previousCareerPlayer?.suspensionMatches??0,yellowCards:player.yellowCards??previousCareerPlayer?.yellowCards??0,squadLevel:player.squadLevel as ClubPlayer['squadLevel'],isCareerPlayer:true}
 return {...world,rosters:{...world.rosters,[club.id]:[...existing,careerPlayer]}}
}
export function getSquadStrength(roster:ClubPlayer[],savedSelection?:ClubTeamSelection):number{
 const selection=normalizeTeamSelection(roster,savedSelection)
 const players=new Map(roster.map(player=>[player.id,player]))
 const lineup=selection.startingXI.map(id=>players.get(id)).filter((player):player is ClubPlayer=>Boolean(player))
 if(!lineup.length)return 45
 const average=lineup.reduce((sum,player)=>sum+player.overall,0)/lineup.length
 const form=lineup.reduce((sum,player)=>sum+player.form,0)/lineup.length
 const fitness=lineup.reduce((sum,player)=>sum+player.fitness,0)/lineup.length
 return clamp(average+(form-60)*.035+(fitness-80)*.025,45,95)
}
function pickWeighted<T extends {position:SquadPosition}>(players:T[],random:()=>number,kind:'scorer'|'assist'):T|undefined{
 const weight=(player:T)=>kind==='scorer'?player.position==='Нападающий'?5:player.position==='Полузащитник'?2.4:player.position==='Защитник' ? 0.35 : 0.01:player.position==='Полузащитник'?4:player.position==='Нападающий'?2.2:player.position==='Защитник' ? 0.65 : 0.02
 const total=players.reduce((sum,player)=>sum+weight(player),0)
 if(!total)return undefined
 let value=random()*total
 for(const player of players){value-=weight(player);if(value<=0)return player}
 return players[players.length-1]
}
export function developClubRosters(world:FootballWorld,playedFixtures:FootballWorld['fixtures']):Record<string,ClubPlayer[]>{
 const played=playedFixtures.filter(fixture=>fixture.played)
 const matchByClub=new Map<string,typeof played[number]>()
 for(const fixture of played){matchByClub.set(fixture.homeClubId,fixture);matchByClub.set(fixture.awayClubId,fixture)}
 const next:Record<string,ClubPlayer[]>={}
 for(const club of world.clubs){
  const roster=world.rosters[club.id]??createClubRoster(club)
  const fixture=matchByClub.get(club.id)
  const isHome=fixture?.homeClubId===club.id
  const won=fixture?((isHome?fixture.homeScore!:fixture.awayScore!)>(isHome?fixture.awayScore!:fixture.homeScore!)):false
  const drew=fixture?fixture.homeScore===fixture.awayScore:false
  const selection=normalizeTeamSelection(roster,world.teamSelections?.[club.id])
  const selectedIds=new Set(selection.startingXI)
  const startingPlayers=fixture?roster.filter(player=>selectedIds.has(player.id)):[]
  const substituteCandidates=selection.bench.map(id=>roster.find(player=>player.id===id)).filter((player):player is ClubPlayer=>Boolean(player))
  const selectedSubstitutes=['Защитник','Полузащитник','Нападающий'].map(position=>substituteCandidates.find(player=>player.position===position)?.id).filter((id):id is string=>Boolean(id))
  for(const id of selection.bench){if(selectedSubstitutes.length>=3)break;if(!selectedSubstitutes.includes(id)&&roster.find(player=>player.id===id)?.position!=='Вратарь')selectedSubstitutes.push(id)}
  const substituteIds=new Set(fixture?selectedSubstitutes:[])
  const starters=new Set(startingPlayers.map(player=>player.id))
  const goalCounts=new Map<string,number>()
  const assistCounts=new Map<string,number>()
  if(fixture){
   const goals=isHome?fixture.homeScore!:fixture.awayScore!
   const random=randomFor(hash(club.id+'-'+world.season+'-'+world.currentRound+'-match-stats'))
   for(let goal=0;goal<goals;goal++){
    const scorer=pickWeighted(startingPlayers,random,'scorer')
    if(scorer)goalCounts.set(scorer.id,(goalCounts.get(scorer.id)??0)+1)
    if(random()<.68){const candidates=startingPlayers.filter(player=>player.id!==scorer?.id);const assist=pickWeighted(candidates,random,'assist');if(assist)assistCounts.set(assist.id,(assistCounts.get(assist.id)??0)+1)}
   }
  }
  next[club.id]=roster.map(player=>{
   const random=randomFor(hash(player.id+'-'+world.season+'-'+world.currentRound))
   const isCareerPlayer=player.isCareerPlayer
   const starter=starters.has(player.id)
   const substitute=substituteIds.has(player.id)
   const appeared=starter||substitute
   const sufferedInjury=!isCareerPlayer&&starter&&random()<0.022
   const receivedRedCard=!isCareerPlayer&&appeared&&random()<0.008
   const receivedYellowCard=!isCareerPlayer&&appeared&&!receivedRedCard&&random()<(player.position==='Защитник'?0.19:player.position==='Полузащитник'?0.14:0.08)
   const yellowTotal=(player.yellowCards??0)+(receivedYellowCard?1:0)
   const yellowBan=yellowTotal>=4
   const newSuspension=receivedRedCard?2:yellowBan?1:0
   const nextYellowCards=receivedRedCard||yellowBan?0:yellowTotal
   const nextInjuryWeeks=isCareerPlayer?player.injuryWeeks:sufferedInjury?1+Math.floor(random()*3):Math.max(0,(player.injuryWeeks??0)-(fixture?1:0))
   const nextSuspensionMatches=isCareerPlayer?player.suspensionMatches:newSuspension||Math.max(0,(player.suspensionMatches??0)-(fixture?1:0))
   let overall=player.overall
   let progress=player.developmentProgress
   const ageFactor=player.age<=21?3:player.age<=24?2:player.age<=28?1:player.age>=32?-2:0
   progress+=ageFactor
   if(progress>=100&&overall<player.potential){overall++;progress-=100}
   if(progress<=-100&&player.age>=32&&overall>Math.max(45,player.potential-12)){overall--;progress+=100}
   const resultForm=fixture?(won?2:drew?0:-2):0
   const form=clamp(Math.round(player.form+(starter?resultForm:substitute?Math.round(resultForm*.5):0)+(random()-.5)*2),25,100)
   const fitness=clamp(player.fitness+(starter?-1:substitute?-0.5:fixture?3:2),35,100)
   return {...player,overall,developmentProgress:progress,form,fitness,appearances:player.appearances+(appeared?1:0),goals:player.goals+(goalCounts.get(player.id)??0),assists:player.assists+(assistCounts.get(player.id)??0),injuryWeeks:nextInjuryWeeks,suspensionMatches:nextSuspensionMatches,yellowCards:nextYellowCards}
  })
 }
 return next
}
export function ageRostersForNewSeason(rosters:Record<string,ClubPlayer[]>):Record<string,ClubPlayer[]>{
 return Object.fromEntries(Object.entries(rosters).map(([clubId,players])=>[clubId,players.map(player=>({...player,age:player.age+1,fitness:Math.min(100,player.fitness+20),injuryWeeks:Math.max(0,(player.injuryWeeks??0)-4),suspensionMatches:player.suspensionMatches??0,yellowCards:player.yellowCards??0}))]))
}
export function syncCareerPlayer(world:FootballWorld,clubName:string,player:Parameters<typeof attachCareerPlayer>[2]):FootballWorld{
 return attachCareerPlayer(world,clubName,player)
}
