import type { SimulatedMatch } from '../../domain/match/model'
import type { FootballWorld, LeagueClub, LeagueFixture, LeagueStanding } from '../../domain/world/model'
import { ageRostersForNewSeason, createClubRosters, developClubRosters, getSquadStrength } from './rosterEngine'
import { createTeamSelection } from './teamSelection'
import { DEFAULT_FORMATION, FORMATIONS } from '../../domain/world/tactics'
import { getFormation } from './teamSelection'
import { getBenchDepthImpact } from './substitutions'

const CLUBS:LeagueClub[]=[
 {id:'zenit',name:'Зенит',city:'Санкт-Петербург',strength:82},
 {id:'krasnodar',name:'Краснодар',city:'Краснодар',strength:81},
 {id:'lokomotiv',name:'Локомотив',city:'Москва',strength:78},
 {id:'spartak',name:'Спартак',city:'Москва',strength:78},
 {id:'cska',name:'ЦСКА',city:'Москва',strength:77},
 {id:'baltika',name:'Балтика',city:'Калининград',strength:73},
 {id:'dynamo-moscow',name:'Динамо',city:'Москва',strength:76},
 {id:'rubin',name:'Рубин',city:'Казань',strength:72},
 {id:'akhmat',name:'Ахмат',city:'Грозный',strength:71},
 {id:'rostov',name:'Ростов',city:'Ростов-на-Дону',strength:73},
 {id:'krylia',name:'Крылья Советов',city:'Самара',strength:71},
 {id:'orenburg',name:'Оренбург',city:'Оренбург',strength:69},
 {id:'akron',name:'Акрон',city:'Тольятти',strength:70},
 {id:'dynamo-makhachkala',name:'Динамо (Махачкала)',city:'Махачкала',strength:69},
 {id:'rodina',name:'Родина',city:'Москва',strength:70},
 {id:'fakel',name:'Факел',city:'Воронеж',strength:69}
]
// Strengths are gameplay baselines, not real-world ratings or a claim about current squad quality.
const emptyTable=(clubs:LeagueClub[]):LeagueStanding[]=>clubs.map(club=>({clubId:club.id,played:0,wins:0,draws:0,losses:0,goalsFor:0,goalsAgainst:0,goalDifference:0,points:0,form:[]}))

export function resolveLeagueClubId(name:string):string{
 const normalized=name.trim().toLocaleLowerCase('ru-RU')
 const aliases:Record<string,string>={'динамо':'dynamo-moscow','динамо москва':'dynamo-moscow','динамо (москва)':'dynamo-moscow','динамо махачкала':'dynamo-makhachkala','динамо (махачкала)':'dynamo-makhachkala','пфк цска':'cska','цска москва':'cska'}
 const alias=aliases[normalized]
 if(alias)return alias
 const club=CLUBS.find(item=>item.name.toLocaleLowerCase('ru-RU')===normalized)
 if(!club)throw new Error('Клуб «'+name+'» не найден в составе РПЛ.')
 return club.id
}

function buildFixtures(season:number,clubs:LeagueClub[]):LeagueFixture[]{
 const rotation=[...clubs]
 const firstLeg:LeagueFixture[]=[]
 const count=rotation.length
 for(let round=0;round<count-1;round++){
  for(let match=0;match<count/2;match++){
   const left=rotation[match]
   const right=rotation[count-1-match]
   const swap=(round+match)%2===1
   const home=swap?right:left
   const away=swap?left:right
   firstLeg.push({id:'s'+season+'-r'+(round+1)+'-'+(match+1),season,round:round+1,homeClubId:home.id,awayClubId:away.id,played:false,homeScore:null,awayScore:null})
  }
  const fixed=rotation[0]
  const rest=rotation.slice(1)
  rest.unshift(rest.pop()!)
  rotation.splice(0,rotation.length,fixed,...rest)
 }
 const secondLeg=firstLeg.map(fixture=>({id:'s'+season+'-r'+(fixture.round+count-1)+'-'+fixture.id.split('-').at(-1),season,round:fixture.round+count-1,homeClubId:fixture.awayClubId,awayClubId:fixture.homeClubId,played:false,homeScore:null,awayScore:null}))
 return [...firstLeg,...secondLeg]
}

export function createFootballWorld(_playerClubName:string,season=1,archive:{champion?:string|null;table?:LeagueStanding[]|null}={}):FootballWorld{
 const clubs=CLUBS.map(club=>({...club}))
 const rosters=createClubRosters(clubs)
 const teamSelections=Object.fromEntries(clubs.map((club,index)=>[club.id,createTeamSelection(rosters[club.id],FORMATIONS[index%FORMATIONS.length].id??DEFAULT_FORMATION)]))
 return {leagueId:'rpl',season,seasonLabel:season===1?'2026/27':(2026+season-1)+'/'+String(2027+season-1).slice(-2),currentRound:1,clubs,fixtures:buildFixtures(season,clubs),table:emptyTable(clubs),rosters,teamSelections,previousSeasonChampion:archive.champion??null,previousSeasonTable:archive.table??null}
}

export function getPlayerLeagueFixture(world:FootballWorld,playerClubName:string):LeagueFixture|null{
 const clubId=resolveLeagueClubId(playerClubName)
 return world.fixtures.find(fixture=>fixture.season===world.season&&fixture.round===world.currentRound&&(fixture.homeClubId===clubId||fixture.awayClubId===clubId))??null
}
export function getLeagueClub(world:FootballWorld,clubId:string):LeagueClub{
 const club=world.clubs.find(item=>item.id===clubId)
 if(!club)throw new Error('Клуб лиги не найден: '+clubId)
 return club
}

