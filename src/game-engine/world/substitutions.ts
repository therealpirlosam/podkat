import type {ClubPlayer,ClubTeamSelection} from '../../domain/world/model'

export type PlannedSubstitution={
 minute:number
 playerOutId:string
 playerInId:string
 playerOutName:string
 playerInName:string
 reason:string
}

const name=(player:ClubPlayer)=>player.firstName+' '+player.lastName
const windows=[{minute:58,count:2},{minute:70,count:2},{minute:82,count:1}]

export function planAutomaticSubstitutions(
 roster:ClubPlayer[],
 selection:ClubTeamSelection,
 scoreDifference=0
):PlannedSubstitution[]{
 const byId=new Map(roster.map(player=>[player.id,player]))
 const onField=selection.startingXI.map(id=>byId.get(id)).filter((player):player is ClubPlayer=>Boolean(player))
 const onBench=selection.bench.map(id=>byId.get(id)).filter((player):player is ClubPlayer=>Boolean(player))
 const usedOut=new Set<string>()
 const usedIn=new Set<string>()
 const plan:PlannedSubstitution[]=[]
 const preferred=scoreDifference<0?['Нападающий','Полузащитник','Защитник']:scoreDifference>0?['Защитник','Полузащитник','Нападающий']:['Полузащитник','Нападающий','Защитник']
 for(const window of windows){
  for(let slot=0;slot<window.count;slot++){
   const positionOrder=slot===0?preferred:[...preferred].reverse()
   const options=onField.filter(player=>!usedOut.has(player.id)&&player.position!=='Вратарь'&&onBench.some(candidate=>candidate.position===player.position&&!usedIn.has(candidate.id)))
   const outgoing=options.sort((a,b)=>{
    const score=(player:ClubPlayer)=>((100-player.fitness)*.48)+(player.yellowCards??0)*7+(player.overall<55?4:0)
    return score(b)-score(a)||a.id.localeCompare(b.id)
   }).sort((a,b)=>positionOrder.indexOf(a.position)-positionOrder.indexOf(b.position))[0]
   if(!outgoing)break
   const incoming=onBench.filter(player=>player.position===outgoing.position&&!usedIn.has(player.id)).sort((a,b)=>selection.bench.indexOf(a.id)-selection.bench.indexOf(b.id)||(b.overall*.58+b.fitness*.42)-(a.overall*.58+a.fitness*.42)||a.id.localeCompare(b.id))[0]
   if(!incoming)continue
   usedOut.add(outgoing.id);usedIn.add(incoming.id)
   const reason=(outgoing.yellowCards??0)>0?'снять игрока с предупреждением':outgoing.fitness<68?'снизилась физическая готовность':scoreDifference<0?'усилить атаку':scoreDifference>0?'сохранить преимущество':'освежить игру'
   plan.push({minute:window.minute,playerOutId:outgoing.id,playerInId:incoming.id,playerOutName:name(outgoing),playerInName:name(incoming),reason})
  }
 }
 return plan
}

export function getBenchDepthImpact(roster:ClubPlayer[],selection:ClubTeamSelection):number{
 const byId=new Map(roster.map(player=>[player.id,player]))
 const starters=selection.startingXI.map(id=>byId.get(id)).filter((player):player is ClubPlayer=>Boolean(player)).filter(player=>player.position!=='Вратарь')
 const bench=selection.bench.map(id=>byId.get(id)).filter((player):player is ClubPlayer=>Boolean(player)).filter(player=>player.position!=='Вратарь')
 if(!starters.length||!bench.length)return 0
 const average=(players:ClubPlayer[])=>players.reduce((sum,player)=>sum+player.overall*.65+player.fitness*.35,0)/players.length
 return Math.max(-1.5,Math.min(1.5,(average(bench)-average(starters))*.025))
}
