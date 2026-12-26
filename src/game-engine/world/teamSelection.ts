import type {ClubPlayer} from '../../domain/world/model'
import type {FormationId,ClubTeamSelection,FormationDefinition} from '../../domain/world/tactics'
import {FORMATIONS,DEFAULT_FORMATION} from '../../domain/world/tactics'
const available=(roster:ClubPlayer[])=>roster.filter(player=>player.squadLevel==='Основной состав'&&(player.injuryWeeks??0)===0&&(player.suspensionMatches??0)===0)
const byQuality=(a:ClubPlayer,b:ClubPlayer)=>b.overall-a.overall||b.form-a.form||b.fitness-a.fitness||a.id.localeCompare(b.id)
export function getFormation(id:FormationId|undefined):FormationDefinition{return FORMATIONS.find(item=>item.id===id)??FORMATIONS[0]}
export function createTeamSelection(roster:ClubPlayer[],formation:FormationId=DEFAULT_FORMATION):ClubTeamSelection{
 const shape=getFormation(formation)
 const players=available(roster).slice().sort(byQuality)
 const used=new Set<string>()
 const choose=(position:ClubPlayer['position'],count:number)=>players.filter(player=>player.position===position&&!used.has(player.id)).slice(0,count).map(player=>{used.add(player.id);return player.id})
 const startingXI=[...choose('Вратарь',1),...choose('Защитник',shape.defenders),...choose('Полузащитник',shape.midfielders),...choose('Нападающий',shape.forwards)]
 if(startingXI.length<11)for(const player of players){if(startingXI.length>=11)break;if(!used.has(player.id)){used.add(player.id);startingXI.push(player.id)}}
 const benchIds:string[]=[]
 const benchCounts:Record<ClubPlayer['position'],number>={'Вратарь':1,'Защитник':2,'Полузащитник':2,'Нападающий':2}
 for(const position of ['Вратарь','Защитник','Полузащитник','Нападающий'] as const){for(const player of players.filter(item=>item.position===position&&!used.has(item.id)).slice(0,benchCounts[position])){used.add(player.id);benchIds.push(player.id)}}
 for(const player of players){if(benchIds.length>=7)break;if(!used.has(player.id)){used.add(player.id);benchIds.push(player.id)}}
 return {formation,startingXI,bench:benchIds}
}
export function normalizeTeamSelection(roster:ClubPlayer[],saved?:Partial<ClubTeamSelection>,fallback:FormationId=DEFAULT_FORMATION):ClubTeamSelection{
 const formation=saved?.formation&&FORMATIONS.some(item=>item.id===saved.formation)?saved.formation:fallback
 const automatic=createTeamSelection(roster,formation)
 const eligible=new Map(available(roster).map(player=>[player.id,player]))
 const selected:string[]=[]
 const counts:Record<ClubPlayer['position'],number>={'Вратарь':1,'Защитник':getFormation(formation).defenders,'Полузащитник':getFormation(formation).midfielders,'Нападающий':getFormation(formation).forwards}
 const chosen:Record<ClubPlayer['position'],number>={'Вратарь':0,'Защитник':0,'Полузащитник':0,'Нападающий':0}
 for(const id of saved?.startingXI??[]){const player=eligible.get(id);if(!player||selected.includes(id)||chosen[player.position]>=counts[player.position])continue;selected.push(id);chosen[player.position]++}
 for(const id of automatic.startingXI){if(selected.length>=11)break;const player=eligible.get(id);if(player&&!selected.includes(id)&&chosen[player.position]<counts[player.position]){selected.push(id);chosen[player.position]++}}
 for(const player of available(roster).slice().sort(byQuality)){if(selected.length>=11)break;if(!selected.includes(player.id)&&chosen[player.position]<counts[player.position]){selected.push(player.id);chosen[player.position]++}}
 for(const player of available(roster).slice().sort(byQuality)){if(selected.length>=11)break;if(!selected.includes(player.id))selected.push(player.id)}
 const bench=(saved?.bench??[]).filter(id=>eligible.has(id)&&!selected.includes(id)).slice(0,7)
 for(const id of automatic.bench){if(bench.length>=7)break;if(!selected.includes(id)&&!bench.includes(id))bench.push(id)}
 for(const player of available(roster).slice().sort(byQuality)){if(bench.length>=7)break;if(!selected.includes(player.id)&&!bench.includes(player.id))bench.push(player.id)}
 return {formation,startingXI:selected,bench}
}
export function assignPlayerToSelection(roster:ClubPlayer[],selection:ClubTeamSelection,playerId:string,role:'starter'|'bench'):ClubTeamSelection{
 const player=available(roster).find(item=>item.id===playerId)
 if(!player)return selection
 const next=normalizeTeamSelection(roster,selection)
 const starters=[...next.startingXI]
 const bench=[...next.bench]
 if(role==='starter'){
  if(starters.includes(playerId))return next
  const displacedId=starters.filter(id=>roster.find(item=>item.id===id)?.position===player.position).sort((a,b)=>byQuality(roster.find(item=>item.id===b)!,roster.find(item=>item.id===a)!))[0]
  if(!displacedId)return next
  const nextBench=bench.filter(id=>id!==playerId)
  nextBench.push(displacedId)
  return normalizeTeamSelection(roster,{...next,startingXI:starters.map(id=>id===displacedId?playerId:id),bench:nextBench})
 }
 if(bench.includes(playerId))return next
 if(starters.includes(playerId)){
  const replacementId=bench.find(id=>roster.find(item=>item.id===id)?.position===player.position)
  if(!replacementId)return next
  return normalizeTeamSelection(roster,{...next,startingXI:starters.map(id=>id===playerId?replacementId:id),bench:bench.map(id=>id===replacementId?playerId:id)})
 }
 if(bench.length<7)return normalizeTeamSelection(roster,{...next,bench:[...bench,playerId]})
 const displacedId=bench.filter(id=>roster.find(item=>item.id===id)?.position===player.position).sort((a,b)=>byQuality(roster.find(item=>item.id===a)!,roster.find(item=>item.id===b)!))[0]
 if(!displacedId)return next
 return normalizeTeamSelection(roster,{...next,bench:bench.map(id=>id===displacedId?playerId:id)})
}

export function moveBenchPriority(selection:ClubTeamSelection,playerId:string,direction:'up'|'down'):ClubTeamSelection{
 const bench=[...selection.bench]
 const index=bench.indexOf(playerId)
 if(index<0)return selection
 const nextIndex=index+(direction==='up'?-1:1)
 if(nextIndex<0||nextIndex>=bench.length)return selection
 ;[bench[index],bench[nextIndex]]=[bench[nextIndex],bench[index]]
 return {...selection,bench}
}