function randomFor(seed:number):()=>number{
 let state=seed>>>0
 return ()=>{state=(state+0x6D2B79F5)|0;let value=state;value=Math.imul(value^(value>>>15),value|1);value^=value+Math.imul(value^(value>>>7),value|61);return ((value^(value>>>14))>>>0)/4294967296}
}
function hash(value:string):number{let result=2166136261;for(let i=0;i<value.length;i++){result^=value.charCodeAt(i);result=Math.imul(result,16777619)}return result>>>0}
function poisson(lambda:number,random:()=>number):number{
 const threshold=Math.exp(-lambda);let product=1;let count=0
 do{count++;product*=random()}while(product>threshold&&count<9)
 return count-1
}
function simulateFixture(fixture:LeagueFixture,clubs:LeagueClub[],world:FootballWorld):{homeScore:number;awayScore:number}{
 const home=clubs.find(club=>club.id===fixture.homeClubId)!
 const away=clubs.find(club=>club.id===fixture.awayClubId)!
 const random=randomFor(hash(fixture.id))
 const homeStrength=getSquadStrength(world.rosters[home.id]??[],world.teamSelections?.[home.id])
 const awayStrength=getSquadStrength(world.rosters[away.id]??[],world.teamSelections?.[away.id])
 const difference=homeStrength-awayStrength+3
 const homeTactics=getFormation(world.teamSelections?.[home.id]?.formation)
 const awayTactics=getFormation(world.teamSelections?.[away.id]?.formation)
 const homeBenchImpact=getBenchDepthImpact(world.rosters[home.id]??[],world.teamSelections[home.id])
 const awayBenchImpact=getBenchDepthImpact(world.rosters[away.id]??[],world.teamSelections[away.id])
 const homeExpected=Math.max(.35,Math.min(2.8,1.35+difference*.035+homeTactics.attackModifier*.055-awayTactics.defenceModifier*.035+homeBenchImpact))
 const awayExpected=Math.max(.3,Math.min(2.4,1.15-difference*.03+awayTactics.attackModifier*.055-homeTactics.defenceModifier*.035+awayBenchImpact))
 return {homeScore:poisson(homeExpected,random),awayScore:poisson(awayExpected,random)}
}
function standingsFrom(fixtures:LeagueFixture[],clubs:LeagueClub[]):LeagueStanding[]{
 const rows=new Map(clubs.map(club=>[club.id,{clubId:club.id,played:0,wins:0,draws:0,losses:0,goalsFor:0,goalsAgainst:0,goalDifference:0,points:0,form:[]} as LeagueStanding]))
 for(const fixture of fixtures.filter(item=>item.played).sort((a,b)=>a.round-b.round)){
  const home=rows.get(fixture.homeClubId)!,away=rows.get(fixture.awayClubId)!
  const hs=fixture.homeScore!,as=fixture.awayScore!
  home.played++;away.played++;home.goalsFor+=hs;home.goalsAgainst+=as;away.goalsFor+=as;away.goalsAgainst+=hs
  if(hs>as){home.wins++;home.points+=3;away.losses++;home.form.push('W');away.form.push('L')}
  else if(hs<as){away.wins++;away.points+=3;home.losses++;away.form.push('W');home.form.push('L')}
  else{home.draws++;away.draws++;home.points++;away.points++;home.form.push('D');away.form.push('D')}
 }
 return [...rows.values()].map(row=>({...row,goalDifference:row.goalsFor-row.goalsAgainst,form:row.form.slice(-5)})).sort((a,b)=>b.points-a.points||b.goalDifference-a.goalDifference||b.goalsFor-a.goalsFor||a.clubId.localeCompare(b.clubId))
}

export function simulateLeagueRound(world:FootballWorld,playerClubName:string,playerMatch?:SimulatedMatch):FootballWorld{
 let active=world
 if(active.currentRound>30){
  const champion=active.table[0]?.clubId?getLeagueClub(active,active.table[0].clubId).name:null
  const previousRosters=active.rosters
  const nextSeason=createFootballWorld(playerClubName,active.season+1,{champion,table:active.table})
  active={...nextSeason,rosters:ageRostersForNewSeason(previousRosters)}
 }
 const round=active.currentRound
 const playerClubId=resolveLeagueClubId(playerClubName)
 const fixtures=active.fixtures.map(fixture=>{
  if(fixture.round!==round||fixture.played)return fixture
  const isPlayerFixture=fixture.homeClubId===playerClubId||fixture.awayClubId===playerClubId
  if(isPlayerFixture&&playerMatch){
   const playerIsHome=fixture.homeClubId===playerClubId
   if(playerMatch.homeIsPlayer!==playerIsHome)throw new Error('Домашний статус матча игрока не совпадает с календарём лиги.')
   const homeScore=playerIsHome?playerMatch.homeScore:playerMatch.awayScore
   const awayScore=playerIsHome?playerMatch.awayScore:playerMatch.homeScore
   return {...fixture,played:true,homeScore,awayScore}
  }
  const score=simulateFixture(fixture,active.clubs,active)
  return {...fixture,played:true,homeScore:score.homeScore,awayScore:score.awayScore}
 })
 const table=standingsFrom(fixtures,active.clubs)
 const rosters=developClubRosters(active,{...active,fixtures}.fixtures.filter(fixture=>fixture.round===round))
 return {...active,fixtures,table,rosters,currentRound:round+1}
}

export function startNextLeagueSeason(world:FootballWorld):FootballWorld{
 if(world.currentRound<=30)return world
 const champion=world.table[0]?.clubId?getLeagueClub(world,world.table[0].clubId).name:null
 const next=createFootballWorld('ignored',world.season+1,{champion,table:world.table})
 return {...next,rosters:ageRostersForNewSeason(world.rosters),teamSelections:world.teamSelections}
}
